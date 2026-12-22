import { eligibleFollowupQuery, type FollowupQueryReader } from "./email-followup-query";
import { safeMessageId } from "./email-followups";
import { normalizedEmailSubjectSql } from "./email-thread";

export const workspaceTabs = ["due", "drafts", "approved", "sent", "issues"] as const;
export type WorkspaceTab = typeof workspaceTabs[number];
const pageSize = 25;
export function workspaceOptions(params: URLSearchParams) {
  const requested = params.get("tab") ?? "due";
  const tab = workspaceTabs.find(value => value === requested) ?? "due";
  const page = Number(params.get("page"));
  const days = Number(params.get("days"));
  return { tab, page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100000) : 1,
    search: (params.get("q") ?? "").trim().slice(0, 200),
    days: [7, 15, 30].includes(days) ? days : 7, oldest: params.get("sort") !== "newest" };
}

/** Bounded read-only conversation preview, using the mailbox's recipient/subject normalization. */
export async function readFollowupPreview(sql: FollowupQueryReader, sourceId: string) {
  const rows = await sql.query(`WITH anchor AS (
    SELECT id, lower(to_address) AS customer, ${normalizedEmailSubjectSql("subject")} AS subject_key
    FROM sent_emails WHERE id=$1
  ), messages AS (
    SELECT 'sent' AS direction, s.subject, left(regexp_replace(s.body, '<[^>]*>', ' ', 'g'), 1200) AS preview, s.created_at, s.id
    FROM sent_emails s JOIN anchor a ON lower(s.to_address)=a.customer AND ${normalizedEmailSubjectSql("s.subject")}=a.subject_key
    UNION ALL
    SELECT 'received', i.subject, left(regexp_replace(i.body, '<[^>]*>', ' ', 'g'), 1200), i.created_at, i.id
    FROM inbound_emails i JOIN anchor a ON lower(substring(i.from_address from '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}'))=a.customer AND ${normalizedEmailSubjectSql("i.subject")}=a.subject_key
  ) SELECT direction, subject, preview, created_at FROM messages ORDER BY created_at DESC, id DESC LIMIT 8`, [sourceId]);
  return { messages: rows };
}

export async function readFollowupWorkspace(sql: FollowupQueryReader, params: URLSearchParams) {
  const options = workspaceOptions(params);
  const direction = options.oldest ? "ASC" : "DESC";
  const due = eligibleFollowupQuery(false, false, false, "all");
  const base = options.tab === "due" ?
    `SELECT s.id, s.id AS source_sent_id, s.to_address AS recipient, s.subject, s.created_at AS original_sent_at,
      s.created_at AS sort_at, s.message_id AS original_message_id, s.subject AS original_subject,
      left(regexp_replace(source.body, '<[^>]*>', ' ', 'g'), 1200) AS original_preview, 'due' AS status,
      'unreviewed' AS delivery_mode, '' AS send_error, '' AS delivery_status,
      '' AS body, NULL::timestamptz AS sent_at FROM (${due}) s JOIN sent_emails source ON source.id=s.id
      WHERE s.created_at <= NOW() - ($2::int * INTERVAL '1 day')` :
    `SELECT f.id, f.source_sent_id, f.recipient, f.subject, f.body, f.status,
      f.delivery_mode, f.send_error, f.sent_at, s.created_at AS original_sent_at,
      s.message_id AS original_message_id, s.subject AS original_subject, left(regexp_replace(s.body, '<[^>]*>', ' ', 'g'), 1200) AS original_preview, COALESCE(f.sent_at,f.updated_at) AS sort_at,
      COALESCE(outbound.delivery_status,'') AS delivery_status
      FROM email_followup_drafts f JOIN sent_emails s ON s.id=f.source_sent_id
      LEFT JOIN LATERAL (SELECT delivery_status FROM sent_emails WHERE followup_draft_id=f.id ORDER BY created_at DESC LIMIT 1) outbound ON true
      WHERE ${options.tab === "drafts" ? "f.status='draft'" : options.tab === "approved" ? "f.status='approved'" : options.tab === "sent" ? "(f.status IN ('sent','replied') OR (f.status='cancelled' AND f.send_error<>'dismissed_by_admin'))" : "(f.status IN ('sending','uncertain') OR (f.status IN ('draft','approved') AND f.send_error<>'') OR (f.status='sent' AND outbound.delivery_status IN ('failed','bounced','suppressed','complained')))"}
      AND ($2::int >= 7)`;
  const [rows, totals] = await Promise.all([
    sql.query(`WITH filtered AS MATERIALIZED (SELECT * FROM (${base}) entries
      WHERE $1='' OR position(lower($1) in lower(recipient))>0 OR position(lower($1) in lower(subject))>0)
      SELECT page.*, totals.total FROM (SELECT count(*) AS total FROM filtered) totals
      LEFT JOIN LATERAL (SELECT * FROM filtered ORDER BY sort_at ${direction}, id ${direction} LIMIT ${pageSize} OFFSET $3) page ON true
      ORDER BY sort_at ${direction}, id ${direction}`, [options.search, options.days, (options.page-1)*pageSize]),
    sql.query(`SELECT (SELECT count(*) FROM (${due}) due) AS due,
      count(*) FILTER (WHERE status='draft') AS drafts,
      count(*) FILTER (WHERE status='approved') AS approved,
      count(*) FILTER (WHERE status IN ('sent','replied') OR (status='cancelled' AND send_error<>'dismissed_by_admin')) AS sent,
      count(*) FILTER (WHERE status IN ('sending','uncertain') OR (status IN ('draft','approved') AND send_error<>'') OR (status='sent' AND EXISTS(SELECT 1 FROM sent_emails outgoing WHERE outgoing.followup_draft_id=email_followup_drafts.id AND outgoing.delivery_status IN ('failed','bounced','suppressed','complained')))) AS issues
      FROM email_followup_drafts`)
  ]);
  const count = Number(rows[0]?.total ?? 0);
  return { rows: rows.filter(row => row.id != null).map(({total, original_message_id, ...row}) =>
    ({ ...row, thread_verified: Boolean(safeMessageId(original_message_id)) })),
    counts: Object.fromEntries(workspaceTabs.map(tab => [tab, Number(totals[0]?.[tab] ?? 0)])),
    total: count, page: options.page, totalPages: Math.max(1, Math.ceil(count/pageSize)), pageSize };
}
