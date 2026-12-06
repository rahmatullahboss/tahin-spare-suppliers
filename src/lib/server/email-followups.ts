import type { RuntimeEnv } from "./env";
import { getDb } from "./db";
import { getResendClient } from "./email-service";
import { extractEmailAddress, makeReplySubject, normalizeEmailSubject } from "./email-thread";

import { eligibleFollowupQuery, FOLLOWUP_PAGE_SIZE, readFollowupPage } from "./email-followup-query";
export { eligibleFollowupQuery, FOLLOWUP_PAGE_SIZE } from "./email-followup-query";

type Sql = ReturnType<typeof getDb>;

export type ThreadHeaders = { inReplyTo: string; references: string };
export type FollowupCandidate = {
  id: string;
  to_address: string;
  subject: string;
  created_at: string;
  resend_id: string;
  message_id: string;
  delivery_status: string;
};

const messageIdPattern = /^<[^<>\s\r\n]{1,256}>$/;
export function safeMessageId(value: unknown): string {
  return typeof value === "string" && messageIdPattern.test(value.trim()) ? value.trim() : "";
}

export function readInboundThreadHeaders(value: unknown): ThreadHeaders {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { inReplyTo: "", references: "" };
  }
  const headers = value as Record<string, unknown>;
  const get = (name: string): string => {
    const key = Object.keys(headers).find((item) => item.toLowerCase() === name);
    return key && typeof headers[key] === "string" ? String(headers[key]).slice(0, 4000) : "";
  };
  return {
    inReplyTo: safeMessageId(get("in-reply-to")),
    references: (get("references").match(/<[^<>\s\r\n]{1,256}>/g) ?? []).slice(0, 25).join(" ")
  };
}

export function hasThreadReply(
  reply: { from: string; subject: string; inReplyTo?: string; references?: string },
  sent: { to: string; subject: string; messageId?: string }
): boolean {
  if (extractEmailAddress(reply.from) !== extractEmailAddress(sent.to)) return false;
  const messageId = safeMessageId(sent.messageId);
  return normalizeEmailSubject(reply.subject) === normalizeEmailSubject(sent.subject)
    || Boolean(messageId && (reply.inReplyTo === messageId
      || (reply.references ?? "").split(/\s+/).includes(messageId)));
}

export function defaultFollowupBody(): string {
  return "Hello,\n\nI wanted to follow up on my previous email. Please let me know if you need any further details or a quotation.\n\nThank you.";
}

export function defaultFollowupSubject(subject: string): string {
  return makeReplySubject(subject);
}


export async function listFollowupCandidates(sql: Sql, page = 1): Promise<FollowupCandidate[]> {
  const safePage = Math.max(1, Math.min(10000, Math.floor(page) || 1));
  const rows = await sql.query(eligibleFollowupQuery(), [(safePage - 1) * FOLLOWUP_PAGE_SIZE]);
  return rows as unknown as FollowupCandidate[];
}

export async function countFollowupCandidates(sql: Sql): Promise<number> {
  const rows = await sql.query(eligibleFollowupQuery(false, false, true));
  return Number(rows[0]?.total ?? 0);
}

export async function listFollowupPage(sql: Sql, page: number) {
  const result = await readFollowupPage(sql, page);
  return { candidates: result.candidates as unknown as FollowupCandidate[], candidateCount: result.candidateCount };
}

export async function listSelectedFollowupCandidates(sql: Sql, ids: string[]): Promise<FollowupCandidate[]> {
  if (!ids.length) return [];
  const rows = await sql.query(eligibleFollowupQuery(false, false, false, "selected"), [ids]);
  return rows as unknown as FollowupCandidate[];
}

export async function getEligibleFollowupCandidate(sql: Sql, id: string, ignorePendingDraft = false): Promise<FollowupCandidate | null> {
  const rows = await sql.query(eligibleFollowupQuery(true, ignorePendingDraft), [id]);
  return (rows[0] as unknown as FollowupCandidate | undefined) ?? null;
}

export class OriginalThreadUnavailable extends Error {}

export async function resolveSourceMessageId(env: RuntimeEnv, source: FollowupCandidate): Promise<string> {
  const saved = safeMessageId(source.message_id);
  if (saved) return saved;
  const result = await getResendClient(env).emails.get(source.resend_id);
  if (result.error || !result.data) {
    const reason = result.error?.name;
    if (reason === "not_found") {
      throw new OriginalThreadUnavailable("Original email is no longer available from Resend (possibly expired retention). Draft is retained; threaded sending is blocked.");
    }
    if (reason === "rate_limit_exceeded" || reason === "daily_quota_exceeded" || reason === "monthly_quota_exceeded") {
      const error = new Error(reason === "rate_limit_exceeded"
        ? "Resend lookup rate limit reached. Draft is retained; retry later."
        : reason === "daily_quota_exceeded"
          ? "Resend daily quota exhausted. Draft retained; retry after midnight UTC."
          : "Resend monthly quota exhausted. Draft retained; check billing/usage.");
      error.name = "ResendLimitRejected";
      throw error;
    }
    if (reason === "restricted_api_key" || reason === "invalid_api_key") {
      throw new Error("Resend email lookup is not authorized. Check the provider key permissions; draft is retained.");
    }
    throw new Error("Original email Message-ID is unavailable from Resend. Draft is retained; threaded sending is blocked.");
  }
  const remote = result.data as unknown as { message_id?: unknown };
  const messageId = safeMessageId(remote.message_id);
  if (!messageId) {
    throw new OriginalThreadUnavailable("Original email lacks a valid Message-ID. Draft is retained; threaded sending is blocked.");
  }
  const sql = getDb(env);
  await sql.query("UPDATE sent_emails SET message_id = $2 WHERE id = $1 AND message_id = ''", [
    source.id, messageId
  ]);
  return messageId;
}

/** Explicit standalone fallback is allowed only when the original wire ID is unavailable,
 * not on transient errors or permission failures. Prefer the original thread whenever possible. */
export async function requireUnavailableOriginalThread(env: RuntimeEnv, source: FollowupCandidate): Promise<void> {
  try {
    await resolveSourceMessageId(env, source);
  } catch (error) {
    if (error instanceof OriginalThreadUnavailable) return;
    throw error;
  }
  throw new Error("Original Message-ID is available. Use the normal threaded follow-up instead.");
}

/** Used after a verified Resend receiving webhook; never sends mail. */
export async function blockAnsweredFollowups(
  sql: Sql, from: string, subject: string, headers: ThreadHeaders, receivedAt: string
): Promise<void> {
  const recipient = extractEmailAddress(from);
  if (!recipient.includes("@") || !Number.isFinite(Date.parse(receivedAt))) return;
  const normalSubject = normalizeEmailSubject(subject);
  const pending = await sql.query(
    `SELECT f.id, f.subject, s.message_id
     FROM email_followup_drafts f
     JOIN sent_emails s ON s.id = f.source_sent_id
     WHERE lower(f.recipient) = $1
       AND f.status IN ('draft','approved')
       AND s.created_at <= $2::timestamptz`,
    [recipient, receivedAt]
  );
  const answeredIds = pending.filter((row) => hasThreadReply(
    { from, subject, inReplyTo: headers.inReplyTo, references: headers.references },
    { to: recipient, subject: String(row.subject), messageId: String(row.message_id ?? "") }
  ) || normalizeEmailSubject(String(row.subject)) === normalSubject).map((row) => String(row.id));
  if (answeredIds.length) {
    await sql.query(
      "UPDATE email_followup_drafts SET status = 'replied', updated_at = NOW() WHERE id = ANY($1::text[]) AND status IN ('draft','approved')",
      [answeredIds]
    );
  }
}
