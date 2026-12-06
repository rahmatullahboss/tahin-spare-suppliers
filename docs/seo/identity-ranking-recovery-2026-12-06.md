# Identity and ranking recovery — 2026-12-06

## Actual production changes

PR #19 merged at a012f4a after CI success. Four additional guarded product updates were applied to the documented production Supabase project. Before-change field copies are in recovery-identity-before-2026-12-06.json and recovery-ranking-before-2026-12-06.json. Restore only affected fields after checking for intervening edits.

- Nishishiba NTAKL: visually inspected the public gallery photograph ending 86159ca9-2b5a-479e-ae8c-26c824f6c512.webp. Nameplate reads Nishishiba Electric Co., Ltd., type NTAKL, 800 kVA, 450 V, 60 Hz, 900 RPM, eight poles, February 1998. Corrected wrong ADVANCE brand, blank model and public copy. Source image is a product-gallery photograph, not independent proof of present stock/condition.
- Danelec KDU-220: rear label photograph ending 79985e82-b396-4a28-b1c0-273dcfe07dd1.webp reads Danelec, Kyma Display Unit, type KDU-220. Added brand, clarified title and metadata; preserved model and canonical slug. Did not infer specific compatibility or power supply from the label.
- Hägglunds motor, Yanmar generator and Yanmar starter photographs did not resolve the conflicting exact model/compatibility details; those three rows remain unchanged.
- Query/page Search Analytics for Nov 6–Dec 3 returned 37 visible product query/page rows, with 63 product pages and 732 impressions/26 clicks in the separate page-level dataset. Four low-volume opportunities: kelvin engines for sale (7 impressions, position 7.57), kelvin diesel engines (5, 12.6), iop marine (3, 7.33), marine hpu (3, 8.67); all zero clicks. Updated SEO titles, descriptions, focus keywords and short descriptions on the two associated product pages using existing inventory records and qualified enquiry wording. No unverified technical ratings added. Sample is small; no ranking improvement claim.

## Verification

- Guarded identity updates returned two rows at 04:10:26.094440 UTC; ranking-copy updates returned two rows at 04:11:47.592730 UTC. Canonical URLs, stock fields and verification dates unchanged. No newsletter sent.
- All four pages returned HTTP 200 with new titles and correct canonical on no-cache requests. Identity Product JSON-LD reflected Nishishiba/NTAKL and Danelec/KDU-220. Following the existing KV catalogue revision invalidation, ordinary requests also returned all four expected titles (HTTP 200); sitemap lastmod 2026-12-06 for all four.
- IndexNow direct changed-URL batches: two identity URLs at 04:10:56.842Z and two ranking-copy URLs at 04:12:10.494Z; both HTTP 200. Total distinct changed URLs submitted across the three batches today: 13, including earlier nine with HTTP 202. This is not Google recrawl or indexing evidence. CMS-triggered delivery telemetry still awaits a genuine authenticated CMS mutation.
