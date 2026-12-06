# Model-specific product metadata recovery — 2026-12-06

Authorized Search Console page/query review for 2026-11-06–2026-12-03 identified four product pages with low clicks. This is pre-change evidence, not a ranking improvement claim.

| Product | Impressions | Clicks | Average position |
|---|---:|---:|---:|
| MacGregor GL8022 | 79 | 0 | 6.03 |
| MacGregor 36 ton hook | 15 | 0 | 5.40 |
| Daihatsu 5DK-20 | 15 | 0 | 8.20 |
| BBC RR212-6H | 12 | 0 | 8.00 |

Existing public product records and stored descriptions were checked before selecting exact model, rating and equipment type wording. No new nameplate evidence, current-stock claim or compatibility guarantee. The MacGregor 80/55 ton ratings are radius-dependent; request the load chart. Daihatsu alternator maker and quantity are deliberately not asserted.

Production Supabase update: four eligible existing product rows; atomic exact ID, slug, original metadata and updated_at guard; all four updated at 2026-12-06 16:54:46.034066+00. Independent database readback 4/4, availability and availability verification fields unchanged. Prior metadata and timestamp plus replacement text are in model-metadata-plan-2026-12-06.json; rollback must guard exact replacement values and new timestamp, not overwrite newer edits.

Fresh public HTTP checks 4/4 matched title, description and canonical, all HTTP 200. Ordinary requests initially served old cached metadata. Existing production catalogue data revision was advanced from seo-brand-release-bc82851-1796552002449 to seo-model-metadata-20261206-165446; write HTTP 200, immediate readback and ordinary response initially stale. Subsequent readback matched, ordinary requests MISS then HIT and all four metadata/canonical checks passed. Sitemap lastmod 2026-12-06 on all four URLs. Observed at test location; not independent global propagation proof.

No schema or application changes, no inventory changes, no Google indexing request or repeat URL Inspection. Follow-up ranking evaluation requires later Search Console data. Ark PR #10 remains open: hosted CI failed before steps started; failure logs unavailable, so no merge on a presumed PASS. Tahin PR #30 merged at dd1fc4de103fa4dd52f1419b7aace8fc9781292c; deploy run 47674491032 succeeded.
