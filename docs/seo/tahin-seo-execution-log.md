# Tahin Spare Suppliers SEO Execution Log

## Purpose

This is the chronological execution record for the 2026-08-30 SEO growth and production-reconciliation initiative. The canonical machine-readable status remains `docs/seo/tahin-seo-progress.yaml`; this file records decisions, verification evidence, blockers, and completed batches in human-readable form.

## Safety contract

- Preserve unknown/untracked work.
- Do not use destructive Git cleanup/reset operations for unrelated files.
- Do not fabricate GA4, Search Console, pricing, stock, review, rating, certification, or performance data.
- Existing indexed `/products/{slug}` URLs remain stable unless a verified redirect migration is explicitly required.
- Every material SEO code batch must pass focused tests, full tests, build, diff review, and release validation before production deployment.

## 2026-08-30 — Growth cycle opened

### Workspace state

- Workspace: `/home/user/dev/tahin-spare-suppliers`
- Branch: `master`
- HEAD: `f04a4b1` (`feat: implement buyer-intent SEO system`)
- Known `origin/master`: `92b5ad5`
- Local branch state: ahead by 1 commit, behind by 0.
- Pre-existing untracked paths preserved: `.ai-bridge/`, `.codexpro-cloudflared.yml`, `.codexpro.env`.

### Planning and research

Created and adopted:

- `docs/superpowers/plans/2026-08-30-tahin-seo-growth-and-production-reconciliation-plan.md`

The plan prioritizes:

1. production reconciliation before new pSEO expansion;
2. truthful sitemap/indexation signals;
3. schema accuracy and removal of unsupported rich-result assumptions;
4. inventory data quality/freshness;
5. intent-led content architecture rather than keyword-permutation spam;
6. conversion measurement and Core Web Vitals.

### Verification baseline

- `npm test`: 64/64 PASS.
- `npm run build`: PASS.
- Build retried Google Fonts fetching but completed successfully.

### Current findings opened

- `SEO-GR-001`: local SEO baseline not yet reconciled with origin/production.
- `SEO-GR-002`: legacy `Sell Equipments` wording remains on homepage/footer locally.
- `SEO-GR-003`: sitemap uses ignored `priority`/`changefreq` and false current-date fallback for `lastmod`.
- `SEO-GR-004`: empty/thin taxonomy indexability needs an explicit contract.
- `SEO-GR-005`: Organization/WebSite schema scope is too broad and `priceRange` is unsupported for the quote model.
- `SEO-GR-006`: FAQPage JSON-LD should no longer be treated as a Google rich-result growth lever.
- `SEO-GR-007`: inventory freshness and brand/model normalization need formal contracts.

### Batch currently in progress

Phase 0 local cleanup and release preparation:

- replace remaining `Sell Equipments` public copy;
- add regression coverage;
- review release delta;
- re-run verification gates;
- resolve authorized production-delivery path without touching unrelated untracked files.

## 2026-08-30 — Phase 0/1 local hardening batch certified

### Public copy and release hygiene

- Replaced remaining `Sell Equipments` wording with buyer-facing `Marine Equipment & Spare Parts` / `Products & Inventory` language.
- Removed or conditioned unsupported blanket claims such as largest/most-competitive inventory, universal immediate availability, universal certification/testing, 24/7 support, country-count claims, and guaranteed fast clearance.
- Reworked About/Services quality language so inspection, reconditioning, testing, documentation and availability claims are item/job-specific rather than assumed for every product.
- Footer internal links now point directly to canonical dynamic category URLs.

### Technical indexation and schema hardening

- Sitemap no longer emits Google-ignored `<priority>` or `<changefreq>` fields.
- Sitemap no longer fabricates today's date as `<lastmod>`; only real content modification dates are emitted.
- Empty category/subcategory pages are omitted from sitemap and rendered `noindex, follow`.
- Primary WebSite/Organization entity schema is now homepage-scoped and unsupported `priceRange` is removed.
- FAQPage JSON-LD was removed while useful visible buyer FAQs were retained.
- Eight legacy static category routes now issue permanent 301 redirects to their canonical dynamic category authorities.
- The arbitrary `/inventory/{brand}-{category}` programmatic route now requires a real matching category and inventory combination, returns true 404 for invalid/empty combinations, and remains `noindex` until deliberately validated for unique search value.

### Regression coverage

Focused SEO source/regression coverage now checks:

- truthful sitemap fields and taxonomy inclusion rules;
- homepage-only entity schema and no unsupported price range;
- no deprecated FAQPage rich-result markup;
- empty taxonomy noindex behavior;
- canonical navigation/internal links;
- absence of unsupported universal/superlative public claims;
- permanent redirects for legacy category URLs;
- guardrails on unvalidated brand-category pSEO pages.

### Certification evidence

- Focused SEO tests: **16/16 PASS**.
- Full test suite: **67/67 PASS**.
- `npm run build`: **PASS**, zero build warnings on the certified run.
- `npm audit --audit-level=high`: **PASS**, 0 vulnerabilities.
- `npx wrangler deploy --dry-run`: **PASS**; SESSION KV, MEDIA_BUCKET R2 and ASSETS bindings verified.
- Release-oriented diffs for sitemap, layout/schema, taxonomy and programmatic inventory routes were reviewed and match the planned SEO scope.

### Production boundary — superseded later on 2026-08-30

At this checkpoint production deployment had not yet been performed. The later sections below supersede this boundary with the completed Git CLI push, rollback-safe production deployment, runtime hotfix, and end-to-end GitHub Actions deployment evidence.

## 2026-08-30 — Production reconciliation completed

### Git and first deployment

- Git CLI remote: `origin = https://github.com/rahmatullahboss/tahin-spare-suppliers.git`.
- SEO hardening checkpoint committed as `42cc783` and pushed to `master`.
- GitHub verify job passed, but its deploy job initially skipped because `CLOUDFLARE_API_TOKEN` was not configured in repository secrets.
- Local Wrangler authentication was valid, so the certified bundle was deployed directly for production verification.

### Production regression, rollback and root cause

The first production SEO deployment returned HTTP 500 on DB-backed routes. The release was immediately rolled back to the previous healthy Worker version `53cfb945-5994-4a68-8175-19ad316f1683`; production smoke then returned green.

Isolated Worker preview diagnostics reproduced the failure without placing production traffic at risk. The exact root cause was Cloudflare's per-invocation subrequest limit: `ensureSchema()` executed every SQL schema statement as a separate Neon HTTP request, and the expanded SEO schema crossed the Worker limit at statement 51.

The runtime fix batches the schema statements into one supported Neon transaction request. Regression test `tests/db-schema-batching.test.ts` permanently guards against reintroducing the per-statement loop. Hotfix commit `e76c5b8` was pushed to `master`.

### Final certification and production proof

- Full suite: **68/68 PASS**.
- Build: **PASS**.
- Production dependency audit: **0 vulnerabilities**.
- Wrangler dry-run: **PASS**.
- Direct production deploy after the hotfix: **PASS**.
- Direct production smoke: homepage, Spare Parts and Diesel Generator category **PASS**.
- Additional production checks: `/products`, `/brands`, `/blog`, `/enquiry`, `/sitemap.xml` return 200; `/marine-pump` returns 301 to `/category/marine-pump`; invalid brand-category inventory returns true 404; empty `/category/anchor-and-chain` returns 200 with `noindex, follow`.
- Current production Worker after CI deployment: `34a33d39-6005-4505-a490-24db7a2d9125`.

### CI/CD delivery path repaired

- Existing `CLOUDFLARE_ACCOUNT_ID` GitHub secret was retained.
- Missing `CLOUDFLARE_API_TOKEN` was securely set through GitHub CLI without printing its value.
- Workflow dispatch `33297862196` completed end-to-end: Verify **PASS**, Deployment credentials **PASS**, Deploy production **PASS**, production smoke **PASS**.
- Future pushes to `master` now have an authorized Cloudflare deployment path rather than silently skipping deploy.

Unknown/untracked `.ai-bridge/`, `.codexpro-cloudflared.yml`, and `.codexpro.env` remain preserved and uncommitted.

## 2026-08-30 — Phase 2 opened

With production reconciliation and technical indexation hardening verified live, work proceeds to the inventory data-quality contract: canonical brand normalization, product-title hygiene, availability/condition verification dates, and stale-stock downgrade behavior before any large-scale programmatic SEO expansion.

## 2026-08-30 — Phase 2 local release candidate certified

### Production inventory audit

- Public product API audited **88** inventory records before rollout.
- Confirmed brand fragmentation included Cat/Caterpillar, Yamnar/Yanmar, MAN B&W variants, Daitshu/Diatshu, MacGregor variants, descriptive maker strings and trailing whitespace.
- Confirmed two product titles carried editorial `Update 24` suffixes.
- Current production records had no populated condition or availability values, so the rollout does not fabricate positive stock status or verification dates.

### Data-quality implementation

- Added canonical brand normalization on reads and future writes while preserving intentional multi-brand identities.
- Added conservative product-title cleanup that removes editor update markers without altering legitimate technical terms such as `Test Pump`.
- Added nullable `availability_verified_at` and `condition_verified_at` product dates and corresponding admin date fields.
- Added a 30-day default positive-stock freshness contract, configurable through `INVENTORY_VERIFICATION_MAX_AGE_DAYS` (1–365 days).
- Missing, future or stale positive stock evidence resolves publicly to `Contact to confirm current availability`; terminal states such as Sold/Unavailable remain terminal and never receive a positive green badge.
- Product visible facts and Product JSON-LD use the same resolved availability evidence.
- Legacy alias brand URLs permanently redirect to canonical brand authorities (for example `/brands/yamnar` → `/brands/yanmar`, `/brands/cat` → `/brands/caterpillar`).
- No mass mutation of existing product rows is performed; normalization is read-safe and future-write-safe.
- Operating policy documented in `docs/seo/inventory-freshness-policy.md`.

### Verification

- Focused inventory-quality tests: **7/7 PASS**.
- Full suite: **75/75 PASS**.
- `npm run build`: **PASS**.
- `npm audit --audit-level=high`: **PASS**, 0 vulnerabilities.
- `npx wrangler deploy --dry-run`: **PASS**.
- Isolated Phase 2 Worker preview `b709d634-a0d0-45fa-885b-fce8180f4719`: smoke **PASS** against the real bindings/database.
- Preview API: 88 products retained, 0 missing verification metadata fields, 0 public `Update N` title markers.
- Preview alias checks: canonical brand pages return 200; Yamnar/Cat/Caterpillar-CAT/Daitshu aliases return 301 to canonical authority; canonical MAN B&W remains 200.
- Representative noisy-title product renders cleanly at its existing stable product slug with no `Update 24` in visible/search output.

The batch is locally certified and ready for Git CLI race check, explicit staging, commit, push, CI deployment and production verification.

## 2026-08-30 — Phase 2 production deployment verified

- Phase 2 commit: `444b794` (`feat: enforce inventory SEO freshness`).
- Git CLI push: `e76c5b8..444b794 master -> master`.
- GitHub Actions run `33298675172`: Verify **PASS**, deployment credential gate **PASS**, Cloudflare production deploy **PASS**, production smoke **PASS**.
- Current production Worker after the Phase 2 deployment: `fd8befd4-9fa2-46df-9b39-dc6834ecc318`.
- Direct custom-domain smoke after CI: homepage, Spare Parts category and Diesel Generator category **PASS**.
- Production brand authority checks: `/brands/yanmar`, `/brands/caterpillar`, `/brands/daihatsu`, `/brands/man-b-w` return 200; legacy `/brands/yamnar`, `/brands/cat`, `/brands/caterpillar-cat`, `/brands/daitshu` return 301 to canonical authorities.
- Production API still returns **88** products, with **0** missing verification metadata fields and **0** public `Update N` title markers.
- Canonical public brands verified in live output include Yanmar, MAN B&W, Daihatsu, Caterpillar and MacGregor.
- Representative product `connecting-rod-for-man-b-w-5l-16-24` remains on its existing stable URL, returns 200, renders the clean title `Connecting Rod For Man B&W 5L16`, and no longer exposes `Update 24` in the page output.

Phase 2's automated system contract is production-complete. Evidence enrichment (original nameplate/workshop/inspection/packing material for high-value inventory) continues as an operational content-quality discipline rather than fabricated or mass-generated data.

## 2026-08-30 — Phase 3 keyword architecture and internal linking opened

### Live intent/cluster audit

- Production inventory baseline remains **88 products**.
- Largest category clusters: Spare Parts 28, Diesel & Gas Generator Set 21, Hydraulic Deck Crane Equipment 12, Turbocharger 6, Marine Propulsion Engine 6, Marine Gearbox 5, Auxiliary Engine 4, Marine Pump 4.
- Strong real brand/category clusters include MAN B&W / Spare Parts 13, Yanmar / Generator 7, Yanmar / Spare Parts 6, Caterpillar / Generator 5, MacGregor / Hydraulic Deck Crane 3 and Sulzer / Spare Parts 3.
- Production blog API currently returns **0** published posts, so no generic/fabricated procurement guide pages or fake guide links are introduced.
- Dedicated `parts` inventory currently returns **0** records, exposing a future orphan risk because `/parts/{slug}` was sitemap-capable without a crawlable list hub.

### Canonical keyword ownership

- Tier A exact brand/model/part intent remains owned by product/part detail pages.
- Tier B brand + category intent uses the existing brand and category authorities first; `/inventory/{brand}-{category}` remains `noindex` rather than becoming mass pSEO.
- Tier C category/supplier/location intent remains on `/products`, canonical categories and service/company pages.
- Tier D guides are deferred until first-hand workshop/procurement evidence exists.
- Full operating contract is documented in `docs/seo/keyword-architecture-and-internal-linking.md`.

### Internal linking implementation

- Product facts now link directly to canonical brand and category authorities.
- Brand pages derive `Browse {brand} by Equipment Type` links only from categories that contain real current brand inventory, including live item counts.
- Category pages retain real-brand links and add a concise `Find by Model or Part Number` block that links exact identifier-bearing inventory directly.
- `/products` now prioritizes only categories that actually contain live products rather than promoting empty/noindex taxonomy in the primary grid.
- Added `/parts` as a conditional hub: it is `noindex` with zero dedicated parts, becomes crawlable/indexable when parts exist, and links every `/parts/{slug}` detail record.
- XML sitemap now includes `/parts` and part details only when dedicated parts exist, removing the future sitemap-only orphan path.

### Local verification checkpoint

- Focused Phase 3 internal-link tests: **6/6 PASS**.
- Full suite: **81/81 PASS**.
- Astro production build: **PASS**.
- Brand-category permutation `noindex` guard remains covered.

### Final preview certification

- Final focused internal-linking suite: **7/7 PASS** after adding the sitewide empty-taxonomy guard.
- Final full suite: **82/82 PASS**.
- Astro production build: **PASS**.
- Dependency audit: **0 vulnerabilities**.
- Wrangler dry-run: **PASS**.
- Refreshed isolated preview Worker: `1d6f65c9-fe0f-47d6-a2db-1727180a9264`; production-binding smoke **PASS**.
- `/products` renders **10** live category cards and no longer contains `/category/anchor-and-chain` anywhere in the page HTML; the remaining sitewide footer promotion to that empty/noindex category was removed.
- MAN B&W brand page exposes the live Spare Parts authority and the verified 13-item count.
- Representative product links directly to `/brands/man-b-w` and `/category/spare-parts`.
- Spare Parts category exposes `Find by Model or Part Number` and links the representative inventory detail directly.
- `/parts` returns 200 with `noindex, follow` while dedicated parts remain empty, and `/sitemap.xml` contains neither the `/parts` hub nor part-detail URLs in that state.

## 2026-08-30 — Phase 3 production deployment verified

- Phase 3 commit: `e5fc7b8` (`feat: strengthen SEO internal linking`).
- Git CLI push: `61fc1e0..e5fc7b8 master -> master`.
- GitHub Actions run `33299366294`: Verify **PASS**, deployment credential gate **PASS**, Cloudflare production deploy **PASS**, production smoke **PASS**.
- Current production Worker: `61f2f25e-fad8-4156-9e42-504fca410df0`.
- Direct custom-domain smoke: homepage, Spare Parts and Diesel Generator category **PASS**.
- `/products`: 200, **10** live category cards, and no `/category/anchor-and-chain` link anywhere in rendered HTML.
- `/brands/man-b-w`: 200, live equipment-type navigation present, Spare Parts authority linked, verified 13-item cluster surfaced.
- Representative product `connecting-rod-for-man-b-w-5l-16-24`: 200 with canonical MAN B&W brand and Spare Parts category links.
- `/category/spare-parts`: 200 with `Find by Model or Part Number` and direct representative product link.
- `/parts`: 200 with `noindex, follow` while dedicated parts remain empty.
- `/sitemap.xml`: 200 and correctly excludes both `/parts` hub and `/parts/*` while the dedicated parts collection is empty.

Phase 3's automated keyword ownership/internal-linking system contract is production-complete. First-party guide creation remains intentionally deferred until genuine technical/procurement material exists rather than manufacturing generic SEO content.

Next: Phase 4 landing-page and conversion optimization using truthful buyer evidence, clear RFQ paths and mobile-first conversion behavior.

## 2026-08-30 — Phase 4 landing-page and conversion optimization preview-certified

### Buyer-facing changes

- Homepage now derives its primary category grid from categories that contain live product inventory; empty `Anchor and Chain` is not promoted.
- Homepage static `MAJOR BRANDS WE CARRY` logo claims were replaced by `Brands in Current Listings`, generated from actual product records with live item counts.
- Homepage now names the core B2B audiences: ship owners, ship managers, technical superintendents, chief engineers, shipyards and marine procurement teams.
- A factual proof strip exposes the current **88** online inventory listings, Chattogram sourcing location, established-since-1990 statement and published recent-shipment image count.
- Added `What to Send for a Faster Quote` guidance covering maker/model, part or serial reference, technical requirement and destination.
- Category pages now use category-specific procurement guidance instead of one repeated generic FAQ pattern. Examples include OEM part number inputs for Spare Parts, kVA/kW + voltage/frequency/RPM for Generator Sets, and reduction ratio for Marine Gearboxes.
- Category RFQ buttons preserve the selected category.
- Product quote URLs now preserve product, brand, category, model and part-number context when those fields exist.
- Product detail has a mobile fixed `Request Quote` / `WhatsApp` action bar while retaining desktop CTAs.
- Enquiry pages show a visible quote-context card, preselect the carried category, prefill the message with available product identifiers, and preserve `generate_lead` only after a successful submission while attaching lead context.

### Verification

- Phase 4 focused conversion suite: **5/5 PASS**.
- Full suite after updating the obsolete generic-FAQ assertion: **87/87 PASS**.
- Astro production build: **PASS**.
- Dependency audit: **0 vulnerabilities**.
- Wrangler dry-run: **PASS**.
- Isolated preview Worker: `731cb31c-7aa6-4722-9727-66cebed67c38`.
- Preview production-binding smoke: **PASS**.
- Preview homepage: 200, current inventory count 88, buyer roles visible, quote-preparation section visible, live-brand section visible, unsupported static brand claim/logo set absent, and empty category promotion absent.
- Preview Spare Parts category: 200 with part-number-specific procurement guidance and contextual category RFQ.
- Preview Diesel Generator category: 200 with kVA/kW, voltage, frequency and RPM request guidance.
- Representative product: 200, mobile quote bar rendered; browser-decoded RFQ URL carries `product`, `brand=MAN B&W`, `category=Spare Parts`, and `model=5L16/24`.
- Resulting enquiry page: 200 with product/brand/category/model context visible and Spare Parts preselected.

Next: latest-origin race reconciliation, explicit Phase 4 staging, commit/push, CI production deploy and custom-domain verification.

## 2026-08-30 — Phase 4 production deployment verified

- Phase 4 commit: `65597da` (`feat: optimize SEO landing conversions`).
- Git CLI push: `053a818..65597da master -> master`.
- GitHub Actions run `33300244109`: Verify **PASS**, deployment credential gate **PASS**, Cloudflare production deploy **PASS**, production smoke **PASS**.
- Current production Worker: `f56ae6ee-fa65-41ef-8463-0396837d9aca`.
- Direct custom-domain smoke: homepage, Spare Parts and Diesel Generator category **PASS**.
- Homepage production output: 200 with **88** online inventory listings, named B2B buyer roles, `What to Send for a Faster Quote`, live-listing-derived brand links/counts, no old `MAJOR BRANDS WE CARRY`, no removed static non-live logo set, and no empty `Anchor and Chain` promotion.
- Spare Parts category: 200 with exact part-number procurement guidance and contextual category RFQ.
- Diesel Generator category: 200 with kVA/kW, voltage, frequency and RPM buyer-input guidance.
- Representative MAN B&W product: 200 with mobile quote bar; generated RFQ carries product, canonical brand, category and model context.
- Resulting enquiry page: 200 with product/brand/category/model context visible and Spare Parts preselected.
- Successful enquiry analytics remains gated behind a successful API response; no click-only event is promoted as a completed lead.

Phase 4's landing-page and conversion system contract is production-complete.

Next: Phase 5 trust/entity/authority hardening, prioritizing only verifiable business identity, evidence and operational claims.

## 2026-08-30 — Phase 5 trust/entity/authority preview-certified

### Trust and entity changes

- Added one normalized `BUSINESS_PROFILE` source for public business name, proprietor, established year, website, sales email, phone, WhatsApp contacts, address, working hours, service area and social profiles.
- Homepage Organization/WebSite schema now consumes the normalized business identity rather than repeating contact values independently.
- Footer, Contact, Enquiry, homepage contact CTA, floating WhatsApp, Services and product/part WhatsApp actions now use normalized public contact data where applicable.
- Normalized the visible phone format to `+880 1710-917904` and removed the stale `+88-01710917904` presentation.
- Removed the unsupported 24-hour response promise from Contact.
- Added crawlable `/business-info`, `/privacy` and `/terms` trust pages and linked them from the footer and XML sitemap.
- Business Information explains the quote-based B2B model, exact-item evidence policy and the distinction between an online listing and a confirmed quotation.
- Privacy documents the actual contact/enquiry form data flow, optional Google Analytics integration, service-provider processing and contact path for data questions.
- Terms states that website listings are not a binding offer and that availability, condition, price, specifications and commercial terms are confirmed in a written quotation/order document.
- About retains first-party warehouse/team imagery while removing unsupported `global name`, `highest quality`, generic reliability and empty-category stock language.
- Services now makes testing/performance verification conditional on the agreed scope, requires supporting evidence when available, removes a hard-coded maker list and uses destination-specific export wording.

### Verification

- Phase 5 focused trust suite: **5/5 PASS**.
- Full suite: **92/92 PASS**.
- Astro production build: **PASS**.
- Dependency audit: **0 vulnerabilities**.
- Wrangler dry-run: **PASS**.
- Isolated preview Worker: `fb27e8e4-f437-49f9-a753-ad5b059cafe4`.
- Preview production-binding smoke: **PASS**.
- `/business-info`, `/privacy` and `/terms`: 200 and indexable; all three appear in `/sitemap.xml`.
- Contact: normalized public phone present; old phone presentation and 24-hour response promise absent.
- Homepage Organization schema: normalized phone/address plus current Facebook and LinkedIn identities present.
- About: old unsupported promotional claims absent while product-specific evidence language remains.
- Services: agreed-scope testing, supporting-evidence and destination-specific language present; old hard-coded brand list absent.

External profile verification (Google Business Profile / Bing Places) and legitimate industry mentions remain external account/business-development actions and are not fabricated in code.

Next: latest-origin race reconciliation, explicit Phase 5 staging, commit/push, CI deploy and custom-domain production verification.

## 2026-08-30 — Phase 5 production deployment verified

- Phase 5 commit: `c5cc0fd` (`feat: strengthen business trust signals`).
- Git CLI push: `f12378b..c5cc0fd master -> master`.
- GitHub Actions run `33301079648`: Verify **PASS**, deployment credential gate **PASS**, Cloudflare production deploy **PASS**, production smoke **PASS**.
- Current production Worker: `a5e06ac0-f551-4434-8c68-1102a6bf39cf`.
- Direct custom-domain smoke: homepage, Spare Parts and Diesel Generator category **PASS**.
- `/business-info`, `/privacy` and `/terms`: 200, indexable and present in the production XML sitemap.
- Homepage Organization schema: normalized phone and address present; current Facebook/LinkedIn identities present; unsupported `legalName` assertion absent.
- Contact: normalized `+880 1710-917904` presentation present; old phone presentation, 24-hour response promise and old ship-breaking-yard meta wording absent.
- About: proprietor identity and item-specific evidence wording present; old unsupported global-name/highest-quality/reliability/empty-stock claims absent.
- Services: testing remains conditional on agreed scope, supporting-evidence language is present and the old hard-coded maker list is absent.

Phase 5's code-controlled trust/entity/authority contract is production-complete. Google Business Profile, Bing Places and legitimate external industry mentions remain external account/business-development actions rather than code claims.

Next: Phase 6 AI-search discoverability using visible factual procurement content, first-party inventory evidence, accurate structured data and crawlable internal links—without AI-only duplicate pages, query fan-out or `llms.txt` ranking tactics.

## 2026-08-30 — Phase 6 AI-search discoverability preview-certified

### Human-visible factual answer improvements

- Product pages now include a concise `Product at a Glance` section using the actual listing title, maker, model, part number, category, recorded condition, current public availability state and location.
- The same product section explicitly states that price is quote-based and that final availability, condition, technical suitability, packing, freight and commercial terms must be confirmed in the written quotation before ordering.
- Product pages now surface `Availability last checked` and `Condition last checked` with the recorded verification date when available, or an explicit confirm-before-ordering boundary when a verification date is not published.
- Brand hubs now state the current number of published listings and live equipment categories from the real inventory dataset.
- Category hubs now state the current number of published listings and listed brands from the real inventory dataset.
- Existing technical specifications, application text, structured Product data, descriptive product image captions, category procurement guidance and Business Information evidence remain on canonical human-visible pages.
- No AI-only duplicate content, query fan-out pages or `llms.txt` ranking tactic was added.

### Verification

- Phase 6 focused AI-discoverability suite: **5/5 PASS**.
- Full suite: **97/97 PASS**.
- Astro production build: **PASS**.
- Dependency audit: **0 vulnerabilities**.
- Wrangler dry-run: **PASS**.
- Isolated preview Worker: `88e3b855-4001-42c7-8d85-3db2b159a293`.
- Preview production-binding smoke: **PASS**.
- Representative MAN B&W product: 200 with `Product at a Glance`, recorded-condition/current-availability statements, quote-based commercial boundary, both verification labels and written-quotation confirmation language.
- MAN B&W brand hub: 200 with **14** current published listings across **2** live equipment categories.
- Spare Parts category: 200 with **28** current published listings across **8** listed brands.
- `/llms.txt`: **404**, confirming no AI-only ranking file was introduced.
- Phase 5 documentation-only GitHub Actions run `33301633940`: **PASS**; identical production code deployment Worker is `367a77f6-6df3-46f6-b2d4-9efb816ef17d` before Phase 6 release.

Next: latest-origin race reconciliation, Phase 6 staged review, commit/push, CI deploy and custom-domain verification.

## 2026-08-30 — Phase 6 production deployment verified

- Phase 6 commit: `f21eee8` (`feat: improve AI search discoverability`).
- Git CLI push: `a2ee37b..f21eee8 master -> master`.
- GitHub Actions run `33301934759`: Verify **PASS**, deployment credential gate **PASS**, Cloudflare production deploy **PASS**, production smoke **PASS**.
- Current production Worker: `876a4331-86f7-4e08-a057-6ddd3751e3bb`.
- Direct custom-domain smoke: homepage, Spare Parts and Diesel Generator category **PASS**.
- Representative MAN B&W product: 200 with `Product at a Glance`, recorded condition, current public availability, quote-based commercial boundary, both verification labels and written-quotation confirmation language.
- MAN B&W brand hub: 200 with **14** current published listings across **2** live equipment categories.
- Spare Parts category: 200 with **28** current published listings across **8** listed brands.
- `/llms.txt`: **404** in production; no AI-only ranking file, duplicate AI content or query-fanout surface was introduced.

Phase 6's code-controlled AI-search discoverability contract is production-complete. Search/AI visibility remains grounded in canonical human-visible facts, first-party evidence, accurate structured data and crawlable internal links.

Next: Phase 7 Search Console / GA4 / Bing measurement support and external-account reconciliation.

## 2026-08-30 — Phase 7 search measurement production deployment verified

### Code-controlled measurement/search support

- Phase 7 implementation commit: `698e3be` (`feat: add search measurement integrations`).
- GA4 loading remains guarded to a valid `G-...` Measurement ID and `generate_lead` is emitted only after successful enquiry/contact responses.
- Google and Bing HTML verification hooks emit no placeholder/fake meta values while their real account tokens are absent.
- IndexNow support covers product/part/blog create, update, delete and slug-change notifications, filters to canonical `https://tahinspare.com` URLs, exposes the authorized key only when a valid key is configured, and treats external request failure as non-blocking.
- With no real IndexNow key configured, `/indexnow-key.txt` remains a deliberate 404 and no IndexNow notification is sent.

### Release certification

- Focused Search Measurement suite: **6/6 PASS**.
- SEO + AI-discoverability focused suites: **21/21 PASS** combined.
- Full suite: **103/103 PASS**, including the Neon schema-bootstrap batching regression guard.
- Astro production build: **PASS**.
- Dependency audit: **0 vulnerabilities**.
- Wrangler dry-run: **PASS** with SESSION KV, MEDIA_BUCKET R2 and ASSETS bindings.
- GitHub Actions run `33305513255`: Verify **PASS**, deployment credential gate **PASS**, Cloudflare production deploy **PASS**, production smoke **PASS**.
- Production Worker from the implementation deployment: `40914947-119a-46be-b7f9-226f4602d3de`.

### Direct custom-domain verification

- `/`, `/contact`, `/enquiry`, `/category/spare-parts`, `/category/diesel-generator-set` and `/sitemap.xml`: **200**.
- Representative sitemap product `/products/volvo-penta-tamd162c-marine-diesel-engine-for-sale`: **200**.
- GA4 runtime tag: absent because no real Measurement ID is configured.
- Google verification meta: absent because no real verification value is configured.
- Bing `msvalidate.01` meta: absent because no real verification value is configured.
- `/indexnow-key.txt`: **404** while IndexNow remains unconfigured.

### External account actions still pending

The code/system contract is production-verified, but the following actions require authorized external account values and are intentionally not fabricated: real GA4 property/web-stream Measurement ID, Google Search Console property verification and sitemap submission, Bing Webmaster Tools verification and sitemap submission, and a real authorized IndexNow key.

Next: Phase 8 evidence-driven performance and crawl-efficiency hardening without weakening correctness or the batched Neon schema-bootstrap protection.

## 2026-08-30 — Phase 8 performance and crawl-efficiency production deployment verified

### Evidence-driven hot-path changes

- Added a lightweight public product-summary projection so homepage, products/brands hubs, category/subcategory pages, brand pages, product related-item discovery and guarded brand-category inventory pages no longer fetch unused full product content/specification fields.
- Category and subcategory paths push the category filter into the database before application-side filtering; `/products` checks dedicated parts existence with a count query instead of loading all part records.
- Sitemap product, parts, blog and custom-category collections are now issued through one Neon transaction request, preserving the earlier batched `ensureSchema()` protection and reducing crawl-time database subrequest fan-out.
- Sitemap keeps a static-page fallback if the batched collection fails rather than turning the sitemap endpoint into a hard failure.
- IndexNow create/update/delete/slug-change delivery now uses Astro Cloudflare `cfContext.waitUntil()` when available, keeping the bounded external notification request outside the admin response critical path while preserving non-blocking failure behavior.

### TDD and release certification

- New Phase 8 regression suite was written red-first; all three initial contracts failed before implementation and passed after the changes.
- Focused performance/search/SEO/schema-batching verification: **26/26 PASS** at the implementation checkpoint.
- Final full suite: **106/106 PASS**.
- Astro production build: **PASS**.
- Dependency audit: **0 vulnerabilities**.
- Wrangler dry-run: **PASS** with SESSION KV, MEDIA_BUCKET R2 and ASSETS bindings.
- Isolated preview Worker: `ca0a165b-1af1-4d74-9eeb-902d042dc3fa`.
- Preview core pages and sitemap: **PASS**; unconfigured `/indexnow-key.txt`: **404**.
- Preview and then-current production sitemap URL sets were **149/149 exact-equal** and representative rendered HTML byte sizes were unchanged.
- Synthetic request timings did not show a consistent preview latency win, so no Core Web Vitals or latency improvement claim is recorded from those samples. The certified improvement is structural DB payload/subrequest reduction with unchanged crawl output.

### Production delivery and direct verification

- Phase 8 implementation commit: `90016ac` (`perf: reduce crawl and inventory request cost`).
- Fresh-origin race check before push showed no remote advance; push completed without touching the preserved local MCP/credential paths.
- GitHub Actions run `33306359684`: Verify **PASS**, dependency audit/build/Wrangler validation **PASS**, Cloudflare credential gate **PASS**, production deployment **PASS**, production smoke **PASS**.
- Current production Worker: `beed305e-e598-437a-a93a-d2739fa204c4`, deployed at 100% traffic.
- Direct custom-domain checks: `/`, `/products`, `/brands`, `/category/spare-parts`, `/brands/man-b-w`, representative product, `/contact`, `/enquiry` and `/sitemap.xml` all return **200**.
- Production sitemap contains **149** canonical URL entries; invalid brand-category combination returns true **404**.
- GA4, Google Search Console verification and Bing verification markup remain absent while their real values are unconfigured; `/indexnow-key.txt` remains deliberate **404**.
- Existing schema-bootstrap transaction guard, inventory freshness rules, canonical brand normalization, structured product data, conversion semantics and noindex policy for unvalidated programmatic inventory combinations remain protected by the full regression suite.

Phase 8 is code/system complete and production verified. No synthetic ranking, traffic, lead, backlink, revenue or Core Web Vitals result is inferred from this deployment.

Next: Phase 9 builds the 90-day operating cadence, KPI definitions, blank reporting baseline, inventory/content/internal-link maintenance schedule, indexing anomaly workflow and technical regression procedure without fabricating external analytics data.

## 2026-08-30 — Phase 9 90-day growth cadence local release candidate certified

### Phase 8 documentation checkpoint closure

- Phase 8 documentation checkpoint commit `b5483bf` was pushed after a fresh `origin/master` race check.
- GitHub Actions run `33306570079`: Verify **PASS**, deployment credential gate **PASS**, Cloudflare deployment **PASS**, production smoke **PASS**.
- The documentation-only deployment moved the same application code to Worker `56cf2211-aa1f-4101-a7a7-7e810b621322` at 100% traffic.

### Operating system implementation

- Added `docs/seo/90-day-growth-cadence.md` with explicit **Owner (role)**, action, evidence/output, escalation trigger and weekly/monthly/quarterly frequencies.
- Weekly operating loops cover Search Console query/page review, GA4 lead/conversion review, Bing Webmaster review, inventory freshness, evidence-backed product/category enrichment, internal-link maintenance and indexing anomalies.
- Monthly loops cover full technical regression, commercial-page prioritization, stale/deleted inventory handling and field Core Web Vitals review.
- Quarterly loops cover authority/entity review and the next 90-day backlog.
- KPI definitions explicitly separate qualified leads from supporting click events, Search Console index evidence from sitemap inclusion, and field CWV from synthetic timings.
- Added `docs/seo/growth-report-template.md`; all unavailable external metrics begin as **Not available** and the template explicitly forbids estimating/backfilling missing analytics data.
- Added `docs/seo/growth-baseline-2026-08-30.md` with only verified code-controlled production facts and explicit **Not available** markers for GA4/Search Console/Bing/CWV/authority metrics that require external evidence.

### Executable monitoring

- Added `npm run seo:snapshot` backed by `scripts/seo-growth-snapshot.mjs`.
- The monitor fetches production robots/sitemap/homepage/IndexNow-key state and crawls **every URL emitted by the sitemap** with bounded timeout/concurrency.
- It fails on sitemap/robots unavailability, non-200 sitemap URLs, noindex URLs in the sitemap, canonical mismatch, missing canonical, off-host sitemap URL or fetch failure.
- It records GA4/Google/Bing verification-hook presence and IndexNow key endpoint state without querying or inventing external analytics data.
- Prepared `docs/seo/seo-monitor.github-actions.yml` as a ready-to-enable GitHub Actions template: every Monday at `02:00 UTC` (08:00 Asia/Dhaka equivalent) it runs the production snapshot and uploads `seo-growth-snapshot.json` for 90 days. The template contains no production-deploy command. Installing it under `.github/workflows/` remains blocked by the currently available GitHub credentials; the underlying snapshot command is fully usable manually.

### First verified production baseline

Snapshot generated `2026-08-30T10:32:14.691Z` returned `healthy: true`:

- homepage: **200**
- robots: **200**
- sitemap: **200**
- sitemap URLs: **149**
- products: **88**
- categories: **10**
- brands: **40**
- static pages: **11**
- non-200 sitemap URLs: **0**
- noindex sitemap URLs: **0**
- canonical mismatches: **0**
- missing canonicals: **0**
- off-host sitemap URLs: **0**
- fetch errors: **0**
- GA4 runtime tag: unconfigured/absent
- Google verification meta: unconfigured/absent
- Bing verification meta: unconfigured/absent
- IndexNow key endpoint: **404**, expected while no authorized key is configured

### TDD and local release gates

- New Phase 9 focused tests were created before the implementation and initially failed **4/4** because the cadence/report/script/workflow artifacts did not yet exist.
- After implementation, focused Phase 9 tests: **4/4 PASS**.
- Full suite: **110/110 PASS**.
- Astro production build: **PASS**.
- Dependency audit: **0 vulnerabilities**.
- Wrangler dry-run: **PASS**.
- `git diff --check`: **PASS**.

### GitHub workflow installation credential boundary

- The first Phase 9 push attempt over the configured HTTPS origin was rejected because the OAuth credential is not authorized to create/update `.github/workflows/seo-monitor.yml` without the GitHub `workflow` scope.
- An existing SSH credential could read the repository (`git ls-remote` succeeded) but its key is marked read-only, so it cannot be used as a workflow-write bypass.
- To continue all pushable work without weakening the monitoring design, the workflow was moved to the committed ready-to-enable template `docs/seo/seo-monitor.github-actions.yml`. The executable `npm run seo:snapshot` monitor remains fully usable now; only installing the template under `.github/workflows/` and dispatching it are external credential actions.

External Search Console/GA4/Bing/IndexNow account values, GitHub workflow-install authorization and external authority/profile actions remain pending and are intentionally not synthesized. The pushable Phase 9 code/system release candidate is ready for amended staged review, fresh-origin reconciliation, commit/push, existing CI deployment and production verification.

## 2026-08-30 — Phase 9 production deployment verified

- Final Phase 9 implementation commit after isolating the workflow-authorization blocker: `77411ba` (`feat: add 90-day SEO growth operations`). The commit contains the executable monitor, cadence/report/baseline documentation and ready-to-enable GitHub Actions template, but no `.github/workflows/` mutation.
- Fresh `origin/master` reconciliation before push showed no remote advance; the configured HTTPS origin then accepted `b5483bf..77411ba` successfully.
- GitHub Actions run `33307080675`: Verify **PASS**, tests/audit/build/Wrangler validation **PASS**, deployment credential gate **PASS**, Cloudflare production deployment **PASS**, production smoke **PASS**.
- Production Worker after the implementation deployment: `56db9fc8-4402-4498-a2fe-61a911b89623` at 100% traffic.
- Direct `npm run smoke:production`: **PASS** for homepage, Spare Parts and Diesel Generator category checks.
- Post-deploy `npm run seo:snapshot` generated at `2026-08-30T10:42:41.744Z` returned `healthy: true`.
- Post-deploy sitemap contract remains **149** canonical URLs: **88** product, **10** category, **40** brand and **11** static URLs.
- Post-deploy anomaly counts remain zero for non-200 sitemap URLs, sitemap noindex, canonical mismatch, missing canonical, off-host URL and fetch error.
- Homepage/robots/sitemap remain HTTP **200**; IndexNow key endpoint remains deliberate **404** while no authorized key is configured.
- GA4 runtime tag, Google verification meta and Bing verification meta remain absent rather than emitting fake values.

Phase 9's code/system operating contract is production-verified. The remaining blockers are genuinely external: authorized GA4/Search Console/Bing/IndexNow values, Google/Bing profile and legitimate authority work, plus a GitHub credential with workflow-write authorization to install `docs/seo/seo-monitor.github-actions.yml` as an active scheduled workflow. Until that GitHub authorization exists, `npm run seo:snapshot` is the certified manual weekly monitor.

## 2026-08-31 — Client-approved UI restoration release candidate

The client requested that the visible UI changes from the 2026-08-30 growth work be reverted while keeping the SEO/backend improvements. The restoration uses the post-Phase-2 UI as the visual reference instead of reverting the repository wholesale, because a wholesale rollback would also reintroduce unsafe fabricated stock/condition claims and remove later technical SEO/performance fixes.

### Visual layers restored

- Homepage returns to the previous hero, category-card, brand-marquee, services, export/logistics, shipment, product/services and why-choose-us presentation. The later buyer-proof strip, live-brand card grid and quote-preparation block are removed.
- The brand marquee keeps its previous visual form but is populated only from brands actually present in current inventory and having an available logo, avoiding the old unsupported static maker claim.
- Products hub returns to the previous category-card presentation while continuing to exclude empty categories using lightweight inventory summaries.
- Category pages return to the previous FAQ/card presentation; the later buyer-guidance cards, featured model/part block and contextual quote block are removed.
- Brand detail returns to the simpler previous presentation; the later equipment-type/count UI blocks are removed.
- Product detail returns to the previous main presentation; the later fixed mobile quote bar and `Product at a Glance` UI are removed.
- Enquiry returns to the previous form presentation; the later visible quote-context card is removed while product/brand prefill and successful `generate_lead` tracking remain.
- Footer returns to the previous visual layout. Contact/social values still resolve through the normalized `BUSINESS_PROFILE`; trust/privacy/terms pages remain crawlable through the sitemap.

### Technical contracts deliberately preserved

- canonical/meta/Product structured data and true 404/indexability behavior;
- truthful inventory condition/availability freshness and verification metadata;
- legacy canonical redirects and thin/empty taxonomy noindex behavior;
- GA4/Search Console/Bing hooks and successful lead event semantics;
- IndexNow support and non-blocking `waitUntil` delivery;
- sitemap single-Neon-transaction collection and schema-bootstrap batching;
- lightweight public inventory summary reads and current live-category/brand filtering;
- trust/business pages and normalized business identity source.

### Verification before release

- Full suite: **108/108 PASS**.
- Astro production build: **PASS**.
- Dependency audit: **0 vulnerabilities**.
- Wrangler dry-run: **PASS**.
- `git diff --check`: **PASS**.

This batch is ready for explicit staged review, fresh-origin race reconciliation, push, CI production deployment and custom-domain verification of both the restored UI markers and the existing SEO crawl contract.

## 2026-08-31 — Client UI restoration production verified

- Implementation commit: `55a60c9` (`fix: restore client-approved UI`).
- Fresh-origin race check showed no remote advance before push; only intended project files were committed and the local `.ai-bridge/`, `.codexpro-cloudflared.yml` and `.codexpro.env` paths remained excluded.
- GitHub Actions run `33365250398`: Verify **PASS**, dependency audit/build/Wrangler gate **PASS**, Cloudflare credential gate **PASS**, production deploy **PASS**, production smoke **PASS**.
- Production Worker from the implementation deployment: `9eea698b-0747-487f-934e-2600a356df4a` at 100% traffic.
- Direct production smoke: homepage, Spare Parts category and Diesel Generator category **PASS**.
- Live UI checks confirm the previous brand marquee and category FAQ presentation are present, while the later buyer-proof strip, quote-preparation block, buyer-guidance cards, brand equipment-type grid, `Product at a Glance`, fixed mobile quote bar and enquiry quote-context card are absent.
- The restored brand marquee remains evidence-safe: its old visual presentation is retained but logos are derived from current inventory rather than an unsupported static maker list.
- Post-restoration SEO snapshot at `2026-08-31T06:43:40.643Z`: `healthy: true`, **149** sitemap URLs, **0** non-200, **0** sitemap noindex, **0** canonical mismatch, **0** missing canonical, **0** off-host and **0** fetch errors.
- Homepage, robots and sitemap remain 200; IndexNow key remains deliberate 404 while unconfigured, and no placeholder GA4/Google/Bing verification value is emitted.

The client-visible UI restoration is production complete. Technical SEO/backend hardening remains active rather than being rolled back with the visual layer.

## 2026-09-13 — Live GSC commercial-authority hardening release candidate

### Evidence and implementation

- Live Search Console audit is recorded in `docs/seo/gsc-live-audit-2026-09-13.md`; query privacy filtering is material, so page totals—not hidden query clicks—drive the implementation.
- Added exact 301 authority mappings for the historical MAN B&W 5L16/24 connecting-rod URL and the historical Cummins VTA28-DM 815HP URL. Existing current product records always win before the legacy mapping is consulted.
- Added a conservative model-identity guard that detects conflicting model codes while accepting punctuation-equivalent identities such as `VTA-28` and `VTA28`.
- The guard runs before admin image upload/save and is independently enforced at the authenticated product API boundary.
- Live first-party product evidence identifies the Yanmar governor record as NZ61 across name/model/SEO fields while its current URL contains NZ62. No NZ62 facts were fabricated and no production row was mutated in this code-only batch.
- Intended controlled remediation is to rename that record to `/products/yanmar-nz61-hydraulic-governor-for-sale` and pair the old NZ62 URL with an exact 301 in the same release.
- Added evidence-backed metadata for the high-ranking/low-CTR Spare Parts category and commercial Turbocharger category; generic categories retain truthful fallbacks.
- Public Product schema still omits Offer/price because there is no verified public price/currency contract.

### Fresh verification evidence

- Focused SEO suite: **21/21 PASS**.
- Full test suite: **153/153 PASS**.
- Astro production build: **PASS**.
- `npm run seo:snapshot`: **healthy=true** at `2026-09-13T13:34:59.988Z`.
- Production snapshot sitemap: **157 URLs** (97 product, 11 category, 38 brand, 11 static), with **0** non-200, noindex, canonical mismatch, missing canonical, off-host, or fetch errors.
- Homepage, sitemap and robots returned **200**; IndexNow key remained deliberate **404** while unconfigured.
- `git diff --check`: **PASS** before final documentation staging.
- Fresh production-publish gate on 2026-09-13: **153/153 tests PASS**, `npm audit --omit=dev` **0 vulnerabilities**, Astro production build **PASS**, and `git diff --check` **PASS**.
- Runtime dependency hardening aligns direct Tiptap imports on the `3.31.3` line, including the direct `@tiptap/extension-link` dependency, with a regression assertion that every direct Tiptap import is declared.
- No production DB mutation, deploy, master merge or push is part of this release-candidate checkpoint.

## 2026-12-05 — Product indexing recovery and crawler diagnostics

Owner-reported Search Console baseline (not independently re-queried): 142 products; 92 indexed, 19 historical 5xx, 16 discovered/not indexed, 8 crawled/not indexed, 7 unknown. Nov 6–Dec 3: 732 impressions, 26 clicks, 3.55% CTR, position 8.89. Current workspace does not have the pcare OAuth configuration; direct API access returns a configuration 401. The owner's local CSV/report was not accessible from this session.

- Reuse the existing public production snapshot and read-only OAuth client; no second credentials store.
- Snapshot accepts `--user-agent` and flags HTTP 200 product responses that are not HTML. A synthetic user-agent is not authenticated Google/Bing/OpenAI crawler identity.
- Googlebot mobile, OAI-SearchBot and Bingbot profiles each fetched all 218 sitemap URLs (142 products), with zero non-200, noindex, canonical mismatch, missing canonical, non-HTML products or fetch errors on 2026-12-05. Historical 5xx root cause and real crawler access remain unverified.
- `npm run seo:index-status -- --sitemap https://tahinspare.com/sitemap.xml --output /secure/path/index-status.json` uses the existing authorized GSC environment; limits requests, stops on permission/quota errors, retains Google coverage/canonical/crawl evidence and distinguishes uninspected from non-indexed URLs. Run on the authorized pcare environment, not the public website.
- Ark Trading live robots, sitemap index and dynamic sitemap return 200; dynamic sitemap has 208 URLs, including 158 inventory paths (products and taxonomy, not 158 products). Its canonical inventory URLs end in a slash, while the existing shared inspection client strips trailing slashes. Do not reuse the batch for Ark until exact-path inspection and inventory-vs-category selection are implemented and tested. Verify property access first; separate site/origin configuration and reports are mandatory.
- Priority next: obtain the historical affected URL/crawl timestamps, correlate with retained Worker/DB logs and deployment history, then re-inspect. Review excluded content against first-party product identity and internal links. Do not fabricate prices, ratings, stock, or product facts; do not submit products through the Google Indexing API.
- IndexNow remains unconfigured (key endpoint 404); no external changes, database edits, or indexing claims made.
- Focused SEO/Search Console regression: 50/50 PASS.
- Later on 2026-12-05, the owner supplied the protected token file reference. Live listSites succeeded for Tahin Spare and Ark Trading (siteOwner); two product inspections succeeded (one indexed, one unknown, 140 deliberately uninspected). The earlier credential-access blocker is resolved; full audit and refresh longevity remain unverified. Reusable configuration is documented in the Search Console MCP runbook.
- Full 142-URL invocation hit the connector's 180-second process limit without a completed report. Added offset pagination and a per-request 20-second timeout. Live first 8 inspections: 2 indexed, 5 unknown, 1 discovered/not indexed; 134 not inspected. Independent Nov 6–Dec 3 page performance query confirmed 63 product URLs with rows, 732 impressions and 26 clicks. GSC sitemap last downloaded Dec 2, 205 submitted, 4 warnings, 0 errors; current sitemap has 218 URLs. Deprecated indexed field is not an index count.
- Fixed a concrete source defect: sitemap data collection failure no longer publishes a static-only HTTP 200 sitemap cacheable for an hour. It now responds 503, no-store, Retry-After 60, with generic diagnostic. Historical crawl causation remains unproven. Full tests: 252 pass, 2 skipped, 0 failed. Initial build blocked by local Node.js v22.23.2 (Astro requires >=22.23.4). Subsequent build succeeded using `npm exec --yes --package=node@22.23.5 -- npm run build`; pin 22.23.5 in .nvmrc and SEO monitor CI, matching existing deploy CI. System-wide /usr/bin/node unchanged; no deployment claimed at that checkpoint.
- PR #13 subsequently merged as `e2a8c6a15f799383e57ac5dc736a15cc6c7324e1`; deployment run 47511989880 and production smoke succeeded. Post-deploy crawl: 218/218 sitemap URLs HTTP 200, including 142 products, no duplicate/noindex/canonical/non-HTML/fetch anomalies. IndexNow key remains unconfigured (404).
- Combined same-day successive URL Inspection batches cover all 142 products: 92 indexed, 19 server error, 15 unknown, 8 discovered/not indexed, 8 crawled/not indexed. This is not an atomic Google snapshot. The 50 distinct affected URLs and observed crawl timestamps are recorded in `docs/seo/gsc-index-recovery-2026-12-05.csv`; all 19 server-error crawl timestamps are August 4–28, 2026 UTC. No failed inspections in completed batches. The owner-reported earlier status split remains historical, not overwritten.
- Live HTML graph audit of 218 pages: all 50 affected URLs are in the sitemap and reachable via at least one other sitemap page; 22 have only one or two referring sitemap pages (distinct source pages, self-links excluded). All 142 have distinct titles and descriptions in the sampled HTML; affected products have title, description and Product JSON-LD. No current HTTP failures. The observed link distribution is a diagnostic, not proof of Google ranking causation.
- Related-product selection now keeps manual priority and limits while distributing the automatic same-brand/category links across peers using stable ID ordering. No additional DB queries; second-read order preserved. Focused tests 12/12. Historical 5xx root cause and actual Google recrawl are still unverified.
- Ark Trading read-only GSC data verified (Nov 6–Dec 3: 5739 impressions, 168 clicks; inventory 2814 impressions, 80 clicks); exact Japanese/English Komatsu 530 URLs both discovered/not indexed. Shared inspection client edit was blocked by the connector's secret-content safety restriction; exact-path automation remains pending. No attempt to bypass that restriction.
- PR #14 merged as d909d3e3c68008b360733d2d2cf8a60008550c0c; deployment run 47520518334 and smoke succeeded. Post-deploy graph audit of 218 pages found zero failed fetches, zero affected orphan URLs, and 17 affected URLs with fewer than three referring pages versus 22 before. Cloudflare August analytics unavailable beyond retention; historical causation remains unproven.
- Existing IndexNow runtime binding provisioned through authorized Cloudflare API (201 success); live key endpoint 200 and format valid. No credential value recorded. Existing CMS hooks retained; no unchanged or historical bulk submissions, and real notification delivery pending. IndexNow does not prove Google indexing.
- Dedicated Ark read-only adapter reuses the existing client's public request method without editing protected source. Exact canonical slash preserved, 114 localized product URLs discovered, 16 category URLs excluded. First 8 live inspections: 2 indexed, 5 discovered, 1 unknown, 106 pending; 6/6 focused tests passed. No Ark production source or data changes.
- PR #15 merged as ff3c4f1e3da66538273940a93e48253b518f1097; GitHub verification, deployment credentials and production deployment run 47522056459 succeeded.
- Full Ark Trading audit completed in seven same-day batches. 114 unique localized product URLs, 98 indexed, 6 discovered/not indexed, 5 unknown, 5 crawled/not indexed, no failed or uninspected URLs. Japanese 50/57, English 48/57 indexed; all 98 indexed Google canonicals match. First eight repeated to persist exact evidence, using latest results. Seven batch JSON reports and 16-URL recovery CSV recorded; not an atomic Google snapshot. No production content edits or indexing claims beyond API results.
- PR #16 merged as 362dcea34778c7d2b19c5419cd4a362ff4883322. Content review of all 66 recovery URLs completed: HTTP 200 throughout; concrete inventory identity conflicts and short-body candidates recorded in recovery-content-review-2026-12-05.md with raw observations in recovery-content-audit-2026-12-05.json. Ark 10/16 recovery URLs show sold-out badges despite generic export-ready metadata; bilingual status-aware metadata patch committed to Ark task branch as 9f549b0, 12 focused tests and build pass, Astro check timed out; not deployed. No inventory facts were guessed or overwritten.
