# Follow-up Workspace — 2026-12-04

## Accepted design
Replace the stacked candidate table and expanded draft forms with a compact five-tab inbox (Due, Drafts, Approved, Sent/history, Issues). Search client or subject server-side; filter 7/15/30 days, sort oldest/newest, paginate all states (25/page). Selection is explicitly page-scoped. Contextual bulk actions, responsive single review drawer, message templates, bulk body edit, debounced draft autosave, approve-and-next, and one final send confirmation. The conversation preview uses the mailbox's normalized subject and sender matching, shows up to eight recent messages as plain text, and links to the full existing thread.

## Safety and migration
Keep Resend, credentials, provider configuration, original eligibility and duplicate/uncertain-delivery guards unchanged. Persist approved delivery_mode; edits revoke approval; send requires matching mode and existing server-side eligibility/Message-ID preflight. New email fallback is explicit; never infer missing original headers. Legacy approved rows with unreviewed mode must be reviewed again (preflight found zero approved). The Sent tab includes closed history (sent/replied/cancelled); Issues includes locked, failed, and recoverable approval/send errors. No automatic sends.

Apply migrations/20261204_followup_delivery_mode.sql before activating this release on every database. This independent additive migration intentionally leaves the baseline fingerprint unchanged to allow older Workers to run during deployment and rollback. Supabase production migration was applied via reviewed owner migration action. Verified 135 records preserved with mode unreviewed at migration time, restricted worker SELECT/UPDATE privileges, RLS enabled, anonymous SELECT denied, and unchanged baseline fnv1a-775744fb. Existing secrets were not read or changed.

## Verification
- Full npm test: 248 passed, 2 skipped, 0 failed (250 total); 21 focused follow-up tests passed.
- Production build with Node 22.23.4 and production dependency audit (0 vulnerabilities) passed.
- Exact generated SQL read-only aggregate execution against production PostgreSQL: all five pages, global counts and preview executed successfully. No mail content was printed.
- Real Chromium using component markup/styles and compiled script with synthetic intercepted APIs: mobile 390px, desktop 1440px, search, selection, bulk create/edit, preview, autosave, approve-next, two approved modes, canceled send, explicit send, history passed. This is not an authenticated production browser or provider delivery test.
- No customer email sent in testing.

## Rollback
Revert the Worker to the previous tested version if needed; the additive column may remain. Do not drop delivery_mode or reset approvals. Older clients on the new Worker must review and use the appropriate send action.
