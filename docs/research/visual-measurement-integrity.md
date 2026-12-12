# Visual measurement integrity

Audit of the browser runners that decide whether a control is visible, in the fold, or under the dock. First
written at `b52bbe90` (PR #192 head); this revision answers Freebuff 1's independent review of PR #199 at
`7ad6eb66` and publishes the measurements taken after the corrections (2026-12-12, Windows,
Chromium from the repo's Playwright, seed 21, OH, Dana Whitfield).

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
  the control's own ancestor (a rounded corner, or a clip-path point outside the clip) is not a cover: the
  `clip-path: inset()` box is intersected with the target's box instead, and any other `clip-path` sets
  `clip.confine`, which treats an ancestor hit as covered.
- Opacity is inherited: the product of `opacity` from the element to `body` below `0.05` is `hidden`, and the
  chain is published.
- A zero-size box is kept in the census (`scale(0)`, `clip:rect(0,0,0,0)`), classified `hidden` or
  `off-screen`, so a report can name it instead of dropping it.
- Sampling is a 7×5 grid, tightened to 5×4 under 2500 px² so a small control is still sampled across its box.
- SVG glyphs that match the selector only through `[tabindex]` are `kind: "svg"`. Runners publish them as their
  own class; they are not counted as interactive controls and not counted as defects, but they are never hidden.
- Pure Node: `fold(m)`, `inFold(item, m)`, `classify(item, m)`, `classifyAll(m)`, `byStatus(m)`, `problems(m)`.
  Statuses: `hidden`, `off-screen`, `obscured`, `clipped`, `partially-visible`, `fully-visible`.
- `trapped(page, m, {only})`: snapshots the target, every scrollable ancestor (including the inner pane and the
  document), scrolls the target to the centre of its scroller, and restores all of them in `finally`, rewriting
  both `scrollTop` and `scrollLeft`. Only `overflow: auto|scroll` ancestors count as user-reachable; a `hidden`
  container that moves under `scrollIntoView` cannot rescue a control.

## Negative controls

`tools/qa/visual/fixtures/visibility-gaps.html` is Freebuff 1's independent fixture, adopted verbatim (painted
`pointer-events:none` cover, `opacity:0` ancestor, `scale(0)`, `clip-path: inset(0 0 50% 0)`, fixed side sheet,
inner pane), with `tests/visual-visibility-gaps.test.js` as delivered. On `7ad6eb66` it reported 1 pass and 5
fails, exactly as the review did. After the corrections:

```
✔ control cases: the fixture itself is sound (these must pass on any branch)
✔ a painted cover with pointer-events:none is opaque to a person, not to elementFromPoint
✔ an ancestor with opacity 0 hides its subtree
✔ a control collapsed by scale(0) must not disappear from the census
✔ clip-path cuts painting and hit testing; an ancestor hit is not the control
✔ trapped() restores every scroller it moves, not only the column
```

`tests/visual-visibility.test.js` (5 tests: three pure-Node rules, the synthetic fixture, the real Office screen)
still passes 5/5. Both files fail, rather than skip, when `REQUIRE_PLAYWRIGHT=1` is set and Playwright is absent.

One false positive was found and removed while regenerating the evidence: the rail's footer buttons
("How to Play", "Save & Load", "Settings", "Main Menu") were reported as `obscured` because 3 of 35 sample points
fell on the rounded corners and hit the buttons' own parent. A hit on an ancestor of the control is not a cover;
after that correction the four buttons are `fully-visible` and the Courts screen has 0 cut controls.

## Review findings F-1 … F-9

| # | Finding | Correction | Evidence |
|---|---|---|---|
| F-1 | The hosted test pass ran only the three pure-Node tests; shard 4/4 logged `# skipped 2` and passed. | `.github/workflows/career-interface.yml` now runs both visibility suites with `REQUIRE_PLAYWRIGHT=1` in the job that installs Playwright, and its `paths` include both files. The guard test asserts Playwright is present whenever the suite is not skipped. | Local: 11 tests, 0 fail, 2 skipped with reason `present` (the guards). Hosted count is reported on the PR after CI runs; the job fails if the browser is missing. |
| F-2 | `screen-shots.js` never called `trapped` on its cut set; "0 trapped" was an absence of measurement, and 18 Legislature cuts were SVG seat glyphs, not buttons. | One measurement per capture; `trapped` runs on the cut set; the evidence publishes `measured`, `controls`, `glyphs`, `byStatus`, `cut`, `glyphsCut` and `trapped` with `kind`. | Legislature 171 measured = **72 HTML + 99 SVG**; HTML cut **0** at 1440/1920/2560; glyphs clipped 4 / 14 / 14, published as `glyphsCut`; HTML trapped 0. |
| F-3 | Five false negatives: `pointer-events:none` cover, `opacity:0` ancestor, `scale(0)`, `clip-path`, pane restore. | Painted-cover detection with forced pointer-events; inherited opacity; zero-size items kept; `inset()` intersection and `confine`; see above. | The five negative controls pass; the real Office screen still reports "Draft a bill" 0.429. |
| F-4 | `trapped()` restored only the column. | Full ancestor scroll chain snapshot and restore in `finally`, both axes. | Fixture test 6: pane returns to 0, no residue. |
| F-5 | `decision-fold.js` read the document scroller, which never moves, so `scroll room 0` and the end-of-page check were no-ops. | `MEASURE`, the pre-measure reset, the focused read and the end-of-page scroll all use `.shell > .main`; the record includes `scroller` and `scrollTop`. | Scroll room is **869 / 674 / 334 / 391 / 0** at 1280 / 1440 / 1920 / 2560 / 3840; "at end of scroll: 0 of 4 still under the bar". |
| F-6 | Counts conflated off-screen controls with cut ones, and "171 controls" read as 171 buttons. | `byStatus` publishes every status; HTML controls and SVG glyphs are separate fields; the defect gate uses HTML only. | Office 1440: 43 measured, 7 full, 2 partial, 34 off-screen, 0 cut. |
| F-7 | Two measurements per capture, and `.main` scroll was inherited from the previous capture (7 cut at `scrollTop` 0, 0 at 300, 14 at 900). | One `measure()` per capture, and `.shell > .main` `scrollTop` is reset before measuring and recorded in the capture. | Every capture in the regenerated evidence records `scrollTop: 0`; the count no longer depends on the previous screen. |
| F-8 | "628–664 … 16 px (24 %)" cannot follow: 16 of 36 px is 44 %. | The sentence is withdrawn. Numbers now come with the box and the divisor; the gap is not counted as button. | Reviewer's corrected governor measurement: first option 662 vs dock 649, **13 px of a 36 px box = 36 %** (row including the gap 67 px = 22 %). Our legislator comeback at 1280: options 601–650 (49 px box) and 657–732 (76 px box), dock 649 → **2 px of 49 = 4 %** and 83 px under for the lower pair. |
| F-9 | Cited capture reports are untracked local artifacts, and an old `focus.obscured: 0` claim was presented as confirmed. | This document names no uncommitted artifact as evidence; every number above was produced by the commands below at the stated head. `docs/VISUAL-CHANGELOG.md:131` now marks that claim **unverified**. | `git ls-files QA/screenshots/screens` → 0 files (and `qa/screenshots/office` is not in the repository). The path the review cites, `QA/screenshots/art-executive-polish/`, is not in this repository either; `git ls-files | grep art-executive` lists only `art-executive-optin`, whose evidence carries no fold fields. |

## Measurements after the fix

The committed record is `QA/screenshots/visibility-review-2026-12-12.json` (fields below; the helper and runners did not change after the run that produced it); the
full capture reports and PNGs are local, untracked artifacts.

`office-shots --tag=vis-review --only=legislator --desktop-only`, 6 captures, 0 defects, 0 page errors,
`underBar` 0 (HTML controls), all at `scrollTop` 0:

| View | Controls | Fully visible | Partly visible (share) | Trapped |
|---|---|---|---|---|
| 1440×900 | 43 | 7 | 2 — "Draft a bill" 0.429, "Noted" 0.429 | 0 |
| 1920×1080 | 43 | 14 | 0 | 0 |
| 2560×1440 | 43 | 11 | 3 — "Pledge to act on housing", "Have your office take their case", "Don't reply", all 0.85 | 0 |
| 320×844 | 43 | 1 | 0 | 0 |
| 1440×900 text 140 % | 43 | 5 | 1 — "Everyone" 0.306 | 0 |
| 1440×900 text 200 % | 43 | 1 | 0 | 0 |

`screen-shots --tag=vis-review --only=Office,Legislature,Courts,Justice`, 12 captures, 0 defects, 0 page
errors, every capture at `scrollTop` 0:

| Screen | Controls (HTML) | Glyphs (SVG) | 1440 full / cut / off | 1920 full / cut / off | 2560 full / cut / off |
|---|---|---|---|---|---|
| Office | 52 | 0 | 32 / 0 / 20 | 35 / 0 / 17 | 34 / 1 / 17 ("Read briefing" 0.234) |
| Legislature | 72 | 99 | 73 / 0 / 94 | 91 / 0 / 66 | 91 / 0 / 66 |
| Courts | 40 | 0 | 32 / 0 / 8 | 33 / 0 / 7 | 33 / 0 / 7 |
| Justice | 39 | 0 | 27 / 0 / 12 | 27 / 0 / 12 | 27 / 0 / 12 |

The only cut HTML control at rest is the Office briefing at 2560, and the column can scroll it clear (`trapped`
0). The Legislature's clipped elements are **14 of 99 seat glyphs** at 1920 and 2560 (4 at 1440), clipped by
`svg{overflow:hidden}`. They are focusable (`[tabindex]` is how the selector reaches them) and partly outside
the SVG viewport, which no scroll can fix: a genuine app issue worth its own ticket. They are reported, not
concealed, and not counted as cut buttons.

`decision-fold.js` (legislator comeback decision):

| Viewport | Bar top | Scroll room | Options |
|---|---|---|---|
| 1280×720 | 649 | 869 | two options 601–650 (2 px of a 49 px box under), two 657–732 (83 px of a 75 px box under); focused option 329–404 |
| 1440×900 | 829 | 674 | all four full: 681–730, 737–793 |
| 1920×1080 | 1009 | 334 | all four full: 685–760 |
| 2560×1440 | 1346 | 391 | all four full: 939–1046 |
| 3840×2160 | 2061 | 0 | all four full: 986–1098 |

At the end of the scroll 0 of 4 remains under the bar at every width. PR #196's "2 option rows in fold at 1440"
was wrong (1); that correction stands.

## Performance before and after

Same machine, same seed, `NODE_PATH` Playwright, 5 runs of the helper and 2 runs of the Legislature capture.
Before is `7ad6eb66` (old helper and runner); after is the helper and runners in this commit.

| Measurement | Before | After | Change |
|---|---|---|---|
| `VIS.measure`, Office 1440 (48 items) | median 14 ms | median 15 ms | +1 ms |
| `VIS.measure`, Legislature 1440 (145 items) | median 78 ms (min 74, max 91) | median 63 ms (min 61, max 71) | −19 % |
| `screen-shots --only=Legislature` end to end (3 captures) | 4665 ms, 4678 ms | 1875 ms, 1896 ms | −59 % |

The helper spends slightly more per control (painted-cover hit testing and the opacity chain) but the runner
calls it once instead of twice per capture, and `elementFromPoint` replaces `elementsFromPoint`, which is
cheaper than the extra pass it removes. These are wall-clock numbers on one Windows machine, not a benchmark
suite: treat them as the direction and the rough size, not as constants.

## Limits

- Chromium only, the fixture and the four screens; three viewports per screen, and text zoom only on the Office
  legislator role, not every tab or role.
- The helper judges the control's own box, not its label's legibility; contrast remains `gui.js`'s job.
- `trapped` treats the dock as an obstruction even where the design intends content to pass under it. The count
  is therefore "controls that cannot be brought clear", not "controls that must never be cut".
- `trapped` cannot bring an SVG glyph outside its `svg` viewport clear, and does not claim to: those glyphs are
  counted as clipped, never as trapped.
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
NODE_PATH=... node tools/qa/decision-fold.js
```
