# Specification recovery batch 2 — 2026-12-07

PR36 merged at c1fd2125d4ae4065c47c3699ccc9ff74318a21ee; deployment run 47752576444 success.

Ten previously empty technical specification fields populated from existing product descriptions only. Exact IDs, slugs, prior timestamps, source MD5 fingerprints and original empty values compared in an all-or-none guarded update. All ten returned at 2026-12-07 04:56:28.702799 UTC, source body fingerprints unchanged. Only technical_specifications and updated_at written; no availability, price, identity, condition, quantity or verification dates altered. No independent nameplate inspection. All new fields explicitly distinguish listed specifications from verified physical details. Load chart confirmation required for crane ratings; no inferred safe lifting configurations.

Database count after: 142 total, 90 populated, 52 empty (previously 62, original 72), 139 missing stock verification dates and 47 missing condition verification dates unchanged.

Fresh HTTP 200 exact specification and canonical 10/10; sitemap lastmod 2026-12-07 10/10; ordinary MISS 10/10 exact text. Guarded catalogue revision write seo-specification-batch2-20261207-045628 returned 200. Initial and subsequent KV readback did not match, but all ten ordinary requests subsequently returned HIT with exact new specifications. Independent KV readback subsequently matched before batch 3; PR37 merged at 0c00753eac72c1ed2570bb3073cc6df11ae4a39d and deployment run 47758591052 succeeded. Observed public content is correct at the test location. No repeated write. Rollback must compare exact new text, source fingerprint and timestamp.

Source review flags:
- MacGregor MK64 gearbox: title/part wording 11100 versus type MK 64 11000 AM 0100, worn torque/weight label. Preserve existing identity until original evidence reviewed.
- Kyokuto 40x3/4MSS: conflicting manufacturer wording and approximate capacity/speed require original source.
- Cummins KTA38-G4: stated power at 575–650 RPM warrants source review; do not promote the suspect rating or current hours/condition to new specifications.
- Mitsubishi UEC 33LS complete head and liner: unfinished condition/brand placeholders in original body require editorial review; do not invent condition.
- IHI RH228.5: speed and temperature left out of new specifications pending nameplate review; only type, serial, specification and manufacturer transcribed.
- MAN B&W S35MC ring/liner listing: historical quantities not current stock evidence. Existing body stock wording remains for review.
- Previously flagged three identity conflicts remain untouched.

No new application code, no ranking or Google indexing claim.
