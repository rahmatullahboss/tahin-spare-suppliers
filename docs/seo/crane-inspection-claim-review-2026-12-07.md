# Crane inspection claim qualification — batch 1

PR49 stores original fields and replacement content in crane-inspection-claim-plan-2026-12-07.json before update. Read-only public retrieval corroborated all five current DB records. No original inspection or test reports were examined. Four cranes had no recorded condition or availability verification date; the winch has a 2026-09-20 condition check but no dated availability check. Neither establishes a test report.

An all-or-none PostgreSQL statement matched five exact product IDs/slugs, names, timestamps, MD5 of original body, five exact original content fields and unchanged condition/availability values and dates, with row locks. Five rows updated at 2026-12-07 16:19:43.530655 UTC. Separate readback found 5/5 exact replacement fields and 5/5 unchanged identity, condition, availability, and verification dates. No schema changes. Winch's previously empty body stays empty; revised summary, metadata and technical availability wording. Four crane bodies qualify promotional condition/inspection/dispatch language and retain recorded ratings/specifications subject to original load charts. Historical names containing Reconditioned remain unchanged; not a verification of reconditioning.

| Slug | New body MD5 |
| --- | --- |
| macgregor-45-ton-crane-luffing-winch-hydraulic | d41d8cd98f00b204e9800998ecf8427e |
| used-ihi-30-ton-marine-deck-crane-2008 | 73c56a32cf8c5a556e023c0fc07f8ba3 |
| used-macgregor-gl4524-marine-deck-crane-45-ton | 8043f77379fda058ca5d3ba51ab455de |
| used-tsuji-30-ton-electro-hydraulic-deck-crane | 91a7885e6153d8ef6a9762c2f825215a |
| used-tsuji-36-ton-electro-hydraulic-deck-crane | 7734530b71c6d56d7b3ce89aa4b0ce73 |

Rollback: only after matching each ID, slug, exact replacement fields and committed timestamp; restore original five fields from plan in one all-or-none transaction. Do not restore or change stock/condition/identity. Invalidate catalogue cache using existing release-scoped cache mechanism and independently check five URLs (fresh and ordinary/warm), sitemap lastmod and canonical. Live HTTP/cache confirmation is still pending; no claim of live success or ranking change. Remaining P1 context review 53; total pending 118. This is not an inspection or certification assessment.
