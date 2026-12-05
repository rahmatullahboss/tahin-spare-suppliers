# Product identity and content recovery — 2026-12-05

Scope: all 66 recovery URLs (Tahin 50, Ark 16). Public HTTP 200 for all. Raw observed title, description, product specification pairs, short body sample and alternate links in recovery-content-audit-2026-12-05.json. The body length measure is the first matching content div only; it is a diagnostic, not a word-count ranking target. Ark does not use the same content div.

## Tahin: correction queue (do not invent specifications)

| Canonical slug | Observed discrepancy | Action |
|---|---|---|
| nishishiba-ntakl-800kva-marine-brushless-alternator-450v-60hz | Brand field ADVANCE; title and body identify Nishishiba | Verify original nameplate, correct brand and model fields together via CMS |
| hagglunds-motor-mb-84-3800-for-sale | Title and model MB 84 33800; body and slug MB 84 3800 | Confirm nameplate and use exact model consistently |
| used-yanmar-6khl-stm-taiyo-350kva-marine-generator-set | Title 6KHL-STM; model 8KH-STM; body 8KH-ST | Confirm engine nameplate, retain canonical URL until verified |
| self-starting-motor-for-yanmar-n18-n121 | H1 N 121; model and body N21 | Verify compatibility and correct display text without unreviewed slug migration |
| diatshu-d618-engine-spare-parts | Brand field Daihatsu; inconsistent display spelling Diatshu/Dihatsu | Normalize spelling against existing canonical brand; retain old URL |
| kdu-220-7-inch-fanless-marine-panel-p | Brand absent; model KDU-220 | Verify maker rather than guessing |
| caterpillar-generator, caterpillar-3406di-marine-generator, caterpillar-c-12-marine-engine-455bhp, caterpillar-3512-dita-marine-engine, caterpillar-d399-marine-engine, sdmo-john-deere-250kva-diesel-generator-set, sulzer-rta62-marine-cylinder-liner-genuine-new, used-cummins-vta-28-marine-engine | Short first body div (54–179 characters) | Expand with confirmed inventory specifications, nameplate evidence and useful buyer questions; no arbitrary word-count target |

Do not bulk-update inventory data, availability dates, prices, or titles with conflicting model evidence. Existing slug and redirect policies stay in force. No Google reindexing claim.

## Ark: localized inventory

- All 16 recovery pages returned HTTP 200; each returned three alternate link elements.
- Ten of 16 rendered a sold-out badge but shared generic export-ready/verified descriptions. The source templates used fixed text rather than inventory status.
- Furukawa FL200-1 Japanese H1 describes an excavator, English H1 describes a wheel loader. Verify the stored category, photos and source inventory before correcting the translation.
- The Ark task branch task/seo-inventory-metadata-20261205 implements shared status-aware bilingual descriptions and removes blanket verification/export-ready claims, without changing stored products, canonical URLs, or deleting sold inventory.
- Focused tests 12/12; build passed. Full Astro check timed out at 45 seconds; not a type-check PASS. Ark deployment not performed in this checkpoint.
