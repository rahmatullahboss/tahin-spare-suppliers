# P3 context review — batch 2

Twelve source records reviewed. Three already-qualified records retained without duplicate write. Nine corrected for unsupported reconditioning, structural integrity, condition, dispatch, historical quantity/hours and incomplete ratings. C-32 power-factor source is incomplete; actual value not guessed. HPU 1500 pressure not inferred from model. MacGregor hook load rating and fitness require original documentation. SDMO 500 hours historical, not a current reading. Original documentation not examined.

All-or-none guarded update matched nine exact IDs, slugs, names, timestamps, original body hashes, content fields and stock/condition fields/dates with row locks. Nine updated at 2026-12-08 06:16:03.064166 UTC. Independent readback confirms 9/9 exact replacement, technical specification and identity/stock/condition preservation; 3/3 no-change timestamp and body hash confirmed. Rollback requires exact committed timestamp and replacement match.

New body hashes:
- 36-ton-macgregor-crane-hook: 4e5e23878ee9e480321792760fa29a27
- caterpillar-3512-962kva-marine-generator-sale: 81dbd8d9fbdafb40e68bbf78f7b46165
- caterpillar-c-12-marine-engine-455bhp: 03576df2290988db2aa86f441f7b296e
- caterpillar-generator: a74ced72d4c59f3d29e67d01ff41c4ef
- daiko-pump-cses-1000a-marine-cooling-seawater-pump: fef57f04688b4937a5baa074c36d19e4
- iop-marine-hpu-1500-high-pressure-hydraulic-pump: b86e82e4de8f9277981bb2d5082dcc55
- sdmo-john-deere-250kva-diesel-generator-set: b398a36b420d6d53a706fd05d61760de
- used-shinko-few-400d-marine-centrifugal-pump: ebcc1f75c1cd2f6afc8b0ed97f359e40
- yanmar-6hal-htn-marine-generator-set: 1677a8b689575cfa2733d41d98a37887

No-change receipts:
- caterpillar-3512-dita-marine-engine: 463317c30b001edc0cbda6cd4ba34513
- kelvin-marine-diesel-engine-reconditioned-stock: 3f27eef67703c8c5da94be36ddb72fba
- nishishiba-ntakl-800kva-marine-brushless-alternator-450v-60hz: fcf7247d8d51f8dd4fb2046af1460b1a

All 76 prior new corrections passed public QA. P3 27/56 reviewed; nine new live QA pending. Queue: 85 corrected DB, 9 reviewed no change, 76 live verified, 29 context reviews pending. No schema changes or ranking proof.
