# Republic V8 Windows career qualification — PR #461

Independent QA record for the latest Republic V8 desktop build (`QuanKing20/Republic` PR #461). This lane only adds qualification evidence, a Windows QA harness and an artifact-integrity test. No game source, historical pins or another developer's branch were edited.

## Lane and exact build identity

- QA claim: issue #65 comment [`7893417582`](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7893417582)
- QA branch: `freebuff/v8-windows-career-1220`, checked out from the exact #461 head
- Owned paths: `docs/verification/v8-windows-career-1220/**`, `tools/qa/v8-windows-career/**`, `tests/v8-windows-career-qa.test.js`
- PR #461: draft, head branch `chatgpt/overnight-runtime-report-layout-1220` at `9b2d954c7b536f57abd108f98ad9130c85fb8052`; PR base branch `chatgpt/overnight-runtime-ledger-shell-1220` at `e4a859fcfd4619b99d9b429e04fab2acffda937b`.
- Hosted checks on #461 at that head: all applicable checks passed — `quick`, `inventory`, `visual-atlas`, `real-interface`, `Studio, page, storage and server`, `In-game fault report and small-region calibration`, `Regression shard 1/4`–`4/4`, and the dependent `test` gate. Ten unrelated checks were skipped.
- Runtime tested: the exact committed #461 checkout through the real Windows `START-REPUBLIC.cmd` desktop launcher. The launcher verified snapshot `c3f27501799933f90a78aaa963c32072276bc878753fc5819ae47cef7000b8c2` with 609 files on every start.
- **V8 package limitation:** the claimed V8 ZIP (18,588,186 bytes, SHA256 `a313c23de3c240accc6cabf8f532256ef7d60131c650b4c140465dc4d9341fb3`) and its CH110 input archive (`54a98fc9d0cda8664cc2606662c913f29957abaf9ccaa091eaba2e61c6e63263`, 19,751,281 bytes) were not present locally. `tools/combined/build-v8.py` and `verify-v8.cjs` require the exact CH110 pin and were not run. Therefore the two package-only CSS files emitted by the V8 ZIP build (`src/ch107-energy.css`, `src/ch104-archive.css`) were **not independently verified** in this lane. Do not read this report as V8-ZIP acceptance.

## Windows launch, save/load, rollback and import

Harness: [`tools/qa/v8-windows-career/qualify.cjs`](../../../tools/qa/v8-windows-career/qualify.cjs). It starts the real `.cmd`, drives the real wizard and UI controls with Playwright (Chromium 1259), and records CDP network responses, console/page errors, saves, screenshots and metrics. Raw result: [`raw/qualification.json`](raw/qualification.json).

| Check | Result | Evidence |
| --- | --- | --- |
| Default `START-REPUBLIC.cmd --no-open` | Pass | 4 launches total; snapshot `c3f27501…`, 609 files; `/` and `/index.html` 302 to `index.html?storage=idb&saveworker=1&tfui=1`; flags `idb=true, worker=true, ui=true` |
| Rollback `START-REPUBLIC.cmd --rollback --no-open` | Pass | 302 to `index.html?storage=idb&saveworker=0`; flags `idb=true, worker=false, ui=false` |
| Citizen creation through real wizard | Pass | V8 Citizen, OH/D, seed 401, age 35, Private citizen; screenshot [`q0-citizen-office.png`](raw/screenshots/q0-citizen-office.png) |
| Quarter advance in real UI | Pass, 12/12 | q0→q12; cash $1→$21; 64 real story decision clicks; 0 page errors; one election-night modal required dismissal at 2028 |
| Save slot 1 through Save & Load | Pass | q3 save hash `922fd988ff829d032ac77e180daed9dc0107e82ee4ed20a65043f2b353f44cdd` |
| Export career to file | Pass | 1,092,699 bytes; SHA256 identical to current save `922fd988…` |
| Import exported file after advancing to q4 | Pass | Confirmation “Import this file without saving”; returned to q3 with hash exactly `922fd988…` |
| Rollback launch + Continue on same profile | Pass | Loaded q12 hash `e6873888e0ab199d080e1311b5847ad36b2762ee6949ede1be0f0f00f7890a2d`, identical to the last autosave |
| Default restart + Continue | Pass | Same q12 hash `e6873888…`, identical to autosave |
| Advance q12→q13, restart again, Continue | Pass | q13 hash `bcde2c87…` identical to expected q13 state |
| Console / network cleanliness | Finding | 4 × `404 http://127.0.0.1:47725/favicon.ico` (one per launch); console error count 4; page errors 0; failed requests 0 |

### Favicon 404 finding

Each browser start logs one `Failed to load resource: the server responded with a status of 404 (Not Found)`. The location was captured as `http://127.0.0.1:47725/favicon.ico`; CDP `Network.responseReceived` confirms HTTP 404. `index.html` has no `<link rel="icon">` and the `assets`/root inventory contains no favicon (see [`tests/v8-windows-career-qa.test.js`](../../../tests/v8-windows-career-qa.test.js)). This is the same 4-error cause that made the earlier `tools/runtime-profile/desktop-play.cjs` run fail its zero-console-error assertion. It is not a save or gameplay failure; it is low-severity console noise during every desktop launch. Recommended fix (not applied here because `index.html`/assets are outside this QA lane): add a small local `favicon.ico` (or SVG icon) and a `<link rel="icon" href="assets/favicon.ico">` in a claimed source lane, then rerun `desktop-play.cjs`.

### Performance and responsiveness

Single-host Windows measurements from the real launcher run (not a controlled benchmark):

| Metric | Samples | p50 | p95 | Range / notes |
| --- | --- | --- | --- | --- |
| Quarter advance (`nq(1)` click → renderer idle + autosave) | 13 (12 loop + 1 post-restart) | 181 ms | 251 ms | min 153 ms, max 251 ms |
| Screen render latency (click tab → two animation frames) | 15 (Office, People, Elections, Stories, State at q0/q7/q12) | 24 ms | 36 ms | max observed per sample list in JSON |
| Server process working set | 3 samples (`q0`, `q7`, `q12`) | — | — | 77.6 → 78.0 → 73.6 MB, stable |
| Chromium 8-process working set | 3 samples | — | — | 572.9 → 786.1 → 848.1 MB |
| Renderer JS heap used / total (CDP) | 3 samples | — | — | 8.22/17.63 MB → 23.05/67.26 MB → 19.93/89.14 MB |

Responsiveness was smooth for quarter advancement and tab switching. The browser working set is high (≈0.57 GB at start, ≈0.85 GB by q12 across 8 processes), mostly baseline Chromium overhead, and should be tracked for long sessions. One election-night modal opened after the 2028 quarter while the player was a private citizen not on the ballot; it required “Skip to results” and “Continue” before the next quarter (360-character modal excerpt in `qualification.json` timeline). That is friction for a non-candidate and worth a product decision.

Screenshots: [`q0-citizen-office.png`](raw/screenshots/q0-citizen-office.png), [`q1-after-advance.png`](raw/screenshots/q1-after-advance.png), [`q7-mid.png`](raw/screenshots/q7-mid.png), [`imported-q3.png`](raw/screenshots/imported-q3.png), [`final-q12.png`](raw/screenshots/final-q12.png), [`rollback-continue-q12.png`](raw/screenshots/rollback-continue-q12.png).

## Natural political careers

All natural runs use only starting conditions offered by the new-game screen and game functions/UI controls; no state edits, no forced wins, no historical changes. Raw records: [`raw/natural-strategist-48q.json`](raw/natural-strategist-48q.json) and [`raw/natural-planner-80q.json`](raw/natural-planner-80q.json).

| Natural run | Wall time | Final office at horizon | Office path (quarter reached) | Elections won/lost | Bills | Decisions (multi-option) | Text repeat ratio (unique/total) | Schedule use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `strategist-citizen` OH/D/401, 48 q | 40.4 s | State House | Citizen q1 → State House q14 | 5 / 0 | 6 filed, 3 enacted, 1 died, 2 live | 212 (195) | 0.535 (392/733) | 52% |
| `strategist-citizen` CA/D/406, 48 q | 9.1 s | State House | Citizen q1 → State House q16 | 4 / 0 | 7 filed, 5 enacted, 0 died, 2 live | 224 (206) | 0.525 (373/710) | 59% |
| `planner-citizen` OH/D/401, 80 q | 246.5 s | U.S. House | Citizen q1 → State House q7 → out q15 → State House q23 → U.S. House q63 | 9 / 1 | 8 filed, 2 enacted, 14 died*, 0 live | 339 (309) | 0.441 (527/1196) | 65% |
| `planner-citizen` CA/D/406, 80 q | 217.5 s | U.S. Senate | Citizen q1 → State House q10 → U.S. House q23 → Governor q31 → U.S. Senate q63 | 6 / 1 | 5 filed, 2 enacted, 3 died, 0 live | 369 (334) | 0.473 (557/1177) | 61% |

\* The OH planner bill outcome count is internally inconsistent: 14 died + 2 enacted = 16 outcomes from 8 filed bills. This is likely duplicate counting in the QA `finish()` metric (`G.done.concat(G.arch||[])` double-counting archived bills), not a proven game defect; confirm the archive/done invariant before treating it as a gameplay bug.

All four natural VM runs reported **0 diagnostic findings** and **0 uncaught gameplay exceptions**. The 12-quarter real-UI run is separate: [`raw/qualification.json`](raw/qualification.json).

### Progression and election observations

- Reaching the State House took 7–16 quarters (about 2–4 years) depending on state/strategy; this is a meaningful climb rather than an instant win. In the OH planner run the player lost re-election at q15 and spent 8 quarters out before regaining the seat at q23.
- Federal office took 15–16 years of simulated time: OH reached U.S. House at q63 (2042); CA reached Governor at q31 (2034), U.S. House at q23 (2032), and U.S. Senate at q63 (2042).
- **No natural run reached the Presidency within 20 simulated years (80 quarters).** The 48-quarter runs never reached federal office. This is not a forced-win issue; it suggests the natural ladder beyond Senate/House to President is very slow or gated by viability/filing requirements that these natural planners did not clear. The `pres` ladder showed 24/48 legal quarters but `vmax` only 0.5 in both 48-quarter runs; in the 80-quarter runs the path stopped at U.S. House/U.S. Senate. Treat this as a balance/design finding, not a broken state transition.
- **OH post-2042 election-label defect (confirmed):** after winning U.S. House at q63, the planner’s election log records “2044 State legislative seat election” (q71) and “2046 State legislative seat election” (q79) as won by the player, while `G.off` stays `4` (U.S. House). Instrumentation of the same natural run ([`raw/planner-audit-oh-80q.json`](raw/planner-audit-oh-80q.json), 0 findings, 0 errors) confirms `G.run="seat"` and `G.camp={k:"seat", ph:"prim", yr:2044/2046/2048}` while `G.off=4`. Code path: `src/sim.js:27` resets `G.run=G.off>=0?"seat":"none"` after an election; `src/career.js:26` `kindFor()` remaps `seat` to `gov`/`pres` only for offices 1/2 and returns `seat` for a U.S. House member; `ensureCamp()` then calls `buildContest("seat",yr)`. `src/contest.js:38` uses `pch()` (`src/congress.js:9`, `OFFCH[4]="USH"`) for the actual chamber, so the player is in fact re-elected to the U.S. House, but `C.k="seat"` causes `mkNight()` (`src/career.js:162`) to label the night “2044 State legislative seat election” (`KN.seat`) and drives any UI/campaign logic keyed on `C.k`. This is a confirmed election-label/incumbent-race-kind defect for federal (and likely State Senate) re-election, not dual officeholding. Recommended fix in a separately claimed source lane: map a default incumbent `"seat"` run to the held chamber’s contest kind (`ush`/`uss`/`ss`) before building the contest, then add a regression asserting a U.S. House/Senate re-election is labeled with the correct office; do not change historical pins.
- Election outcomes were competitive and not unanimous: CA lost its first State House bid in 2028 before winning in 2030; OH lost re-election in 2030. No evidence of forced player victories was observed.

### Repetition, decision weight and NPC/world signals

- **Repetition:** 44–54% of generated inbox/news texts are repeated templates. Top repeats include `news:@ retires` (10–24 times per run), roll-call/group position prompts (`inbox:grp:@’s position on “@”`, up to 21), `inbox:ask:@ asks you to back “@”` (14–19), and in CA `inbox:sto:Your platform is slipping on education, healthcare and welfare` plus its identical body line (16 each). The world remains coherent, but retirement news and position/ask prompts become visibly repetitive over a 20-year career.
- **Meaningless or low-signal decisions:** natural runs logged 212–369 decisions each, with >90% multi-option, and the 12-quarter real-UI session logged **64 story decision clicks** with only **24 unique choice labels**. Repeated labels were `Work the county party committees` (11), `Meet with your crew leaders` (10), and `Work a colleague’s hard race` (8). Many story options cost one schedule slot; the UI automation clicked through a story’s option menu until all 4 slots were spent each quarter and remained a Private citizen at q12 despite $21 cash. This is strong evidence that many decisions are interchangeable slot sinks with weak visible consequence differentiation, and that the UI does not help a new player see which choices advance ballot access.
- **NPC behavior:** the natural world ran 48–80 quarters with zero diagnostic findings and no crashes; NPC retirements and confirmations appear in the top repeated text list (retire 10–24, confirmed as 15). A detailed NPC ideology/relationship audit was not part of this lane; the retirement/confirmation churn and repetitive ask/group prompts are the observed signals.
- **Broken mechanics:** save/load/export/import/rollback/restart are exact; no uncaught page errors. Confirmed defects: (1) repeated `/favicon.ico` 404 console error on every desktop launch; (2) incumbent federal re-election is built and reported with `k="seat"`, so the election-night title/results say “State legislative seat election” for a U.S. House re-election (confirmed in the OH 80-quarter audit; likely affects U.S. Senate and State Senate too). The OH bill outcome count (14 died + 2 enacted from 8 filed) remains a QA-metric/archive reconciliation caveat rather than a confirmed game defect.

## Failed hosted tests on #456 and #460

Both gameplay PRs were reproduced in detached temporary worktrees at their exact heads without editing their branches. Full steps, logs and recommended fixes: [`pr456-reproduction.md`](pr456-reproduction.md) and [`pr460-reproduction.md`](pr460-reproduction.md). Captured logs are in [`repro-logs/`](repro-logs/).

- **#456** (`204d07db…`, base `chatgpt/tech-desktop-default-1219`): gameplay hunk in `src/campaign.js` passes its new `tests/hourly-independent-caucus-memory.test.js` 4/4, but hosted shards 2/4 and 4/4 fail because `src/campaign.js` is an extra production-source delta beyond the historical CH66 + CH69/CH74 runtime set. Failing local assertions include CH65/CH70/CH71/CH73 delta checks, CH76 pins (extra `src/campaign.js`) and save-gov-integrity (actual blob `45b33e0c…`, expected `3e717c91…`).
- **#460** (`34f7958d…`, same base): `src/stories.js` hunk passes `tests/hourly-court-story-selection.test.js` 5/5 and the CH65/CH70/CH71/CH73 delta checks, but hosted shards 3/4 and 4/4 fail CH76 because `src/stories.js` blob `6d981b15…` (91,655 bytes) differs from the CH76 donor blob `394c2c94…`; local CH76 pin test reproduces the exact mismatch.
- **Recommended fix for both:** leave historical pins and old-base branches untouched; stage only each reviewed gameplay hunk plus its regression test onto a successor source/package branch with regenerated package evidence. Do not hand-edit historical manifests or merge root source changes into the old-base branches.

## In-lane deliverables and limitations

- Added `tools/qa/v8-windows-career/qualify.cjs` (reproducible Windows launcher/UI/save/metrics harness), this report, the two PR reproduction notes, raw JSON/screenshots/logs, and `tests/v8-windows-career-qa.test.js`.
- No game source was edited. No historical pin was changed. No paid service was used. No merge or release was performed.
- V8 ZIP/CH110 archive absent locally, so the V8 package-only CSS files were not tested; only the exact #461 checkout was qualified.
- The Windows run used installed Chromium 1259 at the recorded executable path rather than a Playwright-bundled browser; results are single-host, single-run, 12 quarters, and are not a statistically controlled benchmark.
- The 12-quarter UI automation is a real-control smoke playthrough, not a strategic bot; its Private citizen final state reflects its documented slot-spending policy and is not evidence that the game blocks progression. The 80-quarter natural planner runs provide the federal-office progression evidence.
