# P3 context review — batch 1

Fifteen source records reviewed. Three already-qualified records retained without duplicate write. Twelve corrected for unsupported condition, availability, testing, inspection, approval, reconditioning or inconsistent ratings. Daihatsu DRA-3L conflicting ahead ratios 2.036/2.056 explicitly retained as discrepancy pending nameplate. Martek iECDIS approval and compliant installation not established; 430ZJ equipment purpose does not establish calibration. Existing identity, names, slugs, stock/condition fields and dates retained. Original reports and nameplates not examined.

All-or-none guarded update matched twelve exact IDs, slugs, names, timestamps, original body hashes, content fields and stock/condition fields/dates with row locks. Twelve updated at 2026-12-08 06:11:03.620244 UTC. Independent readback confirms 12/12 exact replacement and identity/stock/condition preservation; 3/3 no-change timestamp and body hash confirmed. DRA-3L specification text clarified, not a verified resolution. Rollback requires exact committed timestamp and replacement match.

New body hashes:
- caterpillar-d399-marine-engine: 54bbfac59feb7e24e5a773d8d71f9894
- cummins-kta38-dm-marine-diesel-genset: 8030c009e37cf397429bd87337904ea2
- daihatsu-dra-3l-reversible-reduction-gearbox-marine: 12c5202d450b369e20649d869097729b
- ihi-110-exhaust-gas-turbocharger-b8s00ur4029u: 709e87f2545ce645687ccf7ffa46cc21
- ihi-bbc-vtr160-turbocharger-hzb7r219c-40a-wp31: 0e48a8d0b0084d4680318d3e2381d85b
- ihi-ru110-1a-turbocharger-clc7sa00ulr45q48f: a0bed83cd2a71eb10c66a8732b119d25
- macgregor-gl8022-80ton-marine-deck-crane: dabf1b19184e9090dce94b777fb7e6b7
- reconditioned-yanmar-3kdl-marine-generator-60kva-taiyo: 51a582786e2702adcc72c1f321674c77
- used-430zj-fuel-valve-test-pump-unit-60mpa: d046cd35a91b2dd83be42ecf44279d5e
- used-martek-marine-iecdis-electronic-chart-display: 49b820d5b87be88fd87b8cc4762f7978
- volvo-penta-tamd162c-marine-diesel-engine-for-sale: d453dde77aa90fe4456d5baff61a15e7
- yanmar-6laal-utn-300-kva-marine-diesel-genset: 09d7768bc2d1a6a4ea260bc75ddf0ad4

No-change receipts:
- kdu-220-7-inch-fanless-marine-panel-p: 524e724eaf49713e8c274906131db7fc
- man-b-w-exhaust-gas-turbocharger-nr-26-182-used: cf57ff61ae752a1ab3193e5e91ebf2a8
- mitsubishi-uec-33ls-complete-cylinder-head: 20a8e098c446ad242f04c13ffe981dfc

All 64 prior new corrections passed public QA. P3 first 15 reviewed; 12 public QA pending. Queue: 76 corrected DB, 6 reviewed no change, 64 live verified, 41 context reviews pending. No schema changes or ranking proof.
