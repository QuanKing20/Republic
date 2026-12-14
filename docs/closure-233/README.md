# Desktop closure review · December 14, 2026

**Internal review only. Hold distribution.** Keep #233 frozen. Review the stacked #234 and #235 together. No approval carries to later integration heads or the separate codec experiment. No GPU work or migration performed.

## Revision boundary

[Hosted job index and selected log lines](hosted.json) includes conditional skips. Count only successful jobs, including aggregators.

| PR | Head | Successful jobs / workflows | Regression |
|---|---|---:|---|
| #234 | c556512574e4dd3c2aea8d52df0aae704299edb4 | 20 / 8 | 1,536 passed, one skipped |
| #235 | c0df41d1e7f81ed4aaf45e6501495f1c638992b7 | 13 / 5 | 1,542 passed, one skipped |

GitHub PR test commits 4f163ef020f29610dc88e9808056d3f0acd73ee6 and 2d6ec8b4d0878cfc6e2b602d380bb9c07a1333a4 had the same respective trees as the heads (8b9037a7e5267c64f468fac3ef20d4ca67c1471e and 409c9cab37aca2d8c5040d417ff4130774bd6613). The Playwright nominee suite passed separately 2/2 on [#234](https://github.com/QuanKing20/Republic/actions/runs/49205582773) and locally on #235, including five save/load cycles. All six required California D12 and Ohio D8 careers across M0/M1/M2 enacted laws on #234. Career CI did not trigger on #235. Both shipped identical ZIP bytes. No claim of exhaustive coverage.

## Security and ownership

- [#233 and #234 scans](https://github.com/QuanKing20/Republic/actions/runs/49205582751) checked a8b20bd849adca5ef5168f3d2ec34b20da808515 and the listed #234 head directly. Each returned two JS results and zero Python results even though the jobs succeeded. Checkpoint Markdown accepted unsafe formatting in notes, a developer-tool risk. The judicial classification test used text matching without an HTML execution sink. #235 encodes all table cells and adjusts the test without weakening the classification requirement.
- [#235 scans](https://github.com/QuanKing20/Republic/actions/runs/49205617544) returned zero JS/TS and Python results with the repository default suite and its exclusions. SARIF summarized in logs, upload disabled. Tracked secret matches zero across 758, 762 and 765 files respectively. Full advertised-ref history on #234 and #235 had three documented synthetic exceptions and no unexcused matches. Scanner controls passed 11/11. These are separate from GitHub private alerts.
- **P0 before distribution.** The token saw zero open code-scanning alerts. Secret scanning and Dependabot returned unavailable. An authorized security reviewer should list open items from each private tab, record only identifiers and severity, map affected versions to shipped files or development tools, resolve confirmed exposure and recheck. Retain an explicit unknown until then. For a successor, extend the workflow base allowlist to the actual integration target, pin checkout, review SARIF totals and fail on untriaged results. The scoped workflow currently reports counts without gating findings.
- **P1 before parallel edits.** Follow [branch ownership](../branch-owner.md). Claim a unique branch after checking #65, verify before editing, checkpoint named files with the owner, verify again and release before freezing the final SHA. Six controls exercise concurrent claims, impersonation, invalid state, remote drift, handoff and markup. Direct pushes or shared worktree access can bypass this cooperative protocol. Require an expected head for connector writers. Never assign a second writer to repair a moved branch.

## Windows recovery and live broadcasts

Both native Windows jobs passed on each head. The desktop package had 588 entries and SHA-256 3374eb857b9cc7d1edb62a961f66131bd4aecd37331fe006622452855feccc8c, independently matched on Linux. Offline Edge 158 and Chromium 160 moved an Ohio D42 v11 quarter-three save from #232 (9dccaf9804889ff7435fab5d28c3b77e0018c1d8) via file export and picker import into a different Unicode path. All 1,108,493 characters matched through slot 1 and profile restart. Export before relocation. Automatic localStorage portability is not assumed.

Damaged import kept the live game. Real quota exhaustion preserved the previous autosave and live state, surfaced a warning, allowed rescue export and recovered after space was freed. #234 also discards stale derived labels on failed metadata writes and keeps an import pending on failed save-before-replace. See tests/recovery-233.test.js. Extend upgrade coverage to long packed multi-slot careers before distribution.

The simulation advanced to a real quarter-seven election. The harness clears unrelated messages, leaves the timer running and observes 12, 30, 50, 72, 90 and 100 percent. Focus stayed inside the dialog through replacement of the controls, the background shortcut did not advance time, Enter dismissed the result and reduced-motion manual navigation matched the winner. A political loss is valid. This is a seeded simulation with browser interaction, not an entire unaided career.

[Local replay](local-transfer.json) · [Final timed frame](winner.png) · [Screenshot wrapper](capture.cjs)

**P1 accessibility.** #234 fixes dialog focus, inert background, landmarks and result naming. Keyboard and automated checks across ten desktop views and a CSS zoom proxy cannot certify screen-reader output. Run Narrator with Edge at native 100% and 200% zoom. Tab and Shift+Tab through save, failed import, rescue export and election, check error announcements and one winner announcement, then confirm focus returns and no controls clip. Repeat with reduced motion. Record actual speech and screen captures before sign-off.

## GPU decision

Reviewed stored #226 material only. Offline analysis of two earlier datasets at be109f6c yielded HOLD. The later resumed SDXL summary reports 100–109 seconds and 5.91 GiB. The raw resumed report was unavailable for independent reanalysis. Keep tiling off and migration blocked. Attach the existing resumed report and visual verdict, then rerun the offline analyzer only. Leave owner hardware and installations untouched.

## Autosave performance

The original #233 software Chromium 158 Ohio D42 trace over 200 quarters measured 158.5 ms median, 225.6 ms p95 and 394.8 ms maximum at Q198. That save spent 173.8 ms serializing, 203 ms packing (including 141.2 ms in pkLz), and 17.9 ms writing storage. First and last 40 medians were 96.6 and 194.3 ms. All 11 sampled round trips matched. The earlier 2.07-second whole-quarter observation is a different metric. These are retained summary measurements only. Temporary trace files were lost at workspace restart. Replay tools/qa/autosave-trace.js from #235 against the built #233 directory.

The [isolated pilot](https://github.com/QuanKing20/Republic/commit/646ec26fba62536e6e09df275250bb07101da105) hashes four bytes instead of three without changing the decoder, save version or match search depth. Shorter search chains cost extra storage in preliminary trials. Pack and hardening tests passed 17/17, native and prefix tests 3/3 including the prior encoding vector.

Fresh [paired data](paired.json) from [this harness](paired.cjs) in Chromium 158.0.8127.0, GPU disabled, 1440×900. The #235 package supplies the game. The pilot supplies only its packer. Each idle quarter runs the real synchronous sv("A",1) twice on the same state, alternating first writer. Nearest-rank times in milliseconds include serialization and localStorage, excluding tick and render. One run per seed. The second write may benefit from warm caches. These timings do not predict every machine.

| State | #235 median / p95 / max | Pilot median / p95 / max |
|---|---|---|
| Pennsylvania D8 | 174.4 / 248.8 / 390.5 | 155.9 / 232.1 / 346.6 |
| Nebraska R1 | 147 / 219.9 / 265.8 | 130.2 / 199.5 / 242.7 |
| All 400 pairs | 162 / 242.9 / 390.5 | 142.2 / 221.5 / 346.6 |

383 packed states, 17 plain. Both directions exactly matched saveText at Q1 and every 20th quarter in each state (22 pairs). Summed stored code units fell from 328,421,745 to 314,732,269 (4.2%). Median fell 12.2%, p95 8.8%. Peak latency remains visible. **P1 hold pilot** until native Windows cross-version read/write, corrupt input, quota, full regression, exact-head scans and independent acceptance pass. Profile serialization next. Do not drop autosaves or change retention to improve timings.

### Replay

Build separate clean #232 and pilot worktrees using node tools/package.js in each. From this evidence checkout with Playwright and a disposable Chromium executable available, run the following with paths adjusted to match those worktrees. The evidence checkout includes only documentation additions over #235.

```sh
node tools/package.js
node docs/closure-233/paired.cjs ../pilot/dist/Republic > paired-replay.json
node docs/closure-233/capture.cjs ../old232/dist/Republic dist/Republic chromium
```
