# GRAPHICS RECOVERY 07 — Election Night Reconstruction

Branch `freebuff/election-night-gate-closure-1215`, successor of released #278 `1e80328fe04371890bf3d747d2b937ca2739dbe1`, compared against exact base `145e968aa46f916a3ae4a51c2b2bff29cf031a03`.
Isolated review lane: no merge, no selected final design, no campaign simulation or `src/career.js` change, no shared shell redesign, no new runtime dependency, no mobile work, no PCX, no spending. `SAVE_VER` stays 11 and the shipped `nightH()` renderer is unchanged by default.

## Research

Sources read on 2026-12-15 (all public):

| Topic | Source | Finding applied here |
|---|---|---|
| Results graphics | AP, [U.S. Elections — Best Practices for Embeddable Graphics](https://customerzone.ap.org/s/article/US-Elections-best-practices-graphics) | Keep candidates, totals and race-call status together; use a map only when geography adds information; keep labels and colors consistent across graphics. |
| Dashboard visual types | AP, [US Elections Dashboard: Visualization Types](https://customerzone.ap.org/s/article/US-Elections-Dashboard-Visualization-Types?toc=US_Election_Services) | A summary table with a status bar and proportional bars carries a race; assign party color only after a call; pair maps with tables. |
| Public reporting format | U.S. Election Assistance Commission, [Election Results Reporting Presentation Format](https://www.eac.gov/sites/default/files/electionofficials/postelection/Election_Results_Reporting_Presentation_Format.pdf) | Use a logical, consistent order; bar lengths proportional to values; be transparent about reporting status. |
| Dashboard flow | Center for Civic Design, [Designing election dashboards that inform and build trust](https://civicdesign.org/designing-election-dashboards-that-inform-and-build-trust) | Start general (who is winning / status), then move to detail (shares, blocs, record); narrow the data to essentials. |
| Progressive vote counting | CHI 2024, [Watching the Election Sausage Get Made: How Data Journalists Visualize the Vote Counting Process in U.S. Elections](https://dl.acm.org/doi/fullHtml/10.1145/3613904.3642329) ([PDF](https://mucollective.northwestern.edu/files/2024-vote_counting_process.pdf)) | Show reporting progress explicitly while returns are incomplete; use neutral counting language so partial leads are not read as projections. |
| Broadcast rhythm | ABC Backstory, [Eric Napper reflects on 64 election broadcasts](https://www.abc.net.au/news/backstory/television/2018-03-25/eric-napper-reflects-on-producing-64-abc-election-broadcasts/9576938) | Election coverage is "report results, talk, repeat": each batch should carry one clear update, then pause for the next. |
| Live graphics | TVBEurope, [Behind the scenes of ITN's Election 2024 Live: The Results](https://www.tvbeurope.com/live-production/the-news-never-stops-behind-the-scenes-of-itns-preparations-for-election-2024-live-the-results) | Graphics are driven by live results data and analyst calls; the status and the developing story lead the screen. |
| Immersive studio | IBC, [Sky News leverages immersive sports studio to transform election night coverage](https://www.ibc.org/features/uk-general-election-sky-news-leverages-immersive-sports-studio-to-transform-election-night-coverage/11093.article) | Big reveals (the winning moment, calls) need a dedicated visual moment rather than being another row in a table. |
| Strategy-game feedback | Eonevolve, [Check the feedback loop](https://learn.eonevolve.com/topics/game-design/check-the-feedback-loop) | A delayed summary screen makes outcomes clear but is weaker when consequences are not tied to the player's next decision; pair the reveal with immediate consequences and next steps. |
| Progression and results UI | Usertack, [Strategy Game UI Design](https://usertack.com/blog/strategy-game-ui-design) | One primary action per screen; make the outcome and what comes next visible; avoid locked/dead-end states. |
| Results-screen continuity | Martin Refi, [Educational game results screen](https://www.martinrefi.com/educational-game) | Connect results to the metrics the player already knows (poll, share, office, record) to reduce memory load. |

**Research conclusions.** Use a restrained, dark, information-first broadcast language: real reporting status, real vote-share movement, clear call moments and one primary action. Keep a second, document-like dossier for players who want the full electoral record, poll comparison and career context. Do not invent projections, exit polls, timings, counties or vote totals. During counting, say only what the reported batches support ("leads by", "level at", "X called") and never imply a final outcome before the count ends.

## What changed

- **`src/nightview.js`** (new) wraps the global `nightH()` after `src/hq.js`. With no variant selected it delegates the original renderer's output byte-for-byte. `?night=A` / `?night=B` or `window.__NIGHT_VARIANT__` activates a presentation; `?night=base` / unset keeps the shipped overlay. It only reads `G.en` and the existing game helpers (`enTimer`, `usMap`, `stateEV`, `OFFN`, existing escaping), never mutates `G.en` and never changes election results, counting, `enTimer()` or `enClose()`.
- **Alternative A — premium election-night broadcast.** Masthead with live/final stamp, race title, real "Reporting batch n of m" status, reporting meter/progressbar, candidate comparison rows with real shares and proportional bars, real vote-share trend chart built from `G.en.fr` frames, presidential electoral-vote scoreboard/bar, the game's real `usMap` with called states shaded and state calls/closest called states, then a dominant final result panel with real shares, margin, last-poll comparison, political outcome, other results and Continue. A short-height desktop rule keeps the result and Continue above the fold at 1280×720.
- **Alternative B — political results dossier.** Masthead/title/statusline, reporting ledger, latest state-call table during a presidential count (latest 6 of N, clearly labeled), final verdict with Victory / Defeat / Primary defeat / Not on ballot status, actual electoral performance tables, community blocs, last-poll comparison, political consequences and career record (office held, enacted laws, election defeats, dated career entries), national and other results, Continue.
- **`src/night.css`** (new): isolated rules scoped to `.nv-a` / `.nv-b`, restrained dark palette, responsive fallback and reduced-motion disables transitions. Loaded last in `index.html`.
- **`index.html`**: two lines added (stylesheet link, script tag after `src/hq.js`).
- **`tests/nightview.test.js`** (new): 8 focused tests covering unchanged default output, non-mutation, A/B structure and controls, victory/defeat/primary loss/uncontested nomination, offices, presidential data, minimal/no-data and escaping.
- **`tools/qa/election-night-fixtures.js`**: discovers real fixture saves by running the actual game harness/seeds. No fabricated fixture result.
- **`tools/qa/election-night-preview.js`**: local preview server (`?night`/`/preview/<baseline|A|B>?scenario=...&step=...&pause=1`, also `/play.html?variant=...`).
- **`tools/qa/election-night-review.js`**: reproducible Playwright evidence: extracts exact base with `git archive`, captures before/after, audits, keyboard, saves, performance, writes `evidence.json`, `manifest.json` and `gallery.html`.
- **`tools/qa/election-night-package.js`**: builds and verifies the single-extraction offline ZIP described below.

## Real fixtures and coverage

Every fixture is a real saved career produced by the game's own seeded simulation in the Node harness; fixtures used by the preview package are synthetic test careers, not personal saves.

| Scenario | Seed / state / office / effort | Real result |
|---|---|---|
| `seat-win` | 1 OH state legislative seat, strong | Tester wins |
| `seat-loss` | 2 OH state legislative seat, none | Tester loses |
| `house-win` | 1 OH U.S. House, strong | Tester wins, 3-way race (R + I) |
| `house-loss` | 12 OH U.S. House, modest | Tester loses |
| `gov-win` | 1 VT Governor, strong | Tester wins contested primary then general |
| `senate-win` | 1 OH U.S. Senate, strong | Tester wins |
| `pres-win` | 1 OH President, strong | Tester wins contested primary then general; 9 batches |
| `pres-loss` | 3 OH President, none | Tester loses after contested primary |
| `primary-loss` | 4 OH President, none | Eliminated in primary, not on November ballot (`myShare` null) |
| `uncontested` | 1 OH state legislative seat, modest | Real unopposed nomination (no primary) then contested general |
| `no-data` | new game | No `G.en`; overlay absent, `nightH()` empty |

**Primary and uncontested verification.** Contested primary wins are verified by `gov-win` and `pres-win` (real primary news: "Tester wins the Democratic primary"), and a contested primary defeat by `primary-loss` ("Jerome Sutter defeats Tester in the Democratic primary"; no invented general share for the player). The simulation does not produce a player uncontested general election: in all discovered seeds the player's real uncontested path is an unopposed primary nomination followed by a contested November race; `uncontested` captures that exact real path. No fixture promotes an unopposed nomination into a general walkover.

## Before / after evidence

Evidence directory `QA/screenshots/election-night-1215/`:

- **40 PNGs**: 10 before (exact base commit captured with `git archive`) and 30 after (A 15, B 15).
  - Final U.S. House result at 1280×720, 1440×900, 1920×1080 and 2560×1600, DPR 1: before default + A + B (12 captures).
  - DPR 2 at 1440×900 for before/A/B (3 captures).
  - Live U.S. House count at 1440×900 for before/A/B (3 captures).
  - Scenarios: `house-loss` final A/B + before; `pres-win` mid and final A/B + before mid; `pres-loss` final A/B; `primary-loss` final A/B + before; `uncontested` final A/B + before; `gov-win` final A/B; `senate-win` final A/B; `seat-loss` final A/B (22 captures).
- `gallery.html` — accessible comparison gallery with before/after rows at every viewport, scenario pairs, live interactive iframe (`play.html?variant=A|B|baseline` + scenario + reporting step), measurement tables and links to evidence.
- `evidence.json` — every capture's effective viewport, screenshot pixels, rectangles, scroll state, above-fold visibility, contrast, accessibility tree summary, keyboard, timing, saves, performance and fixture metadata.
- `manifest.json` — byte count and SHA-256 for each evidence file.

### Visual result at 1440×900 (house-win final)

- **Before:** 48 overlay nodes, 3.2 KB HTML; title, 100% bar, three candidate bars and a plain result block. No trend, no district/community detail, no explicit poll comparison.
- **A:** 83 nodes, 4.3 KB; broadcast masthead, reporting status, full result panel with real shares, 7.5-point margin, poll comparison ("3.4 points behind the polling"), political outcome and other results; Continue in the panel. At 1280×720 the result panel is 100% above the fold and Continue is 100% visible with no page scroll.
- **B:** 114 nodes, 4.4 KB; dossier verdict, electoral performance table, vote by community, poll comparison, consequences/career record, national and other results. B is a long document by design: at 1440×900 68.7% of the result block is above the fold; at 1280×720 50.7% and Continue requires scrolling.

### Checks (30/30 after captures clean)

- Contrast: **0 issues** across all 30 after captures; A minimum ratio **6.75:1**, B minimum **5.37:1** (normal text threshold 4.5:1). Before baseline contrast also had 0 issues. The audit prefers the gradient's lighter stop (conservative).
- Clipping / overflow: **0** clipped elements, **0** horizontal overflow, **0** runtime page errors, **0** external network requests across all captures.
- Accessibility semantics: modal dialog `role="dialog"`, `aria-modal="true"`, accessible name "Election night", heading referenced by `aria-describedby`, one progressbar with current value, named buttons, native disclosure controls where used, inert background shell/bar/skip link, one live region.
- Focus and keyboard (both A and B): initial focus on `election-step` inside the dialog; Tab cycles within the dialog with visible 2 px solid outlines and wraps at both ends; Next report via Enter advances `t 0→1` (progress 0→12%); Skip to results via Enter reaches final heading "Tester wins", focuses Continue inside the result; Enter closes, sets `G.en.seen=1`, returns to the Elections tab; focus is not trapped after close.
- Timing: with normal motion the shipped 1.5 s timer advanced `t 0→1` in both A and B; with reduced motion/manual pause and `pause=1`, `t` stayed stable at 0 for 1.85 s while manual Next report still worked (`t=1`).
- Save compatibility (`SAVE_VER 11`): after closing the night, `G.en` is identical except `seen=1`, overlay closed, tab Elections, quarter preserved. The same close/reload save was loaded in fresh default, A and B pages: all three load `ok`, remain closed (`seen=1`, no overlay), replay the night with the same handler as the Elections "Review the election night reporting" control (default/A/B variants and heading "Tester wins"), close again via Continue, and advance one real quarter to Q8 (office held 4, cash 0, seen 1, version 11, no error). Next-quarter saves are **byte-identical across default, A and B**. A save generated before the change loads in the after build and opens the same night (variant A when requested); before/after base save SHA-256 matched.
- No-data: before, after A and after B show no overlay and empty `nightH()`, with no errors.

## Performance and memory

Method: 1440×900, DPR 1, paused real fixtures; 3 independent trials per variant with execution order rotated, 4 warmups then 20 synchronous `render()` + forced-layout runs, plus 28 isolated `nightH()` markup calls; each number is the median across the 3 trials. Render mean is a 10% trimmed mean. Heap is CDP `JSHeapUsedSize` after two `HeapProfiler.collectGarbage` passes. Full evidence is in `evidence.json` → `performance`.

| Case | Before default | After default | After A | After B |
|---|---|---|---|---|
| house-win final | 9.0 ms median / 8.97 ms trimmed mean | 8.7 / 8.99 ms | 9.1 / 9.24 ms | 9.4 / 9.26 ms |
| house-win final markup / layout | 0.000 / 0.000 ms | 0.000 / 0.000 ms | 0.000 / 0.000 ms | 0.000 / 0.000 ms |
| house-win nodes / HTML bytes | 48 / 3,275 | 48 / 3,275 | 83 / 4,368 | 114 / 4,482 |
| house-win post-GC heap | 4.23 MB | 4.25 MB | 4.29 MB | 4.29 MB |
| pres-win mid count | 6.5 ms / 6.39 ms | 5.9 / 5.83 ms | 5.7 / 5.66 ms | 5.1 / 5.08 ms |
| pres-win mid markup / layout | 0.1 / 1.34 ms | 0.1 / 1.26 ms | 0.1 / 1.17 ms | 0.0 / 1.24 ms |
| pres-win mid nodes / HTML bytes | 213 / 76,975 | 213 / 76,975 | 211 / 78,630 | 112 / 3,510 |
| pres-win mid post-GC heap | 4.18 MB | 4.19 MB | 4.22 MB | 4.21 MB |

**No measured row exceeds +10%** against the base renderer in median render, trimmed mean, markup or post-GC heap (`over10Percent: []`). Maximum absolute differences in this rerun: +0.4 ms median full render (house-win final), +0.06 MB post-GC heap (about +1.4%), isolated markup below 0.1 ms. A preceding run of the same code had one systematic-free 3-trial sample over 10% on B's 9 ms full render; it did not reproduce on the two following runs (one of which is recorded here). Both presentations stay far under a 16.7 ms 60 fps frame budget. B's presidential count is fewer nodes and much less HTML than the base map because the full map is A's strength while B shows the latest six called states and ledger. **Investigation note:** an earlier single-trial measurement showed sporadic >10% mean/median swings (for example +1 ms of GC/JIT noise on a 9 ms page, and an unoptimized 30-row B count table). The count table was reduced to the latest six calls (still labeled with the full count), and the measurement was made robust with rotated 3-trial medians, trimmed means and forced GC. Final evidence has no >10% row; absolute deltas are reported above.

## Recommended direction and weaknesses

**Recommended direction.** Adopt **A (premium election-night broadcast)** as the primary election-night presentation: it gives the strongest suspense-to-outcome arc, uses the real reporting frames as a live trend and real map/calls for presidential nights, and keeps the Continue action above the fold at 1280×720 and 1440×900. Keep **B (political results dossier)** available as an optional "full results dossier" view (or as a post-result layer) for players who want career consequences, community blocs, poll comparison and historical record; B is intentionally a document and needs scrolling. Owner selection remains open; both alternatives are playable in the preview package.

**Weaknesses and limits.**
- B's final dossier is taller than one viewport at 1280×720 and 1440×900; Continue requires scrolling. If B is selected as the default, a condensed first screen or sticky Continue footer would be the next refinement.
- A's final broadcast is compacted only for short desktop windows (≤780 px tall); unusually long candidate lists, long names or extra national results could still push content below the fold. Tested fixtures include a three-way House race and presidential maps, not every possible ballot length.
- During a presidential count B lists the latest six called states with a note giving the full called count; the complete state-call list is available in A's map/call panel and in the final tables, not in B's live count.
- The primary-loss night is the simulation's combined night state (eliminated in the primary, not on the November ballot); there is no separate primary-night screen to reconstruct. Uncontested general elections do not occur for the player in the current simulation; the real unopposed-nomination-then-contested-general path is shown.
- No projections, exit polls, fabricated timings or invented geography. A's trend chart plots the actual reported frames, and the map is the game's existing real `usMap`, with only called states shaded. No county-level or interactive map zoom is added.
- Accessibility was verified with computed contrast, semantics, keyboard focus trap/wrap, reduced motion and inert background in Chromium. A manual screen-reader session and native Windows assistive-technology pass remain recommended before adoption.
- Performance is measured in headless Chromium on this machine, with three trials; it is not a long-session memory-leak profile. No hosted CI was polled and no merge or release is requested.
- The save/reload check replays the night with the same handler as the Elections official-result control after reload; after loading a closed night, the base game shows no official-result control until a campaign exists, so that base behavior was not changed or claimed as fixed.

## Security and stability gate closure (GRAPHICS RECOVERY 11)

Successor branch `freebuff/election-night-gate-closure-1215` from exact released #278 `1e80328fe04371890bf3d747d2b937ca2739dbe1` (claim `c7faefba265fb0a77c9114fb00f8d6c5afc86f05`, id `bb971d82-9e17-4483-a1f4-5ae7d40c1ea7`). Both designs and all gameplay behavior are preserved; no simulation, campaign, save-version, threshold or dependency change.

- **CodeQL `js/xss-through-dom` at `QA/screenshots/election-night-1215/gallery.html:34`.** Cause: the generated gallery's inline script read `.value` from the variant/scenario/step `<select>` controls and copied that text into the preview iframe `src`. The generator `tools/qa/election-night-review.js` now emits a static GET `<form id="liveform" action="play.html" target="liveframe">` whose options come only from escaped constants and validated local scenario slugs (`^[a-z0-9-]+$`), plus a hidden `pause=1` value. The gallery has no `<script>` element, no HTML injection sink and no script URL; the iframe starts at the constant local `play.html?variant=A&scenario=house-win`. `escHtml` now also escapes `'`. The gallery was regenerated by the real review runner. No scanner rule was disabled or suppressed.
- **Hosted exact-head CodeQL `js/reflected-xss` in the preview server.** After the gallery fix, the hosted CodeQL run on release `ff0ca5c` still flagged `tools/qa/election-night-preview.js:126` and `:136`: the `/play.html` and `/preview/*` routes passed query/path values (notably `step`) into `previewPage` and its inline boot script, so request text could be reflected into served HTML. Fixed by serving one constant `PREVIEW_BOOT` script for every request; the browser reads `location.search`/`location.pathname` at runtime and validates variant/scenario/step against embedded allowlists. The server now writes no request-derived text into the page. New test checks safe and attack query strings return byte-identical HTML with no reflected text and unknown preview paths still return 404. The only remaining exact-head CodeQL results are 4 findings in `tests/courts-judicial-classification.test.js` and `tools/qa/save/old-save.js`, both byte-identical to frozen bases `145e968aa` and `1e80328fe` (inherited, outside this lane, not suppressed).
- **QA-3feb81 `static.modules`.** Cause: `src/nightview.js` was loaded by `index.html` after `src/hq.js` but was missing from `tests/harness.js` `ORDER`. It is now registered at the same position. The harness accepts an optional skip list used only to build a no-nightview baseline for the exact default-delegation test; new tests verify the harness-loaded default output equals that baseline and that opt-in A/B render through the harness.
- **Stale revision-pinned Executive and save evidence.** Cause: the added `night.css`/`nightview.js` tags changed `index.html`'s git blob, and the harness registration changed `tests/harness.js`'s blob. Regenerated with the existing real runners and no test or threshold changes: `tools/qa/art-director/integration-optin.js` → `QA/screenshots/art-executive-optin/evidence.json`, `tools/qa/art-director/optin-resilience.js` → `resilience.json`, and `tools/qa/save/gov-integrity.js` → `QA/screenshots/save-integrity/gov.json`. Every runner reported `rejects: []` and `errors: []`.
- **Windows QA launcher failure.** Cause: the Windows smoke job runs `scripts/windows/qa-lab.ps1 -Task quick`; on the unfixed revision quick QA exited 1 solely because of the `QA-3feb81 static.modules` finding above. Reproduced locally (`exit 1`, same finding) and re-run after the harness fix (`exit 0`, zero findings).
- **Regenerated evidence.** `tools/qa/election-night-review.js` rerun on this branch produced 40 fresh captures, `evidence.json`, `manifest.json`, `gallery.html`: 0 after contrast issues (A min 6.75:1, B min 5.37:1), 0 clipped, 0 horizontal overflow, 0 errors, saves byte-identical default/A/B on the next quarter, `over10Percent: []`.
- **Updated preview package.** Rebuilt by `tools/qa/election-night-package.js` after the gallery fix; the ZIP SHA-256, size and extraction/offline-browser checks are recorded in `QA/packages/election-night-1215/package-report.json`. The initial #278 ZIP hash was `e80925c3fb15f2eed69c3acf338be790aa1a8fc26345e534bed1a3e1f252293b`; the successor package replaces it.

## Single-extraction preview ZIP

`QA/packages/election-night-1215/Republic-ElectionNight-Preview.zip` is built by `node tools/qa/election-night-package.js` (with Playwright on `NODE_PATH`). It extracts to one top-level folder `ElectionNight-1215/` and contains the gallery, 40 PNGs, `evidence.json`, `manifest.json`, `REPORT.md`, `START-HERE.txt`, `PACKAGE-MANIFEST.json`, the normal game files, and `play.html` + `preview-fixtures.js` for fully offline interactive A/B/default playback from `file://` with no server or internet. The builder verifies one-folder extraction with Windows PowerShell `Expand-Archive`, compares every extracted payload hash, and runs offline Chromium checks of gallery images, the A/B/default iframe alternatives, manual Next report and primary-loss direct playback/close. Details and ZIP SHA-256 are in `QA/packages/election-night-1215/package-report.json`.

## Verification summary

- Focused tests: `node --test tests/nightview.test.js` **11/11 pass**.
- Regression set: `node --test tests/nightview.test.js tests/election-consequence.test.js tests/election-integrity.test.js tests/election-lost-primary.test.js tests/campaign-lifecycle.test.js tests/a11y.test.js tests/m6.test.js tests/gameplay-review.test.js` **66/66 pass**, 0 fail.
- Gate closure set: `node --test tests/nightview.test.js tests/executive-optin.test.js tests/executive-optin-resilience.test.js tests/save-gov-integrity.test.js` **43/43 pass**, 0 fail.
- `NODE_PATH=<playwright> node tools/audit-m16.js`: **0 errors, 0 defects, 0 overflow**.
- Evidence: `NODE_PATH=<playwright> node tools/qa/election-night-review.js` → 40 screenshots, 0 after contrast issues, 0 clipped, 0 horizontal overflow, 0 errors, no >10% regressions (`over10Percent: []`).
- Transferable patch (full corrected implementation from `145e968aa`): `docs/dev-toolkit/election-night-1215.patch`; scoped successor patch from released #278: `docs/dev-toolkit/election-night-gate-closure-1215.patch`. Both apply cleanly to their exact base and pass `static` + 11/11 focused tests in detached worktrees.
- Security and stability closure: `docs/dev-toolkit/election-night-gate-closure-1215/report.md` with full logs in that folder; quick QA and Windows launcher smoke 0 findings, full local suite 1741 tests (1738 pass, 3 skipped, 0 fail), secret scan tracked/history 0 findings, repository audit 0 high findings.
- Not done: merge, owner design selection, hosted CI polling, manual screen-reader pass, mobile/touch work, simulation or campaign logic edits.
