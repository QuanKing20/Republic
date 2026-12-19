# TECH-QD — CH90 verification and adaptive coverage-guided career discovery (v2)

Mission TECH-QD, dispatch `TECH-1219-v1`, issue #65 comment 7871695849. Branch `freebuff/tech-qd-1219` (owner `fb2-tech-qd-1219`) starts at CH76-F/CH90 head `8ab5ce3e`/`ea0d6005`. No production merge, no spending, no game/simulation/RNG edits, no CH90 harness edits.

## CH90 verification status

- Exact CH90 head `ea0d60056811ea9ac4f2a88b359e5a74eb70ae2d`: committed blob hashes match CH90 receipts (frozen panel `b7bdc79c...`, summary `b1a51321...`, receipts `1ac25e18...`).
- Local focused tests `node --test tests/ch90-harness.test.js` passed 5/5 on an LF-normalized checkout. Fresh Windows worktree checkout exposes a CRLF-sensitive hash test in CH90 (working panel hash differs from committed LF blob); CH90 files and PR #382 were not modified.
- **Hosted CH90 checks are now green:** PR #382 quick/test/regression/windows, including windows run `50518191877` job `155877364667`.
- CH91 #378 artifact (`f00cde79...`) was not available locally; the frozen panel explicitly labels the qualified #368 package fallback (`d4ddbc53...`). No claim of CH91 artifact use.

## FL filing mismatch isolation and reproduction

Root cause isolated in `tools/qa/tech-qd/isolate-filing-mismatch.cjs`: at quarter 23 for staggered State Senate, UI `avail("ss", 2034)` uses `calSeatM` while `ensureCamp()`/`kindFor` tests `seatUpC(G.home,"SS",2034,G.me)`, false for the player district. `setRun('ss')` writes `G.run="ss"`; later `ensureCamp()` builds the player seat campaign `seat/2034/prim` and leaves `run=ss`. No genuine State Senate registration exists.

Real-UI reproduction retained in `docs/tech-qd/raw/ch90-isolation-oh.json` (OH initial seed 9105, quarter 23, screenshots `shots/ch90-isolation-oh/`): before run `seat`, after run `ss`, campaign `seat/2034/prim`, `mismatch:true`, `registered:false`, 53 real actions, 0 page/console errors. CH90 FL trace `docs/ch90/raw/fl-r-uss-9105.json` shows quarters 24–28 with `run=ss` and campaign `seat`. No-trigger/incomplete isolation attempts are retained under `docs/tech-qd/raw/attempts-isolation/`. The trigger is quarter-gated (must advance lawfully to q23); the script uses the minimum lawful path to the trigger and the real filing controls.

## v2 adaptive implementation (v1 harness bug corrected)

v1 exploration counted navigation clicks as progress, so its 4-slot loop burned on repeated `nav:Office` clicks and never used schedule slots; v1 raw runs are retained under `docs/tech-qd/raw/attempts-policy-v1/` and v1 panel/summary/receipts/prefix/replay under `docs/tech-qd/attempts/policy-v1/`. A concurrent adaptive attempt on branch commit `c42c7868` (cells/browser-minute 1.26x on both panels, mean unique cells 1.13x, distinct categories 1.56x/1.50x, 2x not reached) is preserved under `docs/tech-qd/attempts/remote-adaptive/`; its negative attempt raw is under `docs/tech-qd/raw/attempts-negative-v1/` and its replay raw under `raw/replay-record3/` and `raw/replay-validate3/`. v2 is the active final evidence; it adds exact stored-step replay, a pure deterministic policy module, stronger per-run unique-cell yield (1.41x/1.46x) and a fabricated-Governor missing-cell control.

v2 was frozen before any v2 run in `docs/tech-qd/panel.json` (`schema republic-tech-qd-panel/2`, `policy_version 2`, frozen `2026-12-19T18:59:22Z`, canonical LF SHA-256 `48bbdeac9f3d8cf595e9056c468d17b974d6cb444618274f7564637941964ffa`). It keeps the same 8 cases, seeds (`7351/7353` discovery, `7355/7357` holdout), OH/D/safe/teacher/education+health profile, 12-quarter budget, 4 slots/quarter, 2 inbox and 1 story decision/quarter, q4 Save & Load slot-2 boundary, and route `ss → gov → uss → pres`.

Harness changes:
- `tools/qa/tech-qd/policy.cjs` is a pure deterministic policy module. `rankAdaptive` ranks real legal UI candidate actions by unseen expected behavior cells at the current office/campaign stage (a multi-cell bill analyze/review/file candidate counts each expected cell), then least-used candidate category, then fixed priority/order. `chooseInboxOption` and `chooseStoryButton` pick unseen legal decision/authority cells before least-used/first. Baseline remains the fixed order `bill:draft, campaign:fund, network:call-round, election, office:fundraise`, tried once per quarter in order.
- `tools/qa/tech-qd/discover.cjs` uses real wizard clicks/typing and real UI controls only; `page.evaluate` is read-only. Navigation, quarter advance, overlay closing and tool steps are not progress and never create behavior cells. Attempts with no meaningful action are cached unavailable for the current office/stage/cash bucket/quarter. Campaign/network/draft selectors reuse an open tab instead of adding redundant navigation. Inbox/story decisions cycle unseen legal option cells.
- Behavior descriptors: office (`office=...`), actual lawful campaign stage (`camp=k/ph/in|out`, distinct from `G.run` intent), outcome events (`election-win/loss`, `left-office`, `reentry`), actual legal decision/authority category from the clicked control, save boundary result, and filing/seeking intent vs genuine registration (`mismatch/registered/intent-only/aligned`).
- `tools/qa/tech-qd/replay.cjs` records exact stored UI steps (selectors; `tool:fill`/`tool:select` form values for drafting) to an observed meaningful target cell, then replays those stored steps in a fresh browser and validates state, unique cell count, target cell and zero replay failures. No policy rerun is used for validation.

## Final frozen v2 results (8 runs, 0 failures/page/console errors, save exact 8/8)

Source: `docs/tech-qd/summary.json` / `.csv`, raw `docs/tech-qd/raw/oh-d-*.json`.

| Panel | Arm | Mean unique cells | Pooled unique cells | Mean distinct meaningful categories | Mean cells / browser-minute | Mean meaningful actions / browser-minute |
|---|---|---:|---:|---:|---:|---:|
| discovery | baseline | 40.5 | 53 | 27.0 | 76.77 | 102.44 |
| discovery | exploration | 57.0 | 74 | 41.5 | 81.59 | 114.51 |
| holdout | baseline | 39.0 | 52 | 26.5 | 87.54 | 115.14 |
| holdout | exploration | 57.0 | 74 | 41.5 | 93.20 | 130.01 |

Measured exploration/baseline ratios:
- discovery: pooled unique cells 1.40x, mean unique cells 1.41x, cells/browser-minute 1.06x, distinct meaningful categories 1.54x, meaningful actions/browser-minute 1.12x; **24 additional distinct meaningful action categories** seen only by exploration (54 vs 39 union).
- holdout: pooled unique cells 1.42x, mean unique cells 1.46x, cells/browser-minute 1.06x, distinct meaningful categories 1.57x, meaningful actions/browser-minute 1.13x; **27 additional distinct meaningful action categories** seen only by exploration (53 vs 37 union).

**Honest result:** v2 exploration now uses its same-budget slots and finds more unique observed behavior cells per run (+16.5 discovery, +18 holdout) and substantially more distinct meaningful legal actions (+14.5/+15 mean categories), but it did **not** reach the 2x cells/browser-minute target (1.06x both panels) or 2x meaningful actions/browser-minute (1.12x/1.13x). Each real UI action has similar browser overhead, so higher unique-cell yield per run does not translate to 2x per minute. 2x was a target, not a guarantee; the negative target result is reported, not forced.

No fake executive coverage: all 8 runs end as State Representative; observed offices = `["State Representative"]`; Governor, U.S. Senator and President are reported under `missingOffices`, with 0 executive-authority cells. State House 2028 is won in all 8 runs; no re-entry occurs in 12 quarters (descriptor is implemented and tested but has no observed event).

## Controls (real pass; synthetic false/missing cells fail)

`tools/qa/tech-qd/controls.cjs`, recorded in `docs/tech-qd/summary.json`:
- Real observations (8 final runs + CH90 FL mismatch snapshots + OH isolation) pass all controls; `realPass:true`.
- Synthetic false registered+mismatch observation fails `false_registered_mismatch` (found 1).
- Synthetic legislative `inbox:sign`/`inbox:exec` executive-authority cell fails `false_executive_authority_in_legislature` (found 1).
- Synthetic `Governor` office observation fails `missing_cells_no_fake_office` (unexpected `["Governor"]`).
- `syntheticAllExpectedFail:true`, `syntheticDetected:true`. Missing executive offices stay missing, never fabricated.

## Exact stored-step replay

- Primary `docs/tech-qd/replay.json`: case `oh-d-explore-d1`, 21 stored steps (including drafting `tool:fill` steps), target `act|inbox:sto:talk|office=0:State Representative|camp=seat/prim/in`; record and validate both pass, `sameState:true`, `sameCells:true`, `targetObserved:true`, 0 validation failures. Prefix `docs/tech-qd/prefix.json`; raw `docs/tech-qd/raw/replay-record/` and `replay-validate/`.
- Holdout `docs/tech-qd/replay-holdout.json`: case `oh-d-base-h1`, 12 stored steps, target `act|inbox:hear:go|office=0:State Representative|camp=seat/prim/in`; pass with `sameState:true`, `sameCells:true`, `targetObserved:true`, 0 validation failures. Prefix `docs/tech-qd/prefix-holdout.json`; raw `replay-holdout-record/` and `replay-holdout-validate/`.

## Artifacts, hashes and limits

- `docs/tech-qd/receipts.json` (`schema republic-tech-qd-receipts/2`) hashes panel, summary JSON/CSV, all 8 final raw runs, OH isolation raw, policy-v1 and remote-adaptive legacy raw/meta runs, replay JSON/prefixes/raw, screenshot manifest (`docs/tech-qd/screenshot-manifest.json`, 81 PNGs), and all tools (`discover.cjs`, `policy.cjs`, `replay.cjs`, `summarize.cjs`, `controls.cjs`, `make-receipts.cjs`, `isolate-filing-mismatch.cjs`). Text hashes canonicalize CRLF to LF for Windows/Linux consistency; screenshots are hashed as bytes.
- Canonical hashes: panel `48bbdeac9f3d8cf595e9056c468d17b974d6cb444618274f7564637941964ffa`; summary `e822025c183e85a4073639df83bb110cd106a44f1e5142f7aea047c29946a182`; summary CSV `8feced4e08b2ff5aa182751582ad40bf3e0173385fb7cd3bec0dea984fc99a60`; replay `3eb3eff8b5c4a1e680f0672f571a8aeabe1e915f96b7f41e46dfcbca1efe35aa`; replay holdout `573943b3fa0803b3bab146de126473a95135016bca9657c49e436e8354094a1b`; receipts `0a3b2176171514c454b85336d0705588942f780366994cec8ec8b86af34e090f`.
- Screenshots were captured by Playwright; they were not manually reviewed visually in this mission.
- Limits: qualified #368 fallback artifact; one OH/D profile, 12 quarters, one local headless Chromium host; replay covers two frozen prefixes, not all 8 runs; results do not generalize to other states/profiles; 12 quarters cannot lawfully reach Governor/Senator/President from this start; no CH90 edits, no CH91 claim, no production merge, no spending.
