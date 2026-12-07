# Hosted inspection-claim audit runner — 2026-12-07

PR46 scanner CI succeeded and merged at 5b45e28a24dfd5fbc76dcb78516327df1c99c0d6.

Use Actions → Public Inspection Claim Audit → Run workflow (master), or the path-scoped pull request validation. The hosted runner needs no production credentials, dependencies, database connection, or Google indexing API. It executes the existing scanner's tests and retrieves public canonical-origin product URLs, five at a time. Report artifacts are retained for 30 days; the job summary provides counts, with candidate URL/term pairs in the logs. Partial failures are surfaced as a failed job even if evidence was preserved.

A completed sitemap scan is not an inventory database reconciliation or a certificate/inspection verification. Compare the scan count to the latest inventory count and review each candidate in context. No scheduled crawl is added; manual execution avoids duplicating the existing weekly monitor. No inventory data mutation or production deployment from this workflow.

The previous workspace command failed and remote device access was offline; hosted run coverage remains pending until the actual workflow completes.