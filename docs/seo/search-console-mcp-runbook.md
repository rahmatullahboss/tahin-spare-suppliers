# Tahin Spare Search Console connector

This connector gives an AI a bounded, read-only view of Google Search Console data and public URL behavior for Tahin Spare Suppliers. It does not deploy code, submit indexing requests, validate fixes, or modify Search Console state.

## Included tools

The stdio MCP server in `scripts/search-console-mcp.mjs` exposes read-only operations for:

- connection status
- owned Search Console sites
- submitted sitemaps
- URL Inspection
- Search Analytics
- Page indexing CSV import and live URL audit
- direct public URL SEO audits

Google's API does not expose the full Page indexing issue table as a public report. For that workflow, export the affected URL table from Search Console as CSV and audit those URLs locally.

## CSV audit workflow

1. Export the affected URLs from Search Console.
2. Save the CSV somewhere under the configured project/import root.
3. Run:

```sh
npm run search-console:audit -- --csv reports/search-console-5xx.csv --output reports/search-console-5xx-audit.json
```

The audit checks owned URLs only and reports HTTP status, redirects, noindex, canonical state and fetch errors. Imports are bounded, deduplicated and restricted to `https://tahinspare.com`.

## OAuth and local credentials

Use Google OAuth with the minimum read-only Search Console scope. Keep client credentials and refresh credentials outside the repository in a local secret manager or protected configuration file.

The repository must never contain credential values, exported browser sessions, access tokens or refresh credentials.

If local authorization expires, rerun the project OAuth bootstrap:

```sh
cd /home/user/dev/tahin-spare-suppliers
npm run search-console:auth -- --port 53682
```

If the browser is on another machine, use a secure loopback tunnel to the server before opening the generated Google authorization URL.

## Verified pcare configuration (2026-12-05)

Set the environment variable `GSC_TOKEN_FILE` to the existing protected file at `/home/user/.config/tahin-spare-search-console/token.json`. This path is a reference only; never print or commit the file contents.

With that environment variable loaded, run `npm run seo:index-status` from the revision containing the batch command. For a bounded smoke test, append `-- --limit 2`. A partial report intentionally exits 1 when URLs remain uninspected; check counts instead of interpreting that exit as an OAuth failure. The full command inspects up to 200 product URLs by default. If the execution environment times out, use `-- --offset 0 --limit 8 --concurrency 4 --output /secure/path/batch-0.json`, then repeat with offsets 8, 16 and so on. Each report retains the full sitemap URL set and explicit not_inspected status. Match by URL (not row number) when combining reports; verify sitemap stability between batches. API HTTP requests have a 20-second timeout.

Verified on 2026-12-05: the connection listed `sc-domain:tahinspare.com`, `sc-domain:arktrading.co.jp`, and `https://www.arktrading.co.jp/` with siteOwner permission. A two-URL live inspection returned one indexed and one unknown-to-Google product; 140 were deliberately not inspected. This verifies API connectivity, not a new full indexing baseline.

Ark Trading reuses the authorized credential via `npm run seo:ark-index-status -- --offset 0 --limit 8` (load the same protected environment variable described above). The dedicated read-only adapter preserves exact canonical trailing slashes, fixes the Ark domain property and origin, and verifies inventory pages using canonical and og:type metadata. Quote-only inventory need not contain Product JSON-LD. Advance offsets in bounded batches; do not treat the partial exit code as an OAuth failure. Live discovery: 114 localized product URLs, 16 category URLs excluded from 130 single-segment inventory candidates. Completed 2026-12-05 in seven bounded batches: 114 unique localized product URLs inspected; 98 indexed, 6 discovered/not indexed, 5 unknown, 5 crawled/not indexed, no inspection failures. First eight repeated once to persist exact evidence; latest results used. Japanese 50/57 and English 48/57 indexed. All indexed canonical selections matched. Recovery CSV: `docs/seo/ark-index-recovery-2026-12-05.csv`; JSON batch evidence offsets 00, 08, 24, 44, 64, 84, 104. Do not run the Tahin batch unchanged on Ark. If authorization expires, renew consent using the existing OAuth client and verify refresh behavior.

## Local MCP registration

Register the MCP server in the client using:

```text
node /home/user/dev/tahin-spare-suppliers/scripts/search-console-mcp.mjs
```

Provide Search Console credentials through the client's private environment or secret manager. Keep the site property scoped to `sc-domain:tahinspare.com` and the public URL origin scoped to `https://tahinspare.com`.

## Safety boundary

The connector is intentionally read-only. It may gather Search Console evidence and live URL diagnostics so code fixes can be proposed and verified, but repository writes, deployment, indexing requests and Search Console validation remain separate explicit actions.
