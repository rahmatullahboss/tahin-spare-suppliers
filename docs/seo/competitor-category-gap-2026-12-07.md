# Competitor content gap and commercial category batch — 2026-12-07

## Evidence and scope
Reviewed publicly discoverable supplier pages (not a geographic Google rank report):
- K & Sons Marine: https://k-sonsmarine.com/products/ — component-level discovery (liners, pistons, crankshafts, turbocharger, pumps).
- Maven: https://maven.com.bd/product/marine-engine-parts/ — main/auxiliary engine and condition-based purchasing terminology.
- S Traders Marine: https://stradersmarine.com/ — equipment families and enquiry-driven sourcing.
- Deep Marine BD: https://www.deepmarinebd.com/our-service/ — service and equipment families.
- Tahin: https://tahinspare.com/category/spare-parts, https://tahinspare.com/category/marine-generator-set, https://tahinspare.com/category/alternator, https://tahinspare.com/category/navigation-equipment, https://tahinspare.com/category/diesel-generator-set.
- Google guidance: https://developers.google.com/search/docs/specialty/ecommerce/help-google-understand-your-ecommerce-site-structure and https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading.

Competitor claims are not verified facts about Tahin. Search snippets and cached pages may predate recent releases. No competitor traffic, search volume or rank estimates are claimed.

## Commercial intent and canonical mapping
| Candidate buyer query cluster | Existing owner | Action |
| --- | --- | --- |
| marine spare parts supplier Bangladesh; ship engine spare parts | /category/spare-parts | Existing brand/model directory; preserve and measure |
| marine generator set supplier; ship auxiliary genset | /category/marine-generator-set | Distinct default intro and RFQ metadata |
| diesel generator supplier; industrial diesel gas genset | /category/diesel-generator-set | Preserve; measure overlap with marine genset before further changes |
| marine alternator supplier; generator alternator replacement | /category/alternator | Distinct default intro and RFQ metadata |
| marine navigation equipment supplier; ship automation parts | /category/navigation-equipment | Distinct default intro and RFQ metadata |
| exact maker/model/part number for sale | existing product detail | Preserve canonical and verify original evidence |

These are qualitative buyer-intent candidates, not measured keyword volumes. Existing 2026-12-06 GSC report shows category clicks 6 to 15 and impressions 349 to 418 in equal prior/current windows, before subsequent releases. Do not attribute change to this batch.

## Implementation
The three established custom category slugs had generic default introduction and metadata. Add equipment-specific technical enquiry guidance and concise metadata to the existing reusable functions. Keep custom-category fallback, subcategory behavior, existing page editor overrides, URLs, pagination, brand/model links, noindex rules, and inventory unchanged. No new routes, no stock/certification/condition or delivery guarantees.

## Acceptance and rollback
Run repository test suite and build; CI/security must pass before merge. After deployment, inspect ordinary public category HTML for new copy (authenticated CMS overrides may supersede defaults), metadata, canonical, indexability, RFQ paths, and pagination. If necessary revert the isolated commit via PR and redeploy using existing release pipeline. No database migration required.

Remaining: independent full inspection-claim audit using current source data; confirm original certificates/nameplates with owner; compare category query/page GSC after fresh crawl and complete comparable windows; assess marine/industrial generator query overlap before changing canonical/indexation. No guaranteed first position.
