# P3 context review — batch 3

Twelve source records reviewed; ten corrected and two retained without duplicate writes. Caterpillar 3512B JF325-1 vs ZF BW 461 gearbox discrepancy and Cummins VTA-28 ambiguous ratio notation 4.087.1 disclosed, not guessed. Caterpillar 3306 malformed arrangement field clarified using historical summary; Yanmar 6N21L-SV classification NK reference explicitly requires documentary evidence. Original reports and nameplates not examined.

All-or-none guarded update matched ten exact IDs, slugs, names, timestamps, original body hashes, content fields and inventory fields/dates under row locks. Ten updated at 2026-12-08 06:55:08.565664 UTC. Independent readback confirms 10/10 exact replacement and identity/stock/condition preservation; 2/2 no-change timestamp and body hash confirmed. Five specification fields were deliberately clarified, with original text retained in rollback plan; no independent technical verification claimed. Rollback requires exact committed timestamp and replacement match.

New body hashes:
- caterpillar-3306-marine-generator-set-complete-genset: 87407d8d9313aaf93ea8c30e60208094
- caterpillar-3406di-marine-generator: 495e66cd79dfda717019cae6743aadc7
- caterpillar-3512b-dita-marine-diesel-engine-jf325-1-gearbox-for-sale: faec25e8e2942b144d5b01b5ce93cf17
- holset-kbb-r3-2-exhaust-gas-turbocharger-made-in-germany: bdd9980d54bfd7b6accb5b1025a34b49
- mitsui-man-na48-exhaust-gas-turbocharger-marine-turbo: 96f8c7dca44d1999a3571f6c6eb6849c
- niigata-napier-na45gal-turbo-blower-marine-turbocharger: 71f10662319951d02c5f0a571ef9573f
- used-cummins-vta-28-marine-engine: 549aa4cdc9a64b88448d12bc0269e2ad
- yanmar-6n21l-sv-marine-generator-set-850kva: eeed1c6542ceeadcad897a920c407a1f
- yanmar-s165l-sn-diesel-generator-set-450kva-60hz-nishishiba: 7e1df7141e073535aa37af4725a0abb2
- yanmar-t240l-st-marine-diesel-engine-spare: 9316a44c117fb3554a4b8004edbbabe1

No-change receipts:
- tsuji-crane-gearbox-sumitomo-cphfl-150a-qs-107: 545a0164d2e6b414b5dbc28e9c369329
- tsuji-crane-gearbox-sumitomo-cphfl-160a-qs-59: 9fa0994de46437002eb22d430a7a79bc

All 85 prior new corrections passed public QA. P3 39/56 reviewed; ten new live QA pending. Queue: 95 corrected DB, 11 reviewed no change, 85 live verified, 17 context reviews pending. No schema changes or ranking proof.
