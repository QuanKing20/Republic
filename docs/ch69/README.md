# CH69 — Regression isolation and repair

- **Mission:** Federalis #65 comment `7853780503` (CH69); intake #63 comment `7853780208`.
- **Branch:** `freebuff/ch69-regression-gates-1218`
- **Owner:** `fb2-ch69-regression-gates-1218`
- **Exact base:** `a0131f98988112475cf1d1e230192e51ea3d0f32` (#355)
- **Draft PR:** https://github.com/QuanKing20/Federalis/pull/356 (base `freebuff/chamber-election-lifecycle-1218`, the #355 branch)
- **Status:** draft only; no production merge, no spending, no seed/threshold change, no historical receipt rewrite, no pinned overlay or pinned production source edit.

## What was reproduced

1. **Hosted career-holdout failure (#353 base `45343068927caf75cd3f88b5952b7fbe9fad7aa0`).** Run `50384583835`, shard 1 job `155451767739`, runner Node `v22.24.0`. The job failed `tests/career-holdout.test.js:43:10`: `passive and noisy play is not ejected from every office (1 of 5 hold one)`. Raw log: `logs/hosted-50384583835-shard1-job155451767739.log`. Prior CH26/CH49/CH62 records already isolated two runtime-sensitive causes: host `Math.pow`/`**` last-bit differences and `rnd()` inside short-array `Array.sort` comparators whose V8 call sequence changed between Node 22 and Node 26.
2. **M14b energy rate caps (CH66 baseline failure).** Baseline Node 22 passed and baseline Node 26 failed on both #353 and #355 with `customers pay less meanwhile: 12.183093980053652 vs 12.182322983444283`. Baseline raw logs: `logs/m14b-baseline-353-node22.log` (pass) and `logs/m14b-baseline-353-node26.log` (fail). Portable power makes both runtimes pass; the threshold is untouched.
3. **CH61 raw byte/hash scope.** On base #355 a Windows checkout had CRLF in six pinned overlay files; the raw SHA-256 test failed although the committed LF blobs match every expected pin (`logs/ch61-baseline-a013.log`). `.gitattributes` now marks those six files `-text`; no pinned content changed.
4. **Save-integrity evidence.** `src/sim.js` changed after CH66 without regenerating `QA/screenshots/save-integrity/gov.json`; the portable power commit changes `src/sim.js` again. The official runner `tools/qa/save/gov-integrity.js` regenerated the evidence with `rejects: []`, `maxDiff: 0` (`logs/gov-integrity-runner.log`).

## Fixes, in separate commits

- `5efcc226f09942786827542d9f74ee06b762c2cc` — adds the qualified CH23/CH49 double-double `rPower` to `src/util.js`; all executable gameplay `Math.pow`/`**` sites use it. Initial deterministic keyed selection was added here; later corrected below.
- `6b14365260df4ab118ffba9d768d0449923220e5` — regenerated `QA/screenshots/save-integrity/gov.json` and the current governor screenshot through `tools/qa/save/gov-integrity.js`.
- `22b63e0ff05f85d0211ec7a8bc1a0cfe225719b7` — `.gitattributes -text` for the six pinned CH61 overlay files, keeping committed LF blobs and all expected raw hashes intact.
- `08974cb40` (full SHA in `receipts.json`) — final deterministic selection: `src/story.js` `intTick` uses `rPickTop` and `src/exec.js` staff `shift` uses `rShuffle`; no `rnd()` remains in an `Array.sort` comparator. `rPickTop` consumes three fixed advance draws (matching the legacy 7-journalist comparator draw budget) and then one key per candidate, so both runtimes draw the same stream and all calibrated gates stay stable. `src/natview.js` was restored to its pinned production content and is not modified; save format and old-save behavior are unchanged.

## Verification summary (final code)

- **Career-holdout:** Node 22.24.0 and Node 26.14.0 both pass 4/4; both hold 3 of 5 officeholders at Q64 (required >=2); all five Q64 snapshots are byte-identical across runtimes (`holdout-after.json`; `logs/holdout-after-node22.log`, `logs/holdout-after-node26.log`).
- **M14b rate caps:** Node 22 and Node 26 both pass (`logs/m14b-after-node22.log`, `logs/m14b-after-node26.log`).
- **Courts orphan nomination:** all 3 tests pass on both runtimes; **career-coverage** ladder test passes on both (`logs/focused-after-node26.log`, `logs/mixed-after-node22.log`).
- **CH66 focused suite plus save-gov/courts/coverage:** **143/143 pass** on Node 26 (`logs/focused-after-node26.log`); Node 22 mixed 38/38 pass (`logs/mixed-after-node22.log`).
- **Pinned source and CH61/CH61 pins:** 31/31 pass on Node 26 (`logs/pins-after-node26.log`); `src/natview.js` hash stays `3adbc395…` and the six CH61 overlay blobs keep their pins.
- **Save-integrity test:** passes inside the 143-test run; **executive-optin** tests pass (`logs/executive-optin-after.log`).
- **Hosted CI history:** run `50398868318` (early revision) exposed the pinned `natview.js` edit and the courts RNG-stream shift; run `50404242349` (Node 22 sort parity revision) passed shards 2 and 4 but shard 1 failed `career-coverage`; its shard 1 log is `logs/hosted-second-run-shard1-failure.log`. The final keyed-selection revision is published on PR #356; the final hosted run result is linked in the PR and receipt comment.

Details, iterations and limits are in `EVIDENCE.md`; machine-readable figures are in `receipts.json`.
