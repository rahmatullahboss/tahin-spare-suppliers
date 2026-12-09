# Sitemap article freshness — 2026-12-09

Read-only Search Console sitemap API, observed Dec 9: https://tahinspare.com/sitemap.xml submitted 2026-05-07, last downloaded 2026-12-02T13:20:36.308Z, pending false, reported submitted URLs 205, warnings 4, errors 0. API does not provide warning details in this response. Its sitemap contents indexed field is not used as a site indexing count; the URL Inspection API independently confirmed four newly indexed URLs among 50 historical problems. Current production sitemap 220 URLs, earlier full technical scan all HTTP 200.

Fresh live sitemap check: five static buyer-guide URLs have no lastmod, despite article metadata with known dates. Add accurate fixed article dates matching the deployed Article schema, four 2026-12-08 and HPU guide 2026-09-20. Static route dates take precedence over a duplicate database post URL because the static route wins routing. Exclude soft-deleted CMS posts using existing deleted_at field, consistent with public blog lookup. No fabricated today's dates, no new URLs, no database migration, no manual indexing submissions. No guarantee of fresh Google crawl.

GSC daily settled rows Dec 1–6: 371 impressions, 16 clicks; pre-most recent changes, not an uplift measurement. GA4 property discovery via GSC Wizard was rejected with payment_required. Existing direct Search Console read-only access works; do not use it to modify Google sitemap registration. Actual GA4 measurement ID remains unverified.

CI and production verification pending; verify XML dates against deployed article metadata, full current sitemap crawl and absence of deleted CMS URLs if applicable.
