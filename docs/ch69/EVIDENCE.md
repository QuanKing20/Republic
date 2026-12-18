# CH69 — Technical evidence

Mission: Republic #65 comment `7853780503`. Branch `freebuff/ch69-regression-gates-1218`. Base `a0131f98988112475cf1d1e230192e51ea3d0f32` (#355). Draft PR #356 targets the #355 branch so the delta is portable and does not include an unrelated `main` merge. No production merge, no seed edit, no threshold edit, no pinned overlay edit, no historical receipt rewrite.

## 1. Hosted baseline reproduction (#353, run 50384583835)

- Exact source: `45343068927caf75cd3f88b5952b7fbe9fad7aa0`.
- Job: shard 1/4, job `155451767739`; runner Node `v22.24.0`, npm `10.9.9`.
- Command in the job: `node tools/ci/shard.js verify --of=4`; `node tools/ci/shard.js files --shard=1 --of=4` (54 files); `node --test "${FILES[@]}"`.
- Failure: `not ok 30 - held-back careers keep the world consistent and still move`, location `tests/career-holdout.test.js:43:10`, error `passive and noisy play is not ejected from every office (1 of 5 hold one)`.
- Raw log: `logs/hosted-50384583835-shard1-job155451767739.log`.
- Local comparison: the same exact command on this branch with Node `v22.24.0` ran 242 files total, shard 1 = 56 files, **425 tests: 416 pass, 0 fail, 9 skipped**, exit 0, 204,813 ms (`logs/shard1-node22-exact-ci.log`). The hosted baseline failure was on Linux; the local Windows Node 22 run did not reproduce the 1/5 split, which is why the raw hosted job log and the cross-runtime snapshot equality below are both recorded. Hosted CI confirmation is recorded in PR #356 when the run completes.

## 2. Root cause and correction

Production `src/` used host `Math.pow` and `**`, and two sort comparators called `rnd()`. CH26, CH49 and CH62 already measured the Node 22 vs Node 26 last-bit power divergence (for example `(1.3533834586466165, 0.35)`); the same divergence changes near-tied election outcomes.

Commit `5efcc226f09942786827542d9f74ee06b762c2cc`:

- Adds `RULE_RAW_POWER`/`rPower` from qualified CH23/CH49 double-double arithmetic to `src/util.js`; it uses no host transcendental call and no global `Math` patch.
- Replaces every executable `Math.pow`/`**` site in `src/alliance.js`, `src/art.js`, `src/courts.js`, `src/econ.js`, `src/economy.js`, `src/energy.js`, `src/justice.js`, `src/natview.js`, `src/office.js`, `src/policy.js`, `src/politics.js`, `src/sim.js`, `src/stories.js` with `rPower`.
- Replaces the two RNG-in-sort comparators with deterministic keyed selection: `src/story.js` `intTick` uses `rPickTop`; `src/exec.js` staff `shift` uses `rShuffle`.
- Keeps the save payload format and old-save behavior unchanged.

### Career-holdout before vs after

Hosted baseline (#353 Node 22 Linux): **1 of 5 hold office**, required >=2; raw log above.

After the fix on both runtimes, every Q64 snapshot is identical between Node 22.24.0 and Node 26.14.0 (`holdout-after.json`; raw logs `logs/holdout-after-node22.log`, `logs/holdout-after-node26.log`):

| Job (Q64) | Held | Won-Lost | Elections | Node 22 vs 26 snapshot |
| --- | ---: | ---: | ---: | --- |
| cautious OH/D/301 | 0 | 7-1 | 8 | identical |
| chaos TX/R/302 | 0 | 1-7 | 8 | identical |
| idle NE/D/303 | 0 | 0-1 | 1 | identical |
| statesman KY/R/304 | 1 | 5-1 | 6 | identical |
| grassroots VT/D/305 | 1 | 4-0 | 4 | identical |

Result: **2 of 5 hold office** on both runtimes; test passes 4/4 on both.

## 3. M14b-rates-ratecaps baseline comparison

`tests/m14b-rates-ratecaps.test.js` fails deterministically on Node 26 at both #353 and #355 with the same message and values:

`AssertionError: customers pay less meanwhile: 12.183093980053652 vs 12.182322983444283`.

Baseline raw logs: `logs/m14b-baseline-353-node22.log` (pass), `logs/m14b-baseline-353-node26.log` (fail). CH66 `docs/ch66/EVIDENCE.md` records the same failure on #355. After portable power: Node 22 pass and Node 26 pass (`logs/m14b-after-node22.log`, `logs/m14b-after-node26.log`). The test threshold was not changed.

## 4. Save-integrity evidence (separate commit)

`tests/save-gov-integrity.test.js` pins `src/sim.js` blob and failed on base #355 because CH66 changed `src/sim.js` without regenerating `QA/screenshots/save-integrity/gov.json`; the portable math commit changes `src/sim.js` again. Commit `6b14365260df4ab118ffba9d768d0449923220e5` regenerated the evidence with the official runner:

`NODE_PATH=D:/Documents/Republic/Graphics-QA-Dependencies/node_modules node tools/qa/save/gov-integrity.js`

Result: `rejects: []`, `maxDiff: 0`, `cases: 39`, `cyclesRun: 90`, browser `ok: true`, `errors: []` (`logs/gov-integrity-runner.log`). The save-gov test passes 10/10 (`logs/save-gov-after.log`); executive-optin tests pass 22/22 (`logs/executive-optin-after.log`).

## 5. CH61 CRLF raw byte/hash scope (separate commit)

On base #355, `tests/chamber-ch61-consolidated.test.js` failed on Windows because the six pinned overlay files were checked out with CRLF: actual SHA-256 `80ae6fc4…` vs expected `2e9c9126…` (`logs/ch61-baseline-a013.log`). The committed LF blobs match all six expected pins (`git show HEAD:<path> | sha256sum`).

Commit `22b63e0ff05f85d0211ec7a8bc1a0cfe225719b7` adds `-text` entries to `.gitattributes` for:

- `tools/qa/ch61/ch57/chamber-ch57-people.js`
- `tools/qa/ch61/ch57/chamber-ch57-people.css`
- `tools/qa/ch61/ch57/catalog-v2.json`
- `tools/qa/ch61/ch56/raceview.js`
- `tools/qa/ch61/ch56/deskview.js`
- `tools/qa/ch61/ch56/ch56.css`

The test keeps raw SHA-256 comparisons; no expected hash was rewritten. After the fix the test passes 10/10 (`logs/ch61-after.log`) and `git ls-files --eol` reports `i/lf w/lf attr/-text` for all six files.

## 6. Focused regression results

- CH66 10-file focused suite: **130 pass, 0 fail** on Node 26 (`logs/ch66-focused-130-node26.log`), preserving CH66 outcomes.
- CH69 math/save subset (6 files): **61 pass, 0 fail** (`logs/math-focused-after.log`).
- Local exact CI shard 1 Node 22: **425 tests, 416 pass, 0 fail, 9 skipped** (`logs/shard1-node22-exact-ci.log`).
- Full 4-shard hosted suite: not claimed locally; see PR #356 checks and final receipt.

## Limits and incomplete gates

- Full local 4-shard run was not repeated; shard 1 was run with the exact CI Node 22 command and the full shard passed. Hosted CI results are reported separately in PR #356/final receipt; if no hosted run is available, that gate remains open.
- The hosted baseline 1/5 failure is reproduced from the raw hosted job log; the Windows local Node 22 executable produced the passing 2/5 baseline, so the Linux-specific baseline was not re-executed on this desktop.
- CH49/CH62 note that other host transcendentals (`Math.exp`, `Math.log`) remain in `src/`; this CH69 fix covers `Math.pow`/`**` and the two RNG-in-sort sites, which are the measured causes of these gates. No claim of full browser-vs-Node determinism is made.
