# Inspection and test claim evidence queue — 2026-12-07

Public product page retrieval corroborates the five preliminary flags; these are claims in retrieved HTML, not proof of actual inspection or absence of it. Source pages may be cached.

| Product | URL | Evidence needed |
| --- | --- | --- |
| MacGregor GL 4524 / 4027 / 3630-2 | https://tahinspare.com/products/used-macgregor-gl4524-marine-deck-crane-45-ton | Individual serial number, inspection date, method and original load chart; body implies inspected, condition and availability require enquiry |
| Tsuji 36T | https://tahinspare.com/products/used-tsuji-36-ton-electro-hydraulic-deck-crane | Inspection scope and report tied to manufacturing number 983868 |
| Tsuji 30T | https://tahinspare.com/products/used-tsuji-30-ton-electro-hydraulic-deck-crane | Individual inspection scope and report |
| IHI 30.7T | https://tahinspare.com/products/used-ihi-30-ton-marine-deck-crane-2008 | Inspection scope, dated evidence and load chart |
| MacGregor luffing winch 189 3516-801 | https://tahinspare.com/products/macgregor-45-ton-crane-luffing-winch-hydraulic | Test method/result tied to serial 530; condition check displayed 2026-09-20 is not proof of test results or current stock |

The four crane listings have condition/availability confirmation language; do not interpret promotional wording as a verified engineering assessment. Preserve legitimate historical condition records and product identities. Review precise source fields and update only qualified claims with rollback documentation. No product/database changes performed here.

## Repeatable public scan
Run `npm run seo:inspection-claims` on authorized network-connected host. The scanner fetches canonical-origin sitemap product URLs only, deduplicates them, uses five concurrent requests and reports partial errors. It examines title, description and product-information region before the CTA, not related product cards. All matches including qualified requests for inspection are candidate flags, not verdicts; human review required. It does not inspect private database rows or certificate originals and does not request Google indexing. A missing or failed page prevents complete status. Capture output for comparison. Full production scan not yet confirmed: direct workspace command failed and remote devices were offline. Do not report 142/142 until a real completed scan and reconciliation to the inventory count.

## Release
PR45 CI succeeded and merged at 44ad69c05d9c81c738aa2cf07716dbee540fb08f. Public retrieval during deployment showed old category title/FAQ; verify actual ordinary HTTP after workflow succeeds. This PR is audit tooling/docs only.
