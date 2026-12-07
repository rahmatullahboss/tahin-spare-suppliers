# Engine spare parts claim review — batch 6

Eleven current database source records reviewed; all lacked dated availability verification. Blanket inspection, verified inventory, immediate export and current quantity claims qualified. Historical quantities and part types retained as listed, not confirmed stock. N21 contained M200 body and M200 parts list; corrected to N21-specific enquiry content without asserting unverified compatibility. Old M200 fields preserved in rollback plan only. No original inspection or test documents examined.

All-or-none guarded update matched exact IDs, slugs, names, timestamps, original body hashes, five original content fields, inventory fields and verification dates with row locks. Eleven updated at 2026-12-07 16:57:04.186894 UTC. Independent readback confirms 11/11 exact replacements, 11/11 preserved identity and stock/condition fields and dates, and N21 M200 mismatch removed. Specification wording qualified where applicable; N21 mislabeled technical list replaced. Exact old/new values preserved; rollback only after committed timestamp and replacement match.

New body hashes:
- daihatsu-dk-32-marine-engine-genuine-spare-parts-for-sale: 7d722c0d29f81131633e3c56c2e89674
- daihatsu-dl-20-marine-engine-spare-parts: 1f766c5b8791d53b8b2695dd27dc6b9a
- daihatsu-dl22-engine-spare-parts: 1d249457f9d83a44ff3ac2544e2a12c5
- diatshu-d618-engine-spare-parts: f8f86aeb75399812755fd5758bf560f6
- genuine-man-bw-s35mc-liner-piston-ring-sets: 2c62099454072b4fea6674ef6ee760f2
- man-b-w-s26mc-marine-engine-spare-parts: 2c2f0000cb010c8501a60d42d46c441e
- man-bw-5l16-24-used-marine-engine-spare-parts: bcb68f611c2775bf3b9f8a7d467dba3a
- yanmar-m200-engine-spare-parts: 6a9c99ad55252643a3c92aa5e066460f
- yanmar-m280-engine-spare-parts: 297ff8a3621d8b7e9ad92d86c57dbf6c
- yanmar-m330-engine-spare-parts: e0b5ee647e76d11d0ff7118ba97efbf4
- yanmar-n21-engine-spare-parts: daaf8d17c8c371dca9405a66fb7178f7

Prior 28 listings passed public QA. Batch 6 public verification pending. Queue: 39 DB corrected, 28 live verified, 19 P1 pending, 84 total context reviews pending. No schema changes or ranking claim.
