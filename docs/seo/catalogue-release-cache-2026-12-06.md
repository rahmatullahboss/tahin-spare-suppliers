# Deployment-scoped catalogue cache — 2026-12-06

## Evidence

PR #26 (`bc82851`) deployed in run 47634551893. PR #25 was closed as superseded, branch retained. 53 brand/category URLs had HTTP 200 and exact canonicals, but four ordinary responses returned old metadata while no-cache requests returned the new release. Existing KV revision write `seo-brand-release-bc82851-1796552002449` returned HTTP 200; immediate readback initially did not match, then confirmed propagation. Final ordinary/no-cache comparison 53/53 identical title, description and canonical. See PR #26 comment 7455717824.

## Permanent fix

Enable Cloudflare's built-in `version_metadata` binding. The Worker passes the running version ID into the existing catalogue cache key, alongside the existing data revision. No new DB/KV namespace, no extra per-request API call, no TTL change, no global purge. A missing version binding bypasses the catalogue cache instead of reading an old namespace. Image caching is intentionally unchanged. Anonymous eligibility, pagination, tracking-query normalization, private responses, CMS mutation invalidation and KV memoization retained. Old entries expire naturally; a new Worker version starts with a cold catalogue cache. This isolates different Worker versions, not rollout propagation or KV data-revision propagation across regions.

Cloudflare reference: https://developers.cloudflare.com/workers/runtime-apis/bindings/version-metadata/

## Validation

Focused tests 10/10 PASS; full suite 270 PASS, 2 skipped, 0 failed using local Node. The pinned npm-exec test invocation timed out; existing local Astro runtime version is below its supported minimum. Require the pinned CI build and Wrangler dry-run before merging. No production deployment of this change or inventory mutation in this checkpoint. Verify ordinary metadata matches fresh render and cache HIT/MISS after release; no new Google inspection is needed.

## Production acceptance and continuous smoke checks

PR #28 merged as `a6b0caa5d62dcf85b2f87552df71a4022ac3636a`; CI build, Wrangler validation, deployment and smoke run 47656553197 all succeeded. Cloudflare settings readback confirmed the version metadata binding. Doosan, Mitsubishi, Marine Pump, Turbocharger and sitemap each returned first MISS, second HIT, HTTP 200; fresh bypass and ordinary HTML metadata matched. The 220-URL production snapshot at 13:44:01Z had zero technical anomalies. Evidence: PR #28 comment 7458409093. No manual KV write or global purge was needed. These observations are not a global edge rollout proof.

The existing production smoke command now checks ordinary/fresh title, description and exact canonical on its three stable public routes, requiring the ordinary cache header and fresh bypass. It fails stale metadata even with HTTP 200, and retains bounded retries. Non-production base URLs retain existing smoke behavior. Does not require a specific HIT/MISS state, mutate inventory, or query Google. Focused regression 14/14 PASS and actual production smoke 3/3 PASS; CI adoption pending.
