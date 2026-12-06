# Cross-site organic performance — 2026-12-06

Source: authorized, read-only Search Console Web Search Analytics, domain properties sc-domain:tahinspare.com and sc-domain:arktrading.co.jp. Two equal 28-day windows (2026-10-09 through 2026-11-05 and 2026-11-06 through 2026-12-03), each with 28 returned daily rows. Property-level totals are separate queries, not sums of page rows; page aggregation differs from property aggregation and limited query/page reporting may omit rows. All observations predate the December 6 SEO changes. No causal release-impact claim, conversion measurement, or fresh Google indexing claim.

| Property | Period | Clicks | Impressions | CTR | Average position |
|---|---|---:|---:|---:|---:|
| Tahin | Prior | 72 | 933 | 7.72% | 15.93 |
| Tahin | Latest | 83 | 1480 | 5.61% | 14.49 |
| Ark | Prior | 202 | 4803 | 4.21% | 16.10 |
| Ark | Latest | 167 | 5455 | 3.06% | 16.37 |

Tahin clicks +15.3%, impressions +58.6%. Ark clicks -17.3%, impressions +13.6%. Average position lower is better, but query mix changes; do not attribute a position shift to a particular edit.

## Page aggregation

| Site/group | Prior clicks/impressions | Latest clicks/impressions |
|---|---:|---:|
| Tahin product | 22/501 | 26/732 |
| Tahin category | 6/349 | 15/418 |
| Tahin brand | 1/102 | 3/205 |
| Tahin other | 45/317 | 39/389 |
| Ark English inventory (products and taxonomy) | 100/2141 | 73/2447 |
| Ark Japanese inventory (products and taxonomy) | 11/364 | 7/367 |
| Ark other | 96/2627 | 88/2925 |

## Priority queue (matching page rows, not site-wide sums)

| URL path | Prior clicks/impressions/position | Latest clicks/impressions/position | Action |
|---|---|---|---|
| Ark /en/inventory/excavators/ | 37/464/22.64 | 18/530/20.09 | Wait for current category copy evaluation; market queries 63+58 impressions, zero clicks, not necessarily buying intent. |
| Ark /en/ | 24/435/5.71 | 13/473/6.38 | Review homepage metadata, which is currently awkward and visibly truncated; prioritize company identity and buyer relevance. |
| Ark /en/inventory/tractors/ | 16/258/15.94 | 7/180/20.81 | Recent category copy already corrected; do not duplicate. |
| Ark /en/export/australia/ | 8/111/14.85 | 3/104/17.67 | Verify current compliance wording before any change; live description claims DAFF compliance. No blanket compliance claim without shipment-specific evidence. |
| Ark /en/inventory/generators/ | 10/207/11.29 | 6/209/13.50 | Existing buyer-focused copy deployed; monitor genset Japan and Japanese generator brands query groups. |
| Tahin /products/macgregor-gl8022-80ton-marine-deck-crane | 2/37/4.65 | 0/79/6.03 | Investigate real model/spec evidence and query relevance; small click sample, not proof of a snippet defect. |

Tahin spare-parts clicks 0→5; Kelvin 3→7; generator category 0→3; IOP HPU 2→4. Kelvin/IOP were already updated on December 6; no duplicate changes. Ark PR #9 is merged at 38cb528a678d499825f7a0114966c32c8bc781c0; its reported guarded category data update and six bilingual live checks cover forklift, truck and vehicle pages. No new Ark write/deploy in this review. Fresh read-only HTTP 200 for the five Ark priority pages. Query samples are limited; absence of reported query clicks is not evidence of zero page clicks.

## Release and next evaluation

Tahin PR #29 main 6804aa98abce15b75e52548c4d2db2cd250c7745, run 47661769240 deploy/smoke SUCCESS. Independent smoke three routes PASS. Last three weekly monitors PASS. No open PRs before this report.

Use a comparable future complete 28-day window after December 6, and review earlier weekly directional data only as provisional. Do not rerun same-day URL inspections. GA4 configuration, genuine CMS IndexNow event, unresolved nameplates and fresh Google crawl are still evidence-gated. No production mutation in this review.
