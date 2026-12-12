# Visual measurement integrity

Audit of the browser runners that decide whether a control is visible, in the fold, or under the dock. First
written at `b52bbe90` (PR #192 head). This revision answers Freebuff 1's independent review of PR #199 at
`7ad6eb66` and its re-review at `646fed81`, and publishes the measurements taken after the R-1 … R-6 corrections
(2026-12-12, Windows, Chromium from the repo's Playwright, seed 21, OH, Dana Whitfield).

The question is not whether a control exists in the DOM. It is whether a person can see and press it: inside the
app's own scroll column, below the sticky dossier ribbon, above the dock, inside every clipping ancestor, under
no other painted element, and not erased by an ancestor's opacity or transform. Each runner used to answer that
question for itself, and they did not agree.

## The readable region

At 1440×900 the shell is `0–829` (`#bar` owns `829–900`). `.shell > .main` is the scroller (`clientHeight` 829,
`scrollHeight` 2082), `main.view` starts at 94, and `.top.dossier-ribbon` is sticky over `0–94`. So:

```
readable = (scroller rect ∩ window) shortened by spanning sticky/fixed chrome
           at its top (ribbon bottom 94) and bottom (dock top 829)
           ∩ every clipping ancestor (overflow, clip-path)
           − painted occlusion (hit testing with pointer-events forced on)
```

A control inside the ribbon is measured against the window, not the content region. A control that sticks out of
the scroller is not trapped if a user scroll can bring it clear.

## Shared helper

`tools/qa/visual/visibility.js`:

- `measure(opts)` runs in the page. Options: `scroller` (default `.shell > .main`), `dock` (default `#bar`),
  `selectors`, `barMinWidth`, `scope`, `cols`, `rows`, `clearShare`. It returns plain geometry: viewport,
  scroller and document widths, `content` (the readable region), detected `bars`, and one `items` record per
  control with `rect`, `visible` (the clip box), `share`, `clip {by, scroll, confine}`, `inBar`,
  `opacityChain`, `hits {n, self, other, by, selfShare}`, `label {n, covered, by}` and `kind: "html" | "svg"`.
- Paint is measured, not only the pointer. During measurement a temporary style sets
  `*{pointer-events:auto !important}`, so a painted cover that declares `pointer-events:none` becomes the top
  entry of `document.elementFromPoint`; the first painted element above the target counts as a cover. A hit on
  the control's own ancestor (a rounded corner) is not a cover, unless a non-rectangular `clip-path` is in play:
  `clip-path: inset()` is intersected with the target's box, any other `clip-path` sets `clip.confine`, and with
  `confine` an ancestor hit is treated as covered. A clip narrows the box only when the intersection removes
  area from the control itself, so an SVG root's `overflow:hidden` that contains its whole glyph is not a clip.
- Opacity is inherited: the product of `opacity` from the element to `body` below `0.05` is `hidden`, and the
  chain is published.
- A zero-size box is kept in the census (`scale(0)`, `clip:rect(0,0,0,0)`), classified `hidden` or
  `off-screen`, so a report can name it instead of dropping it.
- Sampling is a 7×5 grid, tightened to 5×4 under 2500 px² so a small control is still sampled across its box.
- SVG glyphs that match the selector only through `[tabindex]` are `kind: "svg"`. Runners publish them as their
  own class; they are not counted as interactive controls and not counted as defects, but they are never hidden.
- `hiddenPx(rect, barTop, ribBottom)`: pixels hidden by the dock and the ribbon, never more than the control's
  own height.
- Pure Node: `fold(m)`, `inFold(item, m)`, `classify(item, m)`, `classifyAll(m)`, `byStatus(m)`, `problems(m)`.
  Statuses: `hidden`, `off-screen`, `obscured`, `clipped`, `partially-visible`, `fully-visible`.
- `trapped(page, m, {only})`: snapshots the target, every scrollable ancestor (including the inner pane and the
  document), scrolls the target to the centre of its scroller, and restores all of them in `finally`, rewriting
  both `scrollTop` and `scrollLeft`. Only `overflow: auto|scroll` ancestors count as user-reachable; a `hidden`
  container that moves under `scrollIntoView` cannot rescue a control.

## Negative controls

`tools/qa/visual/fixtures/visibility-gaps.html` is Freebuff 1's independent fixture (painted `pointer-events:none`
cover, `opacity:0` ancestor, `scale(0)`, `clip-path: inset(0 0 50% 0)`, fixed side sheet, inner pane), extended at
the re-review with the three cases R-1 and R-2 need (an overflow ancestor that contains the control, a glyph
contained by its `svg` viewport, and a circular `clip-path`). On `7ad6eb66` the original six reported 1 pass and
5 fails, exactly as the review did. After the corrections:

```
✔ control cases: the fixture itself is sound (these must pass on any branch)
✔ a painted cover with pointer-events:none is opaque to a person, not to elementFromPoint
✔ an ancestor with opacity 0 hides its subtree
✔ a control collapsed by scale(0) must not disappear from the census
✔ clip-path cuts painting and hit testing; an ancestor hit is not the control
✔ R-1: an overflow ancestor that contains the control is not a clip
✔ R-2: a non-rectangular clip-path makes an ancestor hit a cover
✔ trapped() restores every scroller it moves, not only the column
```

`tests/visual-visibility.test.js` (8 tests: three pure-Node rules, `hiddenPx`, the committed-record check, the
synthetic fixture and the real Office screen) passes 8/8. Across both files: 17 tests, 15 pass, 0 fail, 2 skipped
(the guards, skipped because Playwright is present). Both files fail, rather than skip, when
`REQUIRE_PLAYWRIGHT=1` is set and Playwright is absent.

One false positive was found and removed while regenerating the evidence: the rail's footer buttons
("How to Play", "Save & Load", "Settings", "Main Menu") were reported as `obscured` because 3 of 35 sample points
fell on the rounded corners and hit the buttons' own parent. A hit on an ancestor of the control is not a cover;
after that correction the four buttons are `fully-visible` and the Courts screen has 0 cut controls.

## Review findings F-1 … F-9

| # | Finding | Correction | Evidence |
|---|---|---|---|
| F-1 | The hosted test pass ran only the three pure-Node tests; shard 4/4 logged `# skipped 2` and passed. | `.github/workflows/career-interface.yml` now runs both visibility suites with `REQUIRE_PLAYWRIGHT=1` in the job that installs Playwright, and its `paths` include both files. The guard test asserts Playwright is present whenever the suite is not skipped. | Local: 17 tests, 15 pass, 0 fail, 2 skipped with reason `present` (the guards). Hosted count is reported on the PR after CI runs; the job fails if the browser is missing. |
| F-2 | `screen-shots.js` never called `trapped` on its cut set; "0 trapped" was an absence of measurement, and 18 Legislature cuts were SVG seat glyphs, not buttons. | One measurement per capture; `trapped` runs on the cut set; the evidence publishes `measured`, `controls`, `glyphs`, `byStatus`, `cut`, `glyphsCut` and `trapped` with `kind`. | Legislature 171 measured = **72 HTML + 99 SVG**; HTML cut **0** at 1440/1920/2560; 4 / 14 / 14 glyphs `partially-visible` at the fold edge, `glyphsCut` 0; HTML trapped 0. |
| F-3 | Five false negatives: `pointer-events:none` cover, `opacity:0` ancestor, `scale(0)`, `clip-path`, pane restore. | Painted-cover detection with forced pointer-events; inherited opacity; zero-size items kept; `inset()` intersection and `confine`; see above. | The five negative controls pass; the real Office screen still reports "Draft a bill" 0.429. |
| F-4 | `trapped()` restored only the column. | Full ancestor scroll chain snapshot and restore in `finally`, both axes. | Fixture test 6: pane returns to 0, no residue. |
| F-5 | `decision-fold.js` read the document scroller, which never moves, so `scroll room 0` and the end-of-page check were no-ops. | `MEASURE`, the pre-measure reset, the focused read and the end-of-page scroll all use `.shell > .main`; the record includes `scroller` and `scrollTop`. | Scroll room is **869 / 674 / 334 / 391 / 0** at 1280 / 1440 / 1920 / 2560 / 3840; "at end of scroll: 0 of 4 still under the bar". |
| F-6 | Counts conflated off-screen controls with cut ones, and "171 controls" read as 171 buttons. | `byStatus` publishes every status; HTML controls and SVG glyphs are separate fields; the defect gate uses HTML only. | Office 1440: 43 measured, 7 full, 2 partial, 34 off-screen, 0 cut. |
| F-7 | Two measurements per capture, and `.main` scroll was inherited from the previous capture (7 cut at `scrollTop` 0, 0 at 300, 14 at 900). | One `measure()` per capture, and `.shell > .main` `scrollTop` is reset before measuring and recorded in the capture. | Every capture in the regenerated evidence records `scrollTop: 0`; the count no longer depends on the previous screen. |
| F-8 | "628–664 … 16 px (24 %)" cannot follow: 16 of 36 px is 44 %. | The sentence is withdrawn. Numbers now come with the box and the divisor; the gap is not counted as button. | Reviewer's corrected governor measurement: first option 662 vs dock 649, **13 px of a 36 px box = 36 %** (row including the gap 67 px = 22 %). Our legislator comeback at 1280: options 602–651 (49 px box) and 658–733 (75 px box), dock 649 → **3 px of 49 = 6 %** and 75 px of 75 wholly under for the lower pair (the re-review measured 601–650, 2 px: a one-pixel offset). |
| F-9 | Cited capture reports are untracked local artifacts, and an old `focus.obscured: 0` claim was presented as confirmed. | This document names no uncommitted artifact as evidence; every number above was produced by the commands below at the stated head. `docs/VISUAL-CHANGELOG.md:131` now marks that claim **unverified**. | `git ls-files QA/screenshots/screens` → 0 files (and `qa/screenshots/office` is not in the repository). The path the review cites, `QA/screenshots/art-executive-polish/`, is **not on this branch**: it is committed at `d5d9b6aa` on `freebuff/executive-combined-polish` with `evidence.json`, `evidence-before.json`, `polish.json`, `report.md` and 48 PNGs. |

## Re-review findings R-1 … R-6

| # | Finding | Correction | Evidence |
|---|---|---|---|
| R-1 | Seat glyphs were called `clipped` by `svg{overflow:hidden}` and published as an app defect that no scroll fixes. | `measure()` narrows a clip only when the intersection removes area from the control's own box; `classify()` can no longer return `clipped` for a clip that changed nothing. | Legislature: `glyphsCut` **0**; 4 / 14 / 14 glyphs `partially-visible` at 1440 / 1920 / 2560; no glyph lies outside its SVG viewport; `scrollIntoView({block:"center"})` clears 4/4, 14/14, 14/14. Regression: fixture `#cozy` and `#glyph`. |
| R-2 | `clip.confine` was set but did not treat an ancestor hit as a cover. | `coverAt(el, confine)` returns the ancestor when the target sits inside a non-rectangular `clip-path`. | Fixture `#circ` (circle over a 240×140 box, 200×30 button at the corner): `confine: true`, status `obscured`. |
| R-3 | `decision-fold` printed `hidden 84 px` for a 75 px box. | `hiddenPx()` bounds the loss by the control's height; `decision-fold` uses the same formula. | 1280: 658–733 loses **75 px of 75**, not 84. Regression: `hiddenPx` unit test and the committed-record check. |
| R-4 | The note said `QA/screenshots/art-executive-polish/` is not in the repository. | It is committed at `d5d9b6aa` on `freebuff/executive-combined-polish`; the note now says so. | `git ls-tree --name-only d5d9b6aa QA/screenshots/art-executive-polish/` |
| R-5 | The note claimed the helper got faster (78 → 63 ms). | Withdrawn. The helper is not faster; the runner is, by measuring once per capture. | End to end: 4659 / 4663 → 1874 / 1820 ms (−60 %); the helper probe spread is wider than the difference. |
| R-6 | Two numbers both labelled "the Office screen" came from different fixtures. | Both tables name the fixture and the selector. | `office-shots`: `main.view`, q=5, 43 controls. `screen-shots`: whole document, q=9, 52 controls. |

## Measurements after the fix

The committed record is `QA/screenshots/visibility-review-2026-12-12.json` (fields below; the helper and runners did not change after the run that produced it); the
full capture reports and PNGs are local, untracked artifacts.

`office-shots --tag=vis-review --only=legislator --desktop-only` (selector scoped to `main.view`, legislator at
q=5), 6 captures, 0 defects, 0 page errors, `underBar` 0 (HTML controls), all at `scrollTop` 0:

| View | Controls | Fully visible | Partly visible (share) | Trapped |
|---|---|---|---|---|
| 1440×900 | 43 | 7 | 2 — "Draft a bill" 0.429, "Noted" 0.429 | 0 |
| 1920×1080 | 43 | 14 | 0 | 0 |
| 2560×1440 | 43 | 11 | 3 — "Pledge to act on housing", "Have your office take their case", "Don't reply", all 0.85 | 0 |
| 320×844 | 43 | 1 | 0 | 0 |
| 1440×900 text 140 % | 43 | 5 | 1 — "Everyone" 0.306 | 0 |
| 1440×900 text 200 % | 43 | 1 | 0 | 0 |

`screen-shots --tag=vis-review --only=Office,Legislature,Courts,Justice` (whole-document control selector,
legislator at q=9 and president at q=13), 12 captures, 0 defects, 0 page errors, every capture at `scrollTop` 0:

| Screen | Controls (HTML) | Glyphs (SVG) | 1440 full / cut / off | 1920 full / cut / off | 2560 full / cut / off |
|---|---|---|---|---|---|
| Office | 52 | 0 | 32 / 0 / 20 | 35 / 0 / 17 | 34 / 1 / 17 ("Read briefing" 0.234) |
| Legislature | 72 | 99 | 73 / 0 / 94 | 91 / 0 / 66 | 91 / 0 / 66 |
| Courts | 40 | 0 | 32 / 0 / 8 | 33 / 0 / 7 | 33 / 0 / 7 |
| Justice | 39 | 0 | 27 / 0 / 12 | 27 / 0 / 12 | 27 / 0 / 12 |

The only cut HTML control at rest is the Office briefing at 2560, and the column can scroll it clear (`trapped`
0). The Legislature's seat glyphs are **4 of 99 at 1440 and 14 of 99 at 1920 and 2560** `partially-visible`: the
fold edge cuts them, not an ancestor. No glyph lies outside its SVG viewport, and `scrollIntoView({block:"center"})`
brings every one clear (4/4, 14/14, 14/14). `glyphsCut` is 0 and no app defect is claimed. The earlier claim that
`svg{overflow:hidden}` clipped them came from counting an overflow ancestor that did not change the box (R-1).

`decision-fold.js` (legislator comeback decision):

| Viewport | Bar top | Scroll room | Options |
|---|---|---|---|
| 1280×720 | 649 | 869 | two options 602–651 (3 px of a 49 px box = 6 % under; the re-review measured 601–650, 2 px), two 658–733 (75 px of a 75 px box wholly under); focused option 329–404 |
| 1440×900 | 829 | 674 | all four full: 681–730, 737–793 |
| 1920×1080 | 1009 | 334 | all four full: 685–760 |
| 2560×1440 | 1346 | 391 | all four full: 939–1046 |
| 3840×2160 | 2061 | 0 | all four full: 986–1098 |

At the end of the scroll 0 of 4 remains under the bar at every width. At 1280 two options straddle the dock by
3 px, so the runner exits 1 there by its own rule; that is the partial it reports, not a hidden number. PR #196's
"2 option rows in fold at 1440" was wrong (1); that correction stands.

## Performance before and after

Same machine, same seed, `NODE_PATH` Playwright, 5 runs of the helper and 2 runs of the Legislature capture.
Before is `7ad6eb66` (old helper and runner); after is the helper and runners in this commit.

| Measurement | Before `7ad6eb66` | After | Change |
|---|---|---|---|
| `VIS.measure`, Office 1440, 52 items | median 15–24 ms | median 17–25 ms | not resolvable |
| `VIS.measure`, Legislature 1440, 171 items | median 72–97 ms | median 60–67 ms | not resolvable |
| `screen-shots --only=Legislature` end to end | 4659 / 4663 ms | 1874 / 1820 ms | −60 % |

The helper is not faster: the spread of five runs is wider than the difference, and the re-review's tighter
in-page probe measured 15 → 16 ms (Office) and 62 → 65 ms (Legislature). The gain is in the runner: one
`measure()` per capture instead of two, so `screen-shots --only=Legislature` fell from 4659 / 4663 ms to
1874 / 1820 ms (−60 %). Wall-clock on one Windows machine, not a benchmark suite.

## Limits

- Chromium only, the fixture and the four screens; three viewports per screen, and text zoom only on the Office
  legislator role, not every tab or role.
- The helper judges the control's own box, not its label's legibility; contrast remains `gui.js`'s job.
- `trapped` treats the dock as an obstruction even where the design intends content to pass under it. The count
  is therefore "controls that cannot be brought clear", not "controls that must never be cut".
- A glyph cut by the fold edge is `partially-visible`, and `trapped` confirms a scroll clears it. A glyph painted
  outside its `svg` viewport would still be `clipped`; the Legislature has none.
- A painted cover is an element with a background, border or background image. An overlay that paints only text
  over a control is not detected as a cover.
- The reviewer's own numbers (662 vs 649, 36 %) are quoted from the review; they were not re-measured here.

## Historical claims, re-read under the corrected model

- Capture reports under `QA/screenshots/screens/` and `qa/screenshots/office/` are **local, untracked**. Their
  old `obscured: []` meant "nothing was cut at the window top", not "nothing is cut by the dock or ribbon". No
  acceptance may cite them as repository evidence.
- `underBar` in the office report was 1 only when the *focused* control was cut; 0 never meant "no partial
  control". The partial lists above are new measurements.
- `overflowX: false` in both reports came from the document width and could not see column overflow. No screen
  measured here overflows, so no past pass is contradicted — the check was blind, not wrong in its verdict.
- `docs/MASTER-AUDIT-IMPLEMENTATION.md:154` ("All six measured citizen and organizer first actions at default
  desktop size fit above the bottom bar") is narrower than it reads — six actions of two roles, and only the
  focused control was checked for obstruction. The geometry agrees (Office 1440 first action bottom 810 < dock
  829); the claim should name the roles, the size and the selector.
- `docs/VISUAL-CHANGELOG.md:102` and `:212` ("0 medium", "0 trapped") come from `visual/collect.js` and
  `reach()`; those were not re-run for this audit, so treat them as reviewed, not re-measured.
- `docs/VISUAL-CHANGELOG.md:131` (`focus.obscured` is 0) is **unverified**: `reach()` was not re-run.

## Reproduce

```
NODE_PATH=C:/Users/dquan/Projects/Republic/node_modules node --test tests/visual-visibility.test.js tests/visual-visibility-gaps.test.js
NODE_PATH=... node tools/qa/office-shots.js --tag=vis-review --only=legislator --desktop-only
NODE_PATH=... node tools/qa/screen-shots.js --tag=vis-review --only=Office,Legislature,Courts,Justice
NODE_PATH=... node tools/qa/decision-fold.js --json=QA/screenshots/decisions-vis-review.json
```
