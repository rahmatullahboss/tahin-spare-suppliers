# Email follow-up draft creation and historical Message-ID retention — 2026-12-04

## Incident
The reported admin screen shows 215 eligible conversations and zero drafts created, with missing or unavailable original Message-ID errors. Source inspection at e18ee5e confirms that each create operation called Resend's retrieve endpoint before persisting a draft. Resend's published retention for Free/Pro/Scale is 30 days (https://resend.com/security/gdpr/); October messages may be outside retention. The actual production account, lookup response and retained IDs have not been verified.

## Local correction
- Create eligible drafts without contacting Resend; keep duplicate and inbound-reply eligibility checks.
- Normal threaded approval/send requires an authentic stored/retrieved Message-ID. No fabricated ID, silent fallback or automatic send.
- Operator-authorized standalone fallback: select drafts, Approve as new email, then separately Send as new email with confirmation. Both actions check that the original Message-ID is unavailable (provider not-found or successful response missing a valid ID); transient and permission errors remain blocked.
- Approval authorizes reviewed content; the final explicit action selects delivery mode. Recheck source eligibility before transmission, preserve idempotency, and keep follow-up draft linkage without falsely recording an original threaded reply. No schema migration is needed. Mail clients may still group messages by subject; standalone means no original reply headers, not guaranteed separate inbox grouping.
- Display whether an original Message-ID is stored and return specific approval diagnostics. Existing signed webhook handling stores outbound Message-ID; verify webhook configuration for future emails.

## Verification
Focused handler and source tests: 20/20 passed, including missing ID draft creation, original-thread recovery, standalone fallback, transient/permission refusal, reply suppression and duplicate-send prevention. Full suite: 247 passed, 0 failed, 2 skipped (249 total). Production build PASS using a per-command Node.js 22.23.4 runtime, without changing project dependencies. No real customer email was sent.

CI run 47264030693 failed on pre-existing/newly disclosed cross-spawn and ws advisories. Pin cross-spawn 7.1.0 and ws 8.23.1 (including transitive ws) without a breaking Astro/Cloudflare downgrade. Clean npm ci, npm audit --omit=dev (zero vulnerabilities), full suite (247 PASS, 2 skipped), production build and Wrangler dry-run all passed with the revised lockfile.

## Remaining operational acceptance
The connected Resend account lists only ozzyl.com, not tahinspare.com. Use the correct Tahin Spare Resend account and authorized read-only diagnostics to quantify missing/expired IDs and verify lookup access. Recover only authentic IDs. Verify both send modes with an owned test inbox before production release per existing October acceptance gate. Do not approve/send customer messages as part of testing. Master pushes trigger production deployment when CI credentials are present; keep the fix separate until live acceptance is verified.
