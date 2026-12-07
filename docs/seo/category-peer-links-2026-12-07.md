# Category-peer internal links — 2026-12-07

## Production baseline
Read-only crawl of 220 same-origin sitemap URLs, 142 product URLs, zero failed HTTP fetches and zero products without an incoming link from another sitemap URL. 3 products had one distinct referring page, 36 had two, 30 had three, 6 had four, 48 had five, 17 had six, 2 had seven. Counts are referring pages within the sitemap crawl, not backlinks, all possible paginated URLs or Google crawl data.

One-referrer listings: used-nmf-250-ton-heavy-lift-marine-crane; reconditioned-discrane-20t-hydraulic-telescopic-crane; marine-crane-slewing-bearings-30t-45t-macgregor-nmf-ihi. All returned HTTP 200. Existing automatic related links are limited to same-brand and same-category candidates, so a category with multiple brands can contain products with no same-brand peer.

## Candidate implementation
Keep existing manual and same-brand recommendation selection (up to three). Add at most one stable next-ID neighbor from the exact primary category, deduplicated against existing selection. Preserve the newest-1000 candidate window, use the existing candidate and summary reads with at most four summaries; no new SQL round trips for an already searched category. Brandless products in known categories may now enter those reads. Uncategorized, empty and solitary categories receive no cross-category neighbor. Recheck the extra row's category on the second read and omit missing or moved rows. The visible note explicitly asks buyers to confirm model and compatibility. No changes to inventory, sitemap URLs, schema or editorial manual links.

For a complete multi-product category within the candidate window, stable next-ID selection forms a ring: each product is selected by one predecessor, unless already linked from that predecessor. This is an algorithmic property, not yet measured production coverage. Manual/legacy links stay intact; existing related cards may already satisfy the neighbor link. No promise of higher rank or of eliminating every low-inbound listing.

## Acceptance
Focused tests 11/11 pass, including multi-brand ring, scope, bounded two reads, manual priority, deduplication and revalidation. Full 284 passed, 2 skipped, 0 failed (286 total). Diff check pass. Hosted build/CI, deployment, full post-deployment crawl and browser visual verification pending. Recompare the same 220-URL baseline methodology after deployment, including the three one-referrer listings. No direct inventory mutation or Google inspection.
