import type { APIRoute } from "astro";
import { readFollowupWorkspace, readFollowupPreview } from "../../../../lib/server/followup-workspace";
import { requireAdminRequest } from "../../../../lib/server/api";
import { ensureSchema, getDb } from "../../../../lib/server/db";
import { sendEmail } from "../../../../lib/server/email-service";
import { plainTextEmailToHtml } from "../../../../lib/server/email-content";
import { normalizeEmailSubject } from "../../../../lib/server/email-thread";
import { appendEmailSignature, getEmailSignatureSettings, renderEmailSignatureHtml } from "../../../../lib/server/email-signature";
import {
  defaultFollowupBody, defaultFollowupSubject, getEligibleFollowupCandidate,
  listFollowupPage, listSelectedFollowupCandidates, FOLLOWUP_PAGE_SIZE,
  OriginalThreadUnavailable, resolveSourceMessageId, safeMessageId, requireUnavailableOriginalThread
} from "../../../../lib/server/email-followups";

export const prerender = false;

type RequestBody = {
  action?: unknown;
  ids?: unknown;
  id?: unknown;
  subject?: unknown;
  body?: unknown;
  allowNewFallback?: unknown;
};

type Draft = {
  id: string;
  source_sent_id: string;
  recipient: string;
  subject: string;
  body: string;
  status: string;
  resend_id: string;
  delivery_mode: string;
};

const maxDraftBatch = 50;
const maxSendBatch = 15;
function checkedIds(value: unknown, max: number): string[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > max) return null;
  if (value.some((item) => typeof item !== "string" || !/^[a-zA-Z0-9-]{1,128}$/.test(item))) return null;
  const ids = [...new Set(value as string[])];
  return ids.length > 0 ? ids : null;
}

export const GET: APIRoute = async (context) => {
  const env = await requireAdminRequest(context);
  if (!env) return new Response("Unauthorized", { status: 401 });
  try {
    await ensureSchema(env);
    const sql = getDb(env);
    const preview = context.url.searchParams.get("preview");
    if (preview !== null) {
      if (!/^[a-zA-Z0-9-]{1,128}$/.test(preview)) return Response.json({ error: "Invalid source." }, { status: 400 });
      return Response.json(await readFollowupPreview(sql, preview), { headers: { "Cache-Control": "private, no-store" } });
    }
    // A crashed request must not leave a draft in "sending" indefinitely.
    // It is NOT safe to retry automatically: the provider may have accepted it.
    await sql.query(
      `UPDATE email_followup_drafts
       SET status = 'uncertain', updated_at = NOW(),
           send_error = CASE WHEN resend_id <> '' THEN
             'Provider accepted; verify sent-email history before reconciling.'
           ELSE 'Send interrupted; verify Resend before doing anything else.' END
       WHERE status = 'sending'
         AND updated_at < NOW() - INTERVAL '15 minutes'`
    );
    if (context.url.searchParams.has("tab")) return Response.json(await readFollowupWorkspace(sql, context.url.searchParams), { headers: { "Cache-Control": "private, no-store" } });
    const requestedPage = Number(context.url.searchParams.get('page') ?? '1');
    const page = Number.isSafeInteger(requestedPage) && requestedPage >= 1
      ? Math.min(requestedPage, 10000) : 1;
    const [{ candidates, candidateCount }, drafts] = await Promise.all([
      listFollowupPage(sql, page),
      sql.query(`SELECT f.id, f.source_sent_id, f.recipient, f.subject, f.body, f.status,
                        f.send_error, f.created_at, f.updated_at, f.approved_at, f.sent_at,
                        s.subject AS original_subject, s.created_at AS original_sent_at, s.message_id AS original_message_id
                 FROM email_followup_drafts f JOIN sent_emails s ON s.id = f.source_sent_id
                 WHERE f.status IN ('draft','approved','sending','uncertain')
                 ORDER BY f.created_at DESC LIMIT 200`)
    ]);
    return Response.json({ candidates, candidateCount, page,
      totalPages: Math.max(1, Math.ceil(candidateCount / FOLLOWUP_PAGE_SIZE)),
      drafts: drafts.map(({ original_message_id, ...draft }) => ({
        ...draft, thread_verified: Boolean(safeMessageId(original_message_id))
      })) });
  } catch (error) {
    console.error("Follow-up list error:", error);
    return Response.json({ error: "Could not load follow-ups." }, { status: 500 });
  }
};

export const PATCH: APIRoute = async (context) => {
  const env = await requireAdminRequest(context);
  if (!env) return new Response("Unauthorized", { status: 401 });
  try {
    await ensureSchema(env);
    const body = await context.request.json() as RequestBody;
    const id = typeof body.id === "string" ? body.id : "";
    const action = body.action;
    if (!/^[a-zA-Z0-9-]{1,128}$/.test(id) || !["save", "approve", "approve_new", "cancel"].includes(String(action))) {
      return Response.json({ error: "Invalid draft action." }, { status: 400 });
    }
    const sql = getDb(env);
    const rows = await sql.query(
      "SELECT id, source_sent_id, status FROM email_followup_drafts WHERE id = $1",
      [id]
    );
    if (rows.length === 0) return Response.json({ error: "Draft not found." }, { status: 404 });
    if (!["draft", "approved"].includes(String(rows[0].status))) {
      return Response.json({ error: "This draft is locked and cannot be edited." }, { status: 409 });
    }
    if (action === "cancel") {
      const cancelled = await sql.query(
        "UPDATE email_followup_drafts SET status = 'cancelled', updated_at = NOW() WHERE id = $1 AND status IN ('draft','approved') RETURNING id",
        [id]
      );
      if (!cancelled.length) return Response.json({ error: "Draft already changed; reload." }, { status: 409 });
      return Response.json({ ok: true });
    }
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const emailBody = typeof body.body === "string" ? body.body.trim() : "";
    if (!subject || subject.length > 250 || !emailBody || emailBody.length > 30000) {
      return Response.json({ error: "Subject (max 250) and body (max 30000) are required." }, { status: 400 });
    }
    if (action === "approve" || action === "approve_new") {
      const source = await getEligibleFollowupCandidate(sql, String(rows[0].source_sent_id), true);
      if (!source) {
        await sql.query(
          "UPDATE email_followup_drafts SET status = 'replied', updated_at = NOW() WHERE id = $1 AND status IN ('draft','approved')",
          [id]
        );
        return Response.json({ error: "Client replied or the source is no longer eligible; draft removed from queue." }, { status: 409 });
      }
      if (normalizeEmailSubject(subject) !== normalizeEmailSubject(source.subject)) {
        return Response.json({ error: "Follow-up subject must stay the same as the original thread." }, { status: 400 });
      }
      try {
        if (action === "approve_new") await requireUnavailableOriginalThread(env, source);
        else await resolveSourceMessageId(env, source);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Original thread verification failed.";
        await sql.query("UPDATE email_followup_drafts SET send_error = $2, updated_at = NOW() WHERE id = $1 AND status IN ('draft','approved')", [id, message.slice(0,1000)]);
        return Response.json({ error: message }, { status: 409 });
      }
    }
    const result = await sql.query(
      `UPDATE email_followup_drafts
       SET subject = $2, body = $3,
           status = CASE
             WHEN $4 = 'approved' THEN 'approved'
             WHEN subject IS DISTINCT FROM $2 OR body IS DISTINCT FROM $3 THEN 'draft'
             ELSE status
           END,
           delivery_mode = CASE WHEN $4 = 'approved' THEN $5
             WHEN subject IS DISTINCT FROM $2 OR body IS DISTINCT FROM $3 THEN 'unreviewed'
             ELSE delivery_mode END,
           send_error = '',
           updated_at = NOW(),
           approved_at = CASE
             WHEN $4 = 'approved' THEN NOW()
             WHEN subject IS DISTINCT FROM $2 OR body IS DISTINCT FROM $3 THEN NULL
             ELSE approved_at
           END
       WHERE id = $1 AND status IN ('draft','approved') RETURNING id, status`,
      [id, subject, emailBody, action === "approve" || action === "approve_new" ? "approved" : "draft", action === "approve_new" ? "new" : "reply"]
    );
    if (!result.length) return Response.json({ error: "Draft changed. Reload." }, { status: 409 });
    return Response.json({ ok: true, draft: result[0] });
  } catch (error) {
    console.error("Follow-up edit error:", error);
    return Response.json({ error: "Could not save draft." }, { status: 500 });
  }
};

export const POST: APIRoute = async (context) => {
  const env = await requireAdminRequest(context);
  if (!env) return new Response("Unauthorized", { status: 401 });
  try {
    await ensureSchema(env);
    const payload = await context.request.json() as RequestBody;
    const action = payload.action;
    const ids = checkedIds(payload.ids, action === "send" || action === "send_new" ? maxSendBatch : maxDraftBatch);
    if (!ids || !["create", "approve", "dismiss", "send", "send_new"].includes(String(action))) {
      return Response.json({ error: "Select valid items (up to 50 drafts or 15 sends)." }, { status: 400 });
    }
    const sql = getDb(env);
    const results: { id: string; ok: boolean; error?: string; stop?: boolean }[] = [];
    if (action === "dismiss") {
      for (const id of ids) {
        try {
          const updated = await sql.query(
            `UPDATE email_followup_drafts
             SET status = 'cancelled', send_error = 'dismissed_by_admin', updated_at = NOW()
             WHERE id = $1 AND status IN ('draft','approved','uncertain')
             RETURNING id`,
            [id]
          );
          if (updated.length > 0) {
            results.push({ id, ok: true });
            continue;
          }
          const sentRows = await sql.query(
            `SELECT id, to_address, subject FROM sent_emails WHERE id = $1 LIMIT 1`,
            [id]
          );
          if (sentRows.length === 0) {
            results.push({ id, ok: false, error: "Conversation not found." });
            continue;
          }
          const row = sentRows[0];
          await sql.query(
            `UPDATE email_followup_drafts
             SET status = 'cancelled', send_error = 'dismissed_by_admin', updated_at = NOW()
             WHERE source_sent_id = $1 AND status IN ('draft','approved','uncertain')`,
            [row.id]
          );
          await sql.query(
            `INSERT INTO email_followup_drafts
               (id, source_sent_id, recipient, subject, body, status, send_error)
             VALUES ($1, $2, $3, $4, '', 'cancelled', 'dismissed_by_admin')`,
            [crypto.randomUUID(), row.id, String(row.to_address ?? ""), String(row.subject ?? "")]
          );
          results.push({ id, ok: true });
        } catch (error) {
          results.push({ id, ok: false, error: error instanceof Error ? error.message : "Could not delete conversation." });
        }
      }
      return Response.json({ results });
    }

    if (action === "approve") {
      const allowNewFallback = payload.allowNewFallback === true;
      let limitError = "";
      for (const id of ids) {
        if (limitError) {
          results.push({ id, ok: false, error: "Not attempted: " + limitError, stop: true });
          continue;
        }
        try {
          const rows = await sql.query(
            "SELECT id, source_sent_id, subject, body, status FROM email_followup_drafts WHERE id = $1",
            [id]
          );
          if (rows.length === 0) throw new Error("Draft not found.");
          const draft = rows[0];
          if (!["draft", "approved"].includes(String(draft.status))) {
            throw new Error("Draft is locked and cannot be approved.");
          }
          const subject = String(draft.subject ?? "").trim();
          const emailBody = String(draft.body ?? "").trim();
          if (!subject || subject.length > 250 || !emailBody || emailBody.length > 30000) {
            throw new Error("Subject (max 250) and body (max 30000) are required.");
          }
          const source = await getEligibleFollowupCandidate(sql, String(draft.source_sent_id), true);
          if (!source) {
            await sql.query(
              "UPDATE email_followup_drafts SET status = 'replied', updated_at = NOW() WHERE id = $1 AND status IN ('draft','approved')",
              [id]
            );
            throw new Error("Client replied or the source is no longer eligible; draft removed from queue.");
          }
          if (normalizeEmailSubject(subject) !== normalizeEmailSubject(source.subject)) {
            throw new Error("Follow-up subject must stay the same as the original thread.");
          }
          let deliveryMode: "reply" | "new" = "reply";
          try {
            await resolveSourceMessageId(env, source);
          } catch (error) {
            if (error instanceof OriginalThreadUnavailable && allowNewFallback) {
              deliveryMode = "new";
            } else {
              const errMsg = error instanceof Error ? error.message : "Original thread verification failed.";
              await sql.query(
                "UPDATE email_followup_drafts SET send_error = $2, updated_at = NOW() WHERE id = $1 AND status IN ('draft','approved')",
                [id, errMsg.slice(0, 1000)]
              );
              if (error instanceof Error && error.name === "ResendLimitRejected") {
                limitError = errMsg;
                results.push({ id, ok: false, error: errMsg, stop: true });
                continue;
              }
              throw new Error(errMsg);
            }
          }
          const updated = await sql.query(
            `UPDATE email_followup_drafts
             SET subject = $2, body = $3, status = 'approved', delivery_mode = $4,
                 send_error = '', updated_at = NOW(), approved_at = NOW()
             WHERE id = $1 AND status IN ('draft','approved')
             RETURNING id, status`,
            [id, subject, emailBody, deliveryMode]
          );
          if (!updated.length) throw new Error("Draft changed; reload.");
          results.push({ id, ok: true });
        } catch (error) {
          results.push({ id, ok: false, error: error instanceof Error ? error.message : "Could not approve draft." });
        }
      }
      return Response.json({ results });
    }
    if (action === "create") {
      // A full 50-client batch previously performed all database + provider
      // round trips serially. Bound concurrency to avoid long Worker requests
      // without flooding Resend or Neon, while retaining per-client results.
      for (let start = 0; start < ids.length; start += 4) {
        const group = ids.slice(start, start + 4);
        let selected: Map<string, Awaited<ReturnType<typeof getEligibleFollowupCandidate>>> | undefined;
        try {
          const candidates = await listSelectedFollowupCandidates(sql, group);
          selected = new Map(candidates.map(candidate => [candidate.id, candidate]));
        } catch {
          // Preserve per-item results if the shared read fails.
        }
        const groupResults = await Promise.all(group.map(async (id) => {
          try {
            const source = selected ? selected.get(id) : await getEligibleFollowupCandidate(sql, id);
            if (!source) throw new Error("Client already replied, or email is not due.");
            // Drafting is local; provider retention and rate limits must not
            // prevent review. Threaded approval/send require a real Message-ID.
            // A separate explicit standalone fallback has its own preflight.
            const draftId = crypto.randomUUID();
            const inserted = await sql.query(
              `INSERT INTO email_followup_drafts
                 (id, source_sent_id, recipient, subject, body)
               VALUES ($1, $2, $3, $4, $5)
               ON CONFLICT DO NOTHING RETURNING id`,
              [draftId, source.id, source.to_address, defaultFollowupSubject(source.subject), defaultFollowupBody()]
            );
            if (!inserted.length) throw new Error("Follow-up already drafted.");
            return { id, ok: true };
          } catch (error) {
            return { id, ok: false, error: error instanceof Error ? error.message : "Could not create draft." };
          }
        }));
        results.push(...groupResults);
      }
      return Response.json({ results });
    }

    // Sending never follows from a timer, draft generation or approval.
    // Only this authenticated explicit action can trigger the provider.
    const signatureSettings = await getEmailSignatureSettings(env);
    const signature = renderEmailSignatureHtml(signatureSettings);
    let limitError = "";
    for (const id of ids) {
      if (limitError) {
        results.push({ id, ok: false, error: "Not attempted: " + limitError, stop: true });
        continue;
      }
      let claimed: Draft | undefined;
      let providerAttempted = false;
      try {
        const rows = await sql.query(
          `UPDATE email_followup_drafts
             SET status = 'sending', updated_at = NOW()
           WHERE id = $1 AND status = 'approved' AND delivery_mode = $2
           RETURNING id, source_sent_id, recipient, subject, body, status, resend_id, delivery_mode`,
          [id, action === "send_new" ? "new" : "reply"]
        );
        claimed = rows[0] as unknown as Draft | undefined;
        if (!claimed) throw new Error("Only drafts approved for the selected delivery method may be sent.");
        const source = await getEligibleFollowupCandidate(sql, claimed.source_sent_id, true);
        if (!source || source.to_address.toLowerCase() !== claimed.recipient.toLowerCase()) {
          await sql.query(
            "UPDATE email_followup_drafts SET status = 'replied', updated_at = NOW() WHERE id = $1 AND status = 'sending'",
            [id]
          );
          claimed = undefined;
          throw new Error("Reply detected or source changed. Follow-up skipped.");
        }
        if (normalizeEmailSubject(claimed.subject) !== normalizeEmailSubject(source.subject)) {
          throw new Error("The approved follow-up subject no longer matches the original thread.");
        }
        const standalone = action === "send_new";
        let originalMessageId = "";
        if (standalone) {
          await requireUnavailableOriginalThread(env, source);
        } else {
          originalMessageId = safeMessageId(source.message_id) || await resolveSourceMessageId(env, source);
          if (!originalMessageId) throw new Error("Cannot find original Message-ID.");
        }
        // Recovery may reveal a reply linked only by headers. Recheck eligibility.
        const freshSource = await getEligibleFollowupCandidate(sql, claimed.source_sent_id, true);
        if (!freshSource || freshSource.to_address.toLowerCase() !== claimed.recipient.toLowerCase()) {
          await sql.query("UPDATE email_followup_drafts SET status = 'replied', updated_at = NOW() WHERE id = $1 AND status = 'sending'", [id]);
          claimed = undefined;
          throw new Error("Reply detected or source changed. Follow-up skipped.");
        }
        if (standalone && safeMessageId(freshSource.message_id)) throw new Error("Original Message-ID is now available. Use the normal threaded follow-up.");
        // After this boundary the provider may have accepted the email even if
        // the request fails. Such errors must be reconciled, never retried.
        providerAttempted = true;
        const result = await sendEmail(env, {
          to: claimed.recipient,
          subject: claimed.subject,
          html: appendEmailSignature(plainTextEmailToHtml(claimed.body), signature),
          headers: standalone ? undefined : { "In-Reply-To": originalMessageId, "References": originalMessageId },
          idempotencyKey: `followup/${id}`
        });
        await sql.query(
          "UPDATE email_followup_drafts SET resend_id = $2, updated_at = NOW() WHERE id = $1",
          [id, result.resendId]
        );
        await sql.query(
          `INSERT INTO sent_emails
             (id, to_address, from_address, subject, body, resend_id,
              in_reply_to_sent_id, followup_draft_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           ON CONFLICT (resend_id) WHERE resend_id <> ''
             DO UPDATE SET resend_id = EXCLUDED.resend_id`,
          [result.id, claimed.recipient, "sales@tahinspare.com", claimed.subject,
            appendEmailSignature(plainTextEmailToHtml(claimed.body), signature), result.resendId, standalone ? "" : source.id, id]
        );
        await sql.query(
          "UPDATE email_followup_drafts SET status = 'sent', sent_at = NOW(), updated_at = NOW(), send_error = '' WHERE id = $1 AND status = 'sending'",
          [id]
        );
        results.push({ id, ok: true });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Delivery state uncertain.";
        const limitRejected = error instanceof Error && error.name === "ResendLimitRejected";
        if (limitRejected) limitError = message;
        if (claimed) {
          if (providerAttempted && !limitRejected) {
            // Do not replay an ambiguous send: Resend may already have accepted it.
            await sql.query(
              "UPDATE email_followup_drafts SET status = 'uncertain', send_error = $2, updated_at = NOW() WHERE id = $1 AND status = 'sending'",
              [id, message.slice(0, 1000)]
            ).catch((saveError: unknown) => console.error("Could not persist uncertain send:", saveError));
          } else {
            // No acceptance: preflight failure or explicit provider quota rejection.
            // Preserve approval; never retry automatically.
            await sql.query(
              "UPDATE email_followup_drafts SET status = 'approved', send_error = $2, updated_at = NOW() WHERE id = $1 AND status = 'sending' AND resend_id = ''",
              [id, message.slice(0, 1000)]
            ).catch((saveError: unknown) => console.error("Could not restore preflight draft:", saveError));
          }
        }
        results.push({ id, ok: false, error: message, ...(limitRejected ? { stop: true } : {}) });
      }
    }
    return Response.json({ results });
  } catch (error) {
    console.error("Follow-up request error:", error);
    return Response.json({ error: "Could not process follow-up request." }, { status: 500 });
  }
};
