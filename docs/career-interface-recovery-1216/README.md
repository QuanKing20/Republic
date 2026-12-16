# Republic · CHAMBER 09 — Career Interface Recovery

Branch `freebuff/career-interface-recovery-1216`, base V5 `db53b58f72a5ec0a0b09a1e314c99d9ba6044775` (draft #292 head, released V5), claim marker `b4887b0a971b5a0b42acd1c8fa1fa2588a9b660e`. Sole career-interface diagnosis writer (FB2); FB1 CH07 is the sole integration writer and must transfer only after review. No merge, owner acceptance, production security clearance, spending, mobile, engine or GPU work. The frozen career holdout, seeds, gate, contract and baseline bot are untouched.

## Outcome

1. **The hosted failure is an automation/host timing timeout over a real, pre-existing scroll defect.**
   - Hosted run [#49674437199](https://github.com/QuanKing20/Republic/actions/runs/49674437199), artifact `fictional-career-interface-evidence` (artifact 16943506668): `CA-12-M0` fails at the Office rail button with `locator.click: Timeout 5000ms exceeded.` (`ci-CA-12-M0-report.json`).
   - The trace (`failure-trace.zip`) shows the click was delivered at point `(103.5, 118.5)`, inside the button box `(10, 103, 187, 31)`. The button was resolved visible, enabled and stable; no modal/overlay/dialog is present. Playwright logged `performing click action` at 56967.195 ms and the timeout fired at 61944.926 ms without a `click action done` log (`ci-trace-summary.json`).
   - The post-timeout trace snapshot already shows the real result of the click handler: `main[data-screen="Office"]`, the Office rail button `aria-current="page"`, and `.main` scroll top `2045` (`ci-trace-summary.json`). So the control was reachable and the handler ran; Playwright's post-click confirmation simply missed the 5 s action timeout while the hosted renderer was busy.
   - The same trace has one earlier completed rail click with the same slowdown: the first `Stories` click at 6.25 s took 3738 ms between `performing` and `done`. All other 29 completed rail clicks took 48 ms or less in that phase (`ci-trace-summary.json`). This is a host-side stall, not a deterministic control failure.
   - Local reproduction on exact base `db53b58f7`: `CA-12-M0` passes, and all six scenarios pass under both CI-like Node 22.24.0 + Playwright 1.66.0/Chromium 160.0.8195.19 and local Node 26.14.0 + Playwright 1.65.2/Chromium 159.0.8154.6. The hosted timeout did not reproduce locally.
   - No timeout increase, retry, force click or weakened assertion was added.

2. **Real gameplay defect (present in V4 and V5): switching screens kept the previous screen's scroll offset.**
   - `snap()` in `src/menu.js` runs after `tab` has already changed (`tab='Office'; render()`), and stores `tab` but not the previously rendered tab. `restore()` therefore sees `s.tab == tab` and restores the old `.main`/window scroll onto the new screen.
   - Hosted failure screenshot `ci-CA-12-M0-failure.png` shows Office opened scrolled to the bottom (`scrollTop 2045`): blank left content pane, header far above the viewport, only rail cards visible. The hosted passing `OH-8-M0/03-office.png` had the same mid/bottom-scroll capture.
   - V4 `d8ba303724e1a4ecb9200b8ad5a18474b6da8274` has the same defect. `git diff d8ba303..db53b58 -- src` is only the one-line `src/screens.js` carrier filter from #285; `src/menu.js` is identical. Running the new probe on a V4 worktree (`v4-scroll-before.json`) gives:
     - in-screen Office "Open press" link at scroll 423 → News scroll **423** (should be 0);
     - rail Elections scroll 900 → Office scroll **879** (max 879), Office heading top **-762** px;
     - same-tab re-render keeps 700 (this part was already correct).
   - Fixed probe (`fixed-scroll.json`) gives both tab changes scroll **0**, Office heading top **117** px, active focus on the Office rail button, and same-tab re-render still keeps 700.

3. **Smallest correction.** `src/menu.js` only (3 lines changed: `snap()` and two `restore()` guards):
   - `snap()` records `prev: typeof LT != "undefined" ? LT : null` (the tab of the previous render).
   - `restore()` computes `changed = s.prev !== s.tab`; when true it skips restoring old `main.view` and `.main`/window scroll. Same-tab re-renders, menus, wizards and focus restoration are unchanged.
   - This also avoids the forced scroll write/read on the new screen during a tab switch. It is a scroll correction, not a redesign; shared chrome is untouched.

4. **Regression test and browser evidence.**
   - `tools/qa/gui/office-tab-scroll.js` + `tests/office-tab-scroll.test.js`, wired as a step in `.github/workflows/career-interface.yml` (skips when Playwright is absent, as existing browser tests do).
   - Covers: scrolled in-screen link to News; scrolled rail Elections → Office; Office header visible; focus on the selected Office button; same-tab `render()` keeps scroll.
   - Fail-before on V4: `v4-scroll-before.json` (`ok:false`). Pass-after on fixed tree Node 22/Chromium 160: `regression-node22.log` (`ok:true`). Shard verification: `node tools/ci/shard.js verify --of=4` passes (225 files).

5. **All six career scenarios verified after the fix** (Node 22.24.0, Playwright 1.66.0, Chromium 160.0.8195.19, `accepted:true`; `fixed-six-node22.log`):
   - CA seed 12 mode 0: legislative-slice-reached, 49.5 s, 4 agreements
   - CA seed 12 mode 1: legislative-slice-reached, 51.4 s, 4 agreements
   - CA seed 12 mode 2: legislative-slice-reached, 49.6 s, 4 agreements
   - OH seed 8 mode 0: legislative-slice-reached, 47.6 s, 1 agreement
   - OH seed 8 mode 1: legislative-slice-reached, 51.5 s, 1 agreement
   - OH seed 8 mode 2: legislative-slice-reached, 51.3 s, 1 agreement

## Frozen holdout investigation (after interface work)

Frozen inputs were not changed: `tests/career-holdout.test.js`, `tools/qa/play/bot.js`, `tools/qa/gui/career-gate.js`, `tools/qa/gui/career-contract.js`, seeds and `tools/qa/gui/career-interface.js` all have zero diff.

- **Hosted and local Node 22 failure matches.** Hosted regression run #49674437066 (job 153006950581, log `tests-shard4-real.log`) fails `tests/career-holdout.test.js:43`: `passive and noisy play is not ejected from every office (1 of 5 hold one)`. Local Node 22.24.0 reproduces exactly: cautious/OH 0, chaos/TX 0, idle/NE 0, statesman/KY 0, grassroots/VT 1 → **1 of 5** (`holdout-node22.test.log`, `holdout-summary-node22.json`).
- **Local Node 26.14.0 gives a different result on the same code and seeds:** cautious/OH 1, chaos/TX 1, idle/NE 0, statesman/KY 1, grassroots/VT 1 → **4 of 5**; the test passes (`holdout-node26.test.log`, `holdout-summary-node26.json`).
- **First divergence:** cautious/OH/301 at quarter 31 has the same visible state at Q30, then its RNG state `R` differs at Q31 (Node 22 `1649110539` vs Node 26 `434227796`). This is a runtime-version numerical difference, not a strategy or seed change.
- **Likely source:** across 200,000 deterministic inputs, Node 22 and Node 26 produce identical hashes for `Math.sin/cos/tan/exp/log/log10/sqrt/tanh/atan2` and `toFixed`, but **`Math.pow` differs** (`math-scan-node22.txt` vs `math-scan-node26.txt`). For example `Math.pow(1.07, 3)` is `1.2250430000000003` on Node 22 and `1.225043` on Node 26. `src` has 20 `Math.pow` call sites used in simulation formulas (office decay/record points, alliances, justice, energy, etc.). A 1-ulp difference can cross a comparison/tie and change a downstream RNG branch, which then changes election outcomes on Node 22 vs 26.
- **Relation to existing #285 evidence:** #285 (`docs/career-action-parity-1215/README.md`) proved the 1-of-5 panel is high-variance and that the scripted bot calls `fund()`/`adBuy()`/`fieldBuy()` after a lost primary when no UI control exists. Its paired evidence: direct 23/40 vs enforce 24/40 hold an office; enforce on the gate panel 3/5 vs direct 1/5; a single unused `rnd()` draw moves chaos/TX/302 in 17/24 runs; 7/8 panels pass 2-of-5 under direct, 8/8 under enforce. Its recommendation is to keep the frozen gate and, if the owner wants a robust read, add a separate panel-distribution test decided by the owner; changing the bot would require re-baselining the gate.
- **Remaining weaknesses and proposed separate actions (not implemented here):**
  1. Acceptance results are runtime-version sensitive because of `Math.pow` precision. Pin Node 22 for acceptance runs and record the runtime in evidence; do not treat a Node 26 local pass as equivalent to the Node 22 CI gate. This lane does not change simulation math.
  2. Do not retune the frozen five-career panel or bot in this lane. A robust panel-level check would be a separate owner-approved test, as #285 recommends.
  3. The bot's lost-primary campaign calls remain a known script/UI mismatch (#285 recommendation 1); fixing it changes trajectories and needs re-baseline approval, so it is out of scope.

## Evidence files (all under `docs/career-interface-recovery-1216/`)

- `ci-CA-12-M0-failure.png` — hosted failure screenshot (Office at bottom scroll, blank left pane).
- `ci-CA-12-M0-report.json` — hosted report (actions, failure/reason, milestones).
- `ci-trace-summary.json` — extracted trace timings, hit box, post-timeout DOM/scroll facts.
- `fixed-CA-12-M0-03-office.png` — local fixed-run Office capture at 1440×900 (Office top visible).
- `v4-scroll-before.json` / `fixed-scroll.json` — probe output before/after.
- `regression-node22.log` — new regression test pass log.
- `fixed-six-node22.log` — all six career scenarios after the fix.
- `holdout-node22.test.log`, `holdout-node26.test.log`, `holdout-summary-node22.json`, `holdout-summary-node26.json` — frozen holdout results under both runtimes.
- `math-scan-node22.txt`, `math-scan-node26.txt` — math precision comparison.

## Reproduction

Run from this worktree with Node 22 and Playwright 1.66 (or the local QA dependency path):

```sh
export NODE_PATH="C:/Users/dquan/AppData/Local/Temp/pw166/node_modules"
npx -y node@22 tools/qa/gui/career-interface.js
NODE_PATH="$NODE_PATH" npx -y node@22 --test tests/office-tab-scroll.test.js
npx -y node@22 --test tests/career-holdout.test.js
node --test tests/career-holdout.test.js
```

Expected: six scenarios `accepted:true`; regression test passes; Node 22 holdout fails line 43 with `1 of 5 hold one`; Node 26 holdout passes (4 of 5). The hosted click timeout itself was not reproduced locally on either runtime; the evidence above distinguishes it from the reproducible scroll defect.

## Boundary

Hosted CI on this PR branch has not been awaited at author time; the local fixed-tree six-scenario run and regression test passed. Do not merge, spend, start mobile/engine/GPU work, change the frozen gate/seeds/bot, or transfer unrelated interface changes. FB1 should review and transfer only `src/menu.js`, `tools/qa/gui/office-tab-scroll.js`, `tests/office-tab-scroll.test.js`, the workflow test step and this evidence doc after the PR is reviewed.
