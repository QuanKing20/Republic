# CH69 — Technical evidence

Mission: Federalis #65 comment `7853780503`. Branch `freebuff/ch69-regression-gates-1218`. Base `a0131f98988112475cf1d1e230192e51ea3d0f32` (#355). Draft PR #356 targets the #355 branch so the delta is portable and does not include an unrelated `main` merge. No production merge, no seed/threshold edit, no pinned overlay edit, no pinned production-source edit, no historical receipt rewrite.

## 1. Hosted baseline reproduction (#353, run 50384583835)

- Exact source: `45343068927caf75cd3f88b5952b7fbe9fad7aa0`.
- Job: shard 1/4, job `155451767739`; runner Node `v22.24.0`, npm `10.9.9`.
- Failure: `not ok 30 - held-back careers keep the world consistent and still move`, location `tests/career-holdout.test.js:43:10`, error `passive and noisy play is not ejected from every office (1 of 5 hold one)`.
- Raw log: `logs/hosted-50384583835-shard1-job155451767739.log`.
- The same hosted baseline shard had 416 tests, 403 pass, 1 fail (and the remaining skipped); the only failure was this holdout.

## 2. Root cause and final correction

Prior CH26/CH49/CH62 diagnosis identified two runtime-sensitive sources:

1. host-native `Math.pow`/`**` last-bit differences between Node 22 and Node 26;
2. `rnd()` calls inside `Array.prototype.sort` comparators (`src/story.js` interview selection, `src/exec.js` staff shift). Direct measurement of V8's small-array sort showed Node 22 and Node 26 call the comparator a different number of times (for example 2–4 vs 2–3 calls for 3 elements), so the shared RNG stream diverges.

### Math fix (`5efcc226f09942786827542d9f74ee06b762c2cc`)

`RULE_RAW_POWER`/`rPower` from qualified CH23/CH49 double-double arithmetic is added to `src/util.js`. Every executable gameplay `Math.pow`/`**` site in `src/alliance.js`, `src/art.js`, `src/courts.js`, `src/econ.js`, `src/economy.js`, `src/energy.js`, `src/justice.js`, `src/office.js`, `src/policy.js`, `src/politics.js`, `src/sim.js`, `src/stories.js` uses `rPower`; no global `Math` patch. `src/natview.js` is hash-pinned by historical V7/V8 source-integrity tests and is left exactly at its base content (`3adbc395…`); its chart-tick `Math.pow` is presentation-only and not changed.

### RNG sort fix (`08974cb40`)

`src/story.js` `intTick` now calls `rPickTop(X.jr, x => x.skep)` and `src/exec.js` staff `shift` calls `rShuffle(...)`; no `rnd()` is called inside an `Array.sort` comparator. `rPickTop` performs three fixed advance draws (the legacy 7-journalist comparator's typical draw budget), then one draw per candidate key. `rShuffle` assigns one draw per element and sorts the keyed records deterministically with index tie-break. The save format is unchanged.

## 3. Iteration evidence (hosted gates as isolation tool)

- **First hosted run `50398868318`** on interim commit `d131125ac` (keyed selection without stream advance + edited `src/natview.js`): shards 1–3 failed four pinned-production tests (`chamber-v7`, `chamber-v83-charts-a11y`, `chamber-v84-creator-integration`, `chamber-v841-accessibility-closure`) because `src/natview.js` is hash-pinned; shard 4 additionally failed `courts-orphan-nomination` because the keyed draw changed the RNG stream. Raw shard 4 log: `logs/hosted-first-run-shard4-failure.log`. `src/natview.js` was restored to base.
- **Second hosted run `50404242349`** on commit `c4ba570fd` (Node 22 small-array sort parity): shards 2 and 4 passed; shard 1 failed `tests/career-coverage.test.js:41` on Node 22. Raw shard 1 log: `logs/hosted-second-run-shard1-failure.log`.
- Local bisect showed baseline #355 itself fails `career-coverage` under Node 22 small-array sort behavior and fails M14b under Node 26 sort behavior, so matching either legacy sort order cannot pass the whole suite on both runtimes. The final keyed-selection variant consumes the fixed stream advance and passes all affected gates on both runtimes.

## 4. Career-holdout after the final fix

Hosted baseline (#353 Node 22): **1 of 5 hold**, required >=2. Final result on both Node 22.24.0 and Node 26.14.0: **3 of 5 hold**, and every Q64 snapshot is identical between runtimes (`holdout-after.json`; `logs/holdout-after-node22.log`, `logs/holdout-after-node26.log`):

| Job (Q64) | Held | Won-Lost | Elections | Node 22 vs 26 snapshot |
| --- | ---: | ---: | ---: | --- |
| cautious OH/D/301 | 0 | 4-1 | 5 | identical |
| chaos TX/R/302 | 1 | 5-3 | 8 | identical |
| idle NE/D/303 | 0 | 0-1 | 1 | identical |
| statesman KY/R/304 | 1 | 3-1 | 4 | identical |
| grassroots VT/D/305 | 1 | 3-0 | 3 | identical |

Total: 15 wins, 6 losses across 21 elections; all invariants hold and the test passes 4/4 on both runtimes.

## 5. M14b-rates-ratecaps baseline comparison

Baseline Node 22 passed and baseline Node 26 failed on #353 and #355 with `AssertionError: customers pay less meanwhile: 12.183093980053652 vs 12.182322983444283` (`logs/m14b-baseline-353-node22.log`, `logs/m14b-baseline-353-node26.log`; CH66 `docs/ch66/EVIDENCE.md` records the same failure). After the final fix, both Node 22 and Node 26 pass (`logs/m14b-after-node22.log`, `logs/m14b-after-node26.log`); threshold unchanged.

## 6. CH61 CRLF raw scope and save-integrity evidence

- **CH61:** base #355 failed raw SHA-256 on Windows when six pinned overlay files were checked out with CRLF (`logs/ch61-baseline-a013.log`, actual `80ae6fc4…` vs expected `2e9c9126…`). Commit `22b63e0ff05f85d0211ec7a8bc1a0cfe225719b7` adds `-text` entries to `.gitattributes` for the six files; committed LF blobs and all expected hashes are unchanged. Pinned tests pass 31/31 on Node 26 (`logs/pins-after-node26.log`) and in the 38/38 Node 22 mixed run (`logs/mixed-after-node22.log`).
- **Save integrity:** commit `6b14365260df4ab118ffba9d768d0449923220e5` regenerated `QA/screenshots/save-integrity/gov.json` with the official runner: `rejects: []`, `maxDiff: 0`, `cases: 39`, `cyclesRun: 90`, browser `ok: true`, `errors: []` (`logs/gov-integrity-runner.log`). It also heals stale CH66 evidence on #355.

## 7. Final focused and regressions

- Combined focused run (courts-orphan, career-coverage, save-gov-integrity, CH66 lifecycle, campaign lifecycle, election lost-primary, M11, M6, grassroots, calendar, audit4, primary): **143/143 pass** on Node 26 (`logs/focused-after-node26.log`).
- Node 22 mixed run (courts-orphan, career-coverage, CH61 consolidated, V8/V8.3/V8.4/V8.4.1 pins): **38/38 pass** (`logs/mixed-after-node22.log`).
- Executive-optin + resilience: pass (`logs/executive-optin-after.log`).
- Passed tests were not weakened; no expected hash, threshold or seed was edited.

## Limits and incomplete gates

- Final hosted CI is running on the published PR head; the exact run URL/result is recorded in PR #356 and the final receipt comment. Previous hosted runs are preserved above.
- Remaining host transcendentals (`Math.exp`, `Math.log`) in gameplay are not replaced; this fix covers the measured `Math.pow`/`**` and RNG-sort causes and claims no full browser-vs-Node determinism.
- The hosted baseline 1/5 failure is reproduced from the raw hosted job log; the local Windows Node 22 executable produced a different baseline split, so the Linux baseline was not re-executed locally.
- Full local four-shard rerun was not repeated on the final revision; hosted four-shard results are the full-suite gate.
