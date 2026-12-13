# Political intelligence #221 review on frozen #223

Status: independent review, 2026-12-13.

- Frozen candidate: #223 at `b01b24f73536130d77ecc3d0721439c0e75cad25` (tag `freeze/223-b01b24f7`).
- Reviewed candidate: #221 at `65ff0a8802b4c33e73b461c22c0b7970a9066c57`, based on `f933a28c250175a2d8c5ee59f637806b294396a9`.
- Decision: **measurement-only integration**. #221's baseline note and benchmark tool are accepted. The gameplay delta (`creditCost` and `agendaBar` in `src/congress.js`) is **not accepted**: on the successor base it turns all three OH seed-8 mandatory careers into `political-defeat`, and it leaves an undisclosed political-intelligence regression.

## What is integrated

Only the two measurement commits from #221 (`cb6c0118`, `97df9dbc`): the research baseline and `tools/qa/political/benchmark.js`. No `src/`, `assets/` or `index.html` file changes, so saves (`SAVE_VER` 11), graphics and the six-career acceptance contract are untouched.

The review itself ran on `bcc1d8b9360ccafac282437f23634ae68acd7704`: #223 plus all three #221 commits plus one cache fix described below. That branch is evidence only and is not proposed for merge.

## Mandatory careers

`node tools/qa/gui/career-interface.js` on the review head, Chromium 159.0.8154.6:

| state | seed | mode | result | agreements |
|---|---|---|---|---|
| CA | 12 | 0 | legislative-slice-reached | 4 |
| CA | 12 | 1 | legislative-slice-reached | 4 |
| CA | 12 | 2 | legislative-slice-reached | 4 |
| OH | 8 | 0 | **political-defeat** | 0 |
| OH | 8 | 1 | **political-defeat** | 0 |
| OH | 8 | 2 | **political-defeat** | 0 |

The gate returned `accepted: false`. All three Ohio careers ended with: “Stalled in the Education Committee for two years with no action; the session ended.” The same rows are the hardened gate's input; `accept(rows)` is false because `evaluate()` cannot return `legislative-slice-reached` for a defeated career. This is the reason the gameplay delta is held back: the mission preserves all six mandatory careers.

Full output: `career-candidate.log`; report JSONs for CA-12-M0 and OH-8-M0 are in `careers/`.

## Political-intelligence regression

`tests/political-intelligence.test.js` and `tests/credit-denial.test.js`:

| tree | tests | pass | fail |
|---|---|---|---|
| #221 base `97df9dbc` | 23 | 23 | 0 |
| #221 head `65ff0a88` | 27 | 26 | 1 |
| #223 + #221 + cache fix `bcc1d8b9` | 27 | 26 | 1 |

The failing test is “intel: a career with the strategist enacts laws, records deals and does not run out of campaign money” (OH, D, seed 8): one law, assertion requires at least two. On the same career with party R, the strategist enacts seven laws. The cache fix makes the D career enact zero, so the failure is the minority gate, not the cache.

#221 changed two fixtures in that file from D to R (OH seed 3 and OH seed 8) with the assertions unchanged, and disclosed those two in the PR body. It did not disclose this third D case, which fails. The two disclosed changes also remove the minority case from those two tests.

## Credit-cache defect

`creditCost` caches chamber popularity under `CRP.v[b.id + ch]`. Every hypothetical bill built by `intel.SCAN()` and the drafting desk has `id: -1`, so all candidates in a chamber share one slot (`-1SH`). The cache is module-scoped and keyed only by quarter; `newGame` restarts at the same quarter, so it also survives into a new career. Probe evidence (`crp-probe.log`):

- The `-1SH` slot is written once and reused for later hypothetical bills.
- After `newGame`, the cached cost was `0.630`; resetting the cache gave `0.637` for the same bill and chair. Keys from the previous game (`1SH`, `7SH`) were still present.

Review fix (not integrated): do not cache hypothetical bills (`id < 0`), and reset the cache when the `G` object changes. A revised #221 should include this fix and a test that can fail.

## Federal majority restriction

The only federal-specific term is `(fed ? .5 : .2)` in `agendaBar`. For a majority-sponsored bill it produces a bar of `0.125` in Congress and `0.05` in a state house; minority bills face `0.575` and `0.23`. `creditCost` is zero for a majority sponsor.

The PR reports federal majority NPC enactment falling 28.1% to 14.9%. This review reproduced the direction with a smaller independent sample: 12 states, 100 quarters, one seed per state, no player actions, bills resolved as law or dead (`npc-before.json`, `npc-after.json`):

| group | before | after |
|---|---|---|
| federal majority | 61/234 = 26.1% | 29/159 = 18.2% |
| federal minority | 48/241 = 19.9% | 32/338 = 9.5% |
| state majority | 37/150 = 24.7% | 38/149 = 25.5% |
| state minority | 17/95 = 17.9% | 4/74 = 5.4% |

The federal majority drop is real, but smaller here than in the PR's sample, while the state majority rate is unchanged. A `0.125` bar on the majority's own bills is therefore doing substantial work; a revised candidate should either justify a nonzero federal majority bar from a named calendar constraint or set it to zero, then re-measure. This is a calibration concern, not the blocker; the Ohio careers are.

The counts differ before and after because bills still live at quarter 100 are excluded, and the gate slows resolution. These are resolved-bill rates, not cohort rates.

## Reproduction

From a checkout of the relevant revision:

~~~sh
node tools/qa/gui/career-interface.js
node --test tests/credit-denial.test.js tests/political-intelligence.test.js
node tools/qa/political/benchmark.js --seeds=4
~~~

The NPC table was produced by `.review/measure-npc.cjs` from the review workspace; it edits no game state and calls only `newGame` and `tick(1)`.

## Integration checks

On the measurement-only head `5d00ff17` (code unchanged from frozen #223):

- Full suite: 1480 tests, 1480 pass, 0 fail, 0 skipped (314.9 s). A first run under two benchmark jobs and a browser gate failed one timing test in `tests/devtools.test.js`; the test passes 23/23 alone and the clean full-suite rerun above is the recorded result.
- Six-career gate: `accepted: true`; CA seed 12 modes 0-2 at four agreements each, OH seed 8 modes 0-2 at one agreement each (Chromium 159.0.8154.6).
- Packaging: `package-acceptance --build --os-extract --browsers=msedge,chromium` passes 10/10. The ZIP is byte-identical to #223: 588 files, 14,603,972 bytes, `sha256 7c35d3d6…`; OS extraction is identical; Edge 159.0.4402.55 and Chromium 159.0.8154.6 open it offline; quarter 8 reloads with 1,449,937 saved characters identical after a full browser restart.
- `src/`, `assets/` and `index.html` are unchanged; `SAVE_VER` stays 11, so graphics and saves are preserved by construction.

## Limitation

The NPC sample is one seed per state and is not the PR's sample, so the percentages are not directly comparable to its table; the direction and the state/federal split are. The full 192-career benchmark was started at both revisions but did not finish in the review window, so its table is not re-published here. The career and focused-test evidence is complete and exact-revision.
