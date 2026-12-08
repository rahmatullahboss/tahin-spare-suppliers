# Marine spare parts and auxiliary-engine buyer links — 2026-12-08

Direct GSC baseline Nov 8–Dec 5, before latest changes: spare-parts category 78 impressions, 5 clicks, average position 10.73; identification guide 24 impressions, zero clicks, position 13.75; auxiliary-engine category 21 impressions, zero clicks, position 48.05. Small sample, no causal inference. Auxiliary ranking not a CTR-only issue.

Fresh production checks before PR #68 deploy: spare-parts category 41 unique product links (brand/model directory), auxiliary-engine six unique links. Both category pages and spare-parts checklist return 200; spare-parts category links to its guide but guide lacks concrete product examples; auxiliary category lacks existing engine buying guide link. Preserve approved directory, pagination, category metadata, URL and canonical/noindex behavior.

Add auxiliary-engine category-to-guide entry and contextual product links for exactly spare-parts and auxiliary-engine, using existing catalogue category identity. Reuse existing article URLs and layout; add three spare-parts examples and two auxiliary-engine examples from verified catalogue links, with condition/fitment caveats and accurate modification dates. No claims of current stock, authenticity, model interchangeability or manufacturer approval; no database, taxonomy, sitemap or new route changes. Existing turbocharger section untouched. Test only intended categories and unrelated-product negative controls. CI and production verification pending.

After deployment, enumerate all 41 spare-parts and six auxiliary-engine links and test each; verify guides and both categories, and unrelated product exclusions. Evaluate search effect only after recrawl and comparable settled data.
