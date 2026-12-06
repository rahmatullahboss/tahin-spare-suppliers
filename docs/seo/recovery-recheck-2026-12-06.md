# Recovery recheck — 2026-12-06

Reinspected all 66 previously excluded canonical URLs using the existing read-only OAuth connection. Four JSON reports: Tahin offsets 00, 19, 35 and Ark recovery recheck. Exact URL and property coverage checked; all 66 returned HTTP 200 on an independent current live fetch. No inspection failures.

| Site | Unknown | Discovered | Crawled not indexed | Historical 5xx | Newly indexed |
|---|---:|---:|---:|---:|---:|
| Tahin | 10 | 13 | 8 | 19 | 0 |
| Ark | 2 | 9 | 5 | 0 | 0 |

12 unknown-to-discovered and 4 discovered-to-unknown transitions across both sites. No last-crawl timestamp changed; do not infer fresh crawl or ranking improvement from status fluctuations. The full 256-URL baseline remains historical, not a new full-site count. No production changes or bulk indexing submissions in this checkpoint.

Run the offline comparison with `npm run seo:recovery-compare` followed by repeated `--baseline CSV` and `--report JSON` arguments. For December 6 use the two December 5 recovery CSVs and the four December 6 recheck reports in this directory. Reports must contain property and rows fields, and exactly cover the baseline URLs without duplicates or failed inspections. No credential or network is needed for the comparison. Reuse the existing read-only inspection adapters to generate fresh reports; avoid unnecessary repeated same-day API calls.

Existing release evidence on Main: 13 Tahin product copy updates and direct IndexNow submissions, Ark localized metadata, category and brand/FAQ corrections. Do not duplicate completed changes. Three unresolved Tahin model/compatibility records require reliable nameplate evidence; genuine CMS-triggered IndexNow delivery remains to be verified. Archived August logs remain unavailable in current Cloudflare retention.

## CMS delivery lifecycle follow-up

PR #22 merged as `6b7b147fbd658ab90a5af8d9404d17d79f5da028`; production run 47629145965 succeeded. The content mutation handler previously discarded the pending notification when `cfContext.waitUntil` was absent. Create, update, delete and blog restore now share a helper that registers the guarded delivery with waitUntil or awaits its existing bounded transport fallback when scheduling is unavailable. Notification errors cannot turn a committed write into an HTTP 500. Focused tests 14/14, full suite 263 passed and 2 skipped, build PASS. Production CMS password not available in the execution environment; no fake product or no-op edit was submitted, no credentials changed, and actual authenticated CMS-to-IndexNow delivery is not yet proven.

PR #23 subsequently merged at `75173f27cbe0a2822c3465ff01301498cca0bfcb` and production run 47632035519 succeeded. Live IndexNow verification endpoint HTTP 200 with valid key format.

## Repeatable recovery inspection

Use the existing protected GSC token environment and `npm run seo:recovery-inspect -- --site tahin --baseline docs/seo/gsc-index-recovery-2026-12-05.csv --offset 0 --limit 16 --output recovery-tahin-batch-00.json`. Repeat with offsets 16, 32 and 48; for Ark use `--site ark --baseline docs/seo/ark-index-recovery-2026-12-05.csv --offset 0 --limit 16 --output recovery-ark-batch-00.json`. Output names must be new for each run; existing reports are never overwritten. A process failure may leave an empty or partial file; preserve the failure evidence and choose a new filename for retry. Stop on auth or quota rejection. Compare only complete exact-URL coverage with the existing compare command. This uses the fixed recovery list rather than rediscovering all inventory on each batch. No new Google inspection issued in this checkpoint. Focused tooling tests 11/11, full 266 PASS, 2 skipped.
