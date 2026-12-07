# Gearbox and turbocharger claim review — batch 2

Five current production database records reviewed. None had a dated condition or availability check. REINTJES asserted inspection, testing, calibration and OEM-level performance. Twin Disc used a blanket inspection statement. Advance asserted visual inspection and immediate yard availability. BREVO asserted inspection and cleaning, and Mitsubishi asserted visual inspection as evidence of structural integrity. Original reports not examined.

Guarded all-or-none PostgreSQL update matched the exact five IDs/slugs, original timestamps, body checksums, five original content fields, names, condition/availability values and dates, with row locks. Five rows updated at 2026-12-07 16:43:59.610787 UTC. Separate readback confirmed 5/5 exact replacement fields, 5/5 preserved identity, condition and stock values/dates, and 5/5 unchanged technical specifications. Existing historical product names, including reconditioned, remain unchanged; request documentation. No original certification, inspection or fitness-for-service determination.

| Slug | New body MD5 |
| --- | --- |
| reconditioned-reintjes-marine-gearbox-560kw | 3c1d4bc18f4b274bf22481b018f2430e |
| twin-disc-mg521-marine-reverse-gearbox | ad7a9143da8e3fbce8650885988dd4d2 |
| used-advance-hc1200-marine-gearbox | f2230ed7e68c2d0a636fdb3c524fc859 |
| used-brevo-4516-marine-gearbox | 681618919c58c3d13619e0109b7c1642 |
| used-mitsubishi-met53sd-marine-turbocharger | bc6deda9792b0754266f1d7729017cf4 |

Original and replacement fields preserved in gearbox-turbocharger-claim-plan-2026-12-07.json; independent receipt in gearbox-turbocharger-claim-readback-2026-12-07.json. Rollback must match exact replacement values and committed timestamp before restoring old content in one guarded transaction. No stock, condition or technical specification mutation. Public fresh and warm cache QA and sitemap lastmod still pending. Queue: 10 database corrections, 48 P1 pending, 113 context reviews pending. No measured SEO outcome.
