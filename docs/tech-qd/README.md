# TECH-QD — CH90 verification and coverage-guided career discovery

Mission TECH-QD, dispatch `TECH-1219-v1`, issue #65 comment 7871695849. Branch `freebuff/tech-qd-1219` (owner `fb2-tech-qd-1219`) starts at CH90 head `ea0d60056811ea9ac4f2a88b359e5a74eb70ae2d`. No production merge, no spending, no game/simulation/RNG edits, no CH90 harness edits.

## CH90 verification status

- Exact-head commit `ea0d60056811ea9ac4f2a88b359e5a74eb70ae2d` checked from worktree `C:/Users/dquan/Projects/Republic-ch90`; committed blob hashes match CH90 receipts: frozen panel `b7bdc79c...`, summary `b1a51321...`, receipts `1ac25e18...`.
- Tests: `node --test tests/ch90-harness.test.js` passed 5/5 in that worktree, and hosted `quick`, `test`, and regression checks passed as observed on PR #382.
- **Hosted checks now green:** the previously pending hosted `windows` check passed (PR #382, run 50518191877 job 155877364667), along with quick/test/regression. Local caveat: a fresh Windows worktree checkout gave CRLF working files so the hash assertion failed locally (`panel` working sha `5e13253d...` vs committed blob `b7bdc79c...`); the committed blob itself is LF and correct. This is a portability finding for CH90; CH90 files and PR #382 were not modified.
- CH91 #378 artifact (`f00cde79...`) was not available locally; the frozen panel labels #368 fallback artifact `d4ddbc53...` explicitly. No claim of CH91 artifact use.
- Review-only on production merge/spend: none performed.

## FL filing mismatch isolation and reproduction

Root cause is isolated in `tools/qa/tech-qd/isolate-filing-mismatch.cjs`: at quarter 23 for staggered State Senate, UI `avail("ss", 2034)` uses `calSeatM` while `ensureCamp()`/`kindFor` tests `seatUpC(G.home,"SS",2034,G.me)`, which is false for the player district. `setRun('ss')` writes `G.run="ss"`, then the built campaign is `seat/2034/prim`; later `ensureCamp()` replaces the campaign but leaves `run=ss`. No genuine State Senate registration exists.

Real-UI reproduction is retained in `docs/tech-qd/raw/ch90-isolation-oh.json` (OH initial seed 9105, quarter 23, screenshot set `shots/ch90-isolation-oh/`): before run `seat`, after run `ss`, campaign `seat/2034/prim`, `mismatch:true`, `registered:false`, 53 real actions, 0 page/console errors. The CH90 FL trace `docs/ch90/raw/fl-r-uss-9105.json` already shows quarters 24–28 with `run=ss` and campaign `seat`. No-trigger/incomplete isolation attempts (FL idle, PA, TX, MI) are retained in `docs/tech-qd/raw/attempts-isolation/`.

## Frozen coverage panel

`docs/tech-qd/panel.json` was frozen before discovery runs (delta from CH90 head in `f1fcded9`). It fixes 8 cases: discovery seeds 7351/7353 and holdout seeds 7355/7357, each with baseline and exploration arms, all OH/D/office 0/age 40/teacher/education+health, 12 quarters, 4 slots per quarter, up to 2 inbox and 1 story decision per quarter, route `ss → gov → uss → pres`, save boundary quarter 4 slot 2 through the real Save & Load UI. Both arms run the same budget and frozen conditions. Seeds are fixed before runs; no seed shopping.

Behavior descriptors: actual lawful office (`office=...`), actual campaign stage (`camp=k/ph/in`), observed outcome `win/loss/re-entry`, legal decision/authority category, save boundary, and filing-run intent vs registration (`intent=mismatch/registered/intent-only/aligned`). State cells, action cells, election event cells, and save boundary cells are pooled as unique observed cells.

Harness: `tools/qa/tech-qd/discover.cjs` uses actual wizard clicks/typing and real UI controls only; `page.evaluate` is read-only snapshot; no forced wins, clock changes, RNG edits, or state writes. It records observed cells and actions, failures, save/load exact parity, election results, and an exact prefix for replay. Harness iterations that were wrong are retained under `docs/tech-qd/raw/attempts-baseline-v0/` and `docs/tech-qd/raw/attempts-harness-v1/`: v0 baseline did not open Office and repeated one campaign action; v1 baseline filed for President directly because `avail` was accepted without readiness (blocked after first run; no result used). Final runs have 0 failures, 0 page errors, 0 console errors, 12 quarters each, save boundary exact 8/8, and State House 2028 won in all 8.

## Measured results (final frozen 8 runs)

Source: `docs/tech-qd/summary.json` / `.csv`, raw `docs/tech-qd/raw/oh-d-*.json`.

| Panel | Arm | Mean unique cells | Mean distinct meaningful categories | Mean cells / browser-minute | Mean meaningful actions / browser-minute |
|---|---|---:|---:|---:|---:|
| discovery | undefined | 46.5 | 18 | 63.48 | 73.71 |
| discovery | undefined | 52.5 | 28 | 80.19 | 59.55 |
| holdout | undefined | 45.5 | 19 | 67.91 | 76.66 |
| holdout | undefined | 51.5 | 28.5 | 85.45 | 63.94 |

Measured exploration/baseline ratios:

- discovery: unique cells pooled 1.12x, mean unique cells 1.13x, cells/browser-minute 1.26x, distinct meaningful categories 1.56x, meaningful actions/browser-minute 0.81x.
- holdout: unique cells pooled 1.15x, mean unique cells 1.13x, cells/browser-minute 1.26x, distinct meaningful categories 1.5x, meaningful actions/browser-minute 0.83x.

The adaptive exploration policy beat the fixed baseline on cells/browser-minute, mean unique cells, pooled cells, and distinct meaningful categories on both discovery and holdout panels. It did not reach the 2x target: cells/browser-minute was 1.26x on discovery and 1.26x on holdout. Meaningful actions per browser-minute were lower (0.81x / 0.83x) because each action was chosen for new behavior cells rather than action count. 2x was a target, not a guarantee. The adaptive policy fixes two earlier defects found in negative attempts: wrong cell-key matching for campaign/network candidates, and inbox/story actions taking three of four schedule slots before other moves were considered. Earlier negative and buggy runs are retained in `docs/tech-qd/raw/attempts-negative-v1/`, `attempts-baseline-v0/`, and `attempts-harness-v1/`.

No fake executive coverage: all 8 runs end as State Representative (or office 0) in 12 quarters; Governor, U.S. Senator, and President cells are absent and the `missing_cells_no_fake_office` control passes. No false registered+mismatch cells and no executive-authority inbox cells appear in legislative office.

Controls (`tools/qa/tech-qd/controls.cjs`, `docs/tech-qd/summary.json`): real observations pass all three controls; synthetic false registration and false executive-authority cells are detected as failures (detector negative control). The false registered+mismatch cell is caught. Missing office cells are not fabricated.

## Exact replay

`docs/tech-qd/replay.json` records the frozen prefix from `oh-d-explore-d1`: 2 UI moves (Drafting tab then Analyze bill), target cell `act|bill:analyze|office=0:State Representative|camp=none`. Record pass observed q0 state and 5 cells; validation rerun from the same prefix produced `replay-pass`, `sameState:true`, `sameCells:true`. Raw runs are in `docs/tech-qd/raw/replay-record3/` and `raw/replay-validate3/`. Earlier replay attempts (`raw/replay-record/`, `raw/replay-validate/`, and the earlier exploration prefix runs) are retained and superseded by the fixed final prefix.

## Artifacts, hashes, and limits

- `docs/tech-qd/receipts.json` hashes panel, summary JSON/CSV, all 8 raw runs, isolation raw, old attempt files, replay, screenshot manifest (`docs/tech-qd/screenshot-manifest.json`, 81 PNGs), and tools.
- `docs/tech-qd/shots/` contains isolation and discovery screenshots. Screenshots were captured by Playwright; they were not manually reviewed visually in this mission.
- Replay validates one frozen prefix, not all 8 runs. Discovery runs use fixed seeds and one state/party/profile; results do not generalize to other states or profiles, and 12 quarters cannot lawfully reach Governor/Senator/President from this start within budget.
- No production merge, no spending, no CH90 changes, no CH91 artifact claim.
