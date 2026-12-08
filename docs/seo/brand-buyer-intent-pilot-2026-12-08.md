# Brand buyer-intent pilot — 2026-12-08

Baseline: direct GSC web-search rows, Nov 8–Dec 5 (pre-Dec 7–8 edits), stored in ctr-product-pilot-baseline-2026-12-08.json. IOP Marine 47 impressions/1 click/position 8.74; Mitsubishi 38/0/26.79 (visible query Mitsubishi marine diesel engines prices: 13 impressions, position 11.31); Doosan 33/0/8.09 (Doosan marine engine parts: 5 impressions, position 6). Sparse queries, not full query mix or proof of CTR causation.

Fresh public catalogue read: IOP has one HPU 1500 listing and truncated metadata. Mitsubishi has six listings (two engines, one genset, one turbocharger, two cylinder-related parts); preserve engine/parts intent and price enquiry. Doosan has one diesel generator listing; do not present spare parts as current stock. Specialize only where matching product/categories exist; fallback when evidence changes. Reuse existing enquiry, route, canonical, grid, 404 and CMS brand identity. No schema, database writes, new URLs or claims of manufacturer authorization, actual stock or published prices. No FAQ schema.

Targeted regression tests cover metadata bounds, negative inventory cases, fallback and route wiring. CI and production QA pending; measure actual impact only after Google recrawl and comparable settled data. Mitsubishi ranking remains a limitation.
