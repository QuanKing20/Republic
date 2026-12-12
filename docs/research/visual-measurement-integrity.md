# Visual measurement integrity

Audit of the browser runners that decide whether a control is visible, in the fold, or under the dock. Revision
`b52bbe90` (PR #192 head), isolated branch, 2026-12-12. Inputs: ledgers #63 and #65, Claude 1's review of PR #196,
and the runner sources.

The question is not whether a control exists in the DOM. It is whether a person can see and press it: inside the
app's own scroll column, below the sticky dossier ribbon, above the dock, inside every clipping ancestor, and under
no other painted element. Each runner used to answer that question for itself, and they did not agree.

## The readable region

At 1440×900 the shell is `0–829` (`#bar` owns `829–900`). `.shell > .main` is the scroller (`clientHeight` 829,
`scrollHeight` 2082), `main.view` starts at 94, and `.top.dossier-ribbon` is sticky over `0–94`. So:

```
readable = (scroller rect ∩ window) shortened by spanning sticky/fixed chrome
           at its top (ribbon bottom 94) and bottom (dock top 829)
           ∩ every clipping ancestor
           − hit-test occlusion
```

A control inside the ribbon is measured against the window, not the content region. A control that sticks out of
the scroller is not trapped if a user scroll can bring it clear.

## Shared helper

`tools/qa/visual/visibility.js`:

- `measure(opts)` runs in the page. Options: `scroller` (default `.shell > .main`), `dock` (default `#bar`),
  `selectors`, `barMinWidth`, `scope`, `cols`, `rows`. It returns plain geometry: viewport, scroller and document
  widths, `content` (the readable region), detected `bars`, and one `items` record per control with `rect`,
  `visible`, `share`, `clip {by, scroll}`, `inBar`, `hits {selfShare, by}` and `label {n, covered, by}`.
- Pure Node: `fold(m)`, `inFold(item, m)`, `classify(item, m)`, `classifyAll(m)`, `problems(m)`. Statuses:
  `hidden`, `off-screen`, `obscured`, `clipped`, `partially-visible`, `fully-visible`.
- `trapped(page, m, {only})`: scrolls each candidate to the centre of the scroller, restores every scroller it
  moved, and returns the ones that stay cut or covered. Only `overflow: auto|scroll` ancestors count as
  user-reachable; a `hidden` container that moves under `scrollIntoView` cannot rescue a control.

`tests/visual-visibility.test.js` pins the rules without a browser (dock edge → partially visible, covering element
→ obscured, ancestor clip → clipped, hidden, off-screen but scrollable), then on `tools/qa/visual/fixtures/visibility.html`
(sticky 60 px ribbon, fixed 50 px dock, covered, clipped, inner pane, display:none, half-under-dock,
under-dock, half-under-ribbon), then on the real Office screen: a control scrolled 15 px under the ribbon is not
`fully-visible` and the fold is ribbon-to-dock. Five tests, all pass. The page tests skip when Playwright is absent.

## Confirmed defects, fixed on this branch

| # | Tool | Defect | Effect |
|---|---|---|---|
| F-A | `tools/qa/screen-shots.js` `barObstructions()` | `clear()` compared `r.top < 0` with the window, not the 94 px ribbon, and never intersected clipping ancestors; the report's `obscured` list only saw window-edge cuts. | A control under the ribbon passed; a partly dock-covered control was reported only if it was also at the window edge. |
| F-B | `tools/qa/office-shots.js` | `underBar` counted `document.activeElement` only. | 0 did not mean "nothing is cut by the dock"; the focused control was the only one measured. |
| F-C | `tools/qa/decision-fold.js` `MEASURE` | `full: r.top >= -1` (window) and `hidden` only measured the bottom edge; `at()` clamped to `0`. | A control scrolled under the ribbon counted as fully in the fold. Latent at the widths the probe reaches (`scroll room 0`), wrong by construction. |
| F-D | both `screen-shots.js` and `office-shots.js` | `overflowX` read `document.documentElement.scrollWidth` while the app scrolls inside `.shell > .main`. | Horizontal overflow inside the column was invisible. Latent today: at the screens measured the column's `scrollWidth == clientWidth` (Office 1440: 1232 = 1232; 2560: 1680 = 1680). |

Fixes: both runners now classify with the helper and report `visibility {controls, fullyVisible, cut}` plus the
names of trapped controls; `overflowX` is read from the column (`appScrollWidth` is also recorded); `decision-fold`
uses the ribbon bottom for `full` and both edges for `hidden`.

Not changed, and why:

- `tools/qa/visual/collect.js` / `visual-audit.js` (`reach()`): hit-tests 35 points per control, tries eight scroll
  positions (including centre/start/end), checks the control is inside the window, restores scroll, and refuses
  `overflow:hidden` containers. It finds a dock or ribbon overlap through the covered points, so the
  `occlusion.*`/`trapped` claims it produced are measurement-correct. The collector's horizontal overflow already
  reads the column.
- `tools/qa/gui/gui.js`: five-point covered test, ancestor clip boxes, scroll-to-centre retest, column overflow.
  No coordinate error found.
- `tools/qa/gui/gameplay-art-preview.js`: its image `vis` ignores ancestor clipping, but its claim is "every
  visible image loads", not "every image is unobstructed". Limitation, not a false acceptance claim.
- `freebuff/art-critic-pilot` `legislature-polish-review.js`: checked in this audit; it derives positions from the
  scroller's own top (`scTop`, 0 at rest) instead of mixing `main.view` top with scroller height, so it does not
  have the Executive F-2 offset error. Its fold numbers are scroller-relative and do not subtract the ribbon;
  read them as "inside the scroller", not "below the ribbon".
- Executive-specific files (`executive-parity.js`), PR #197 and #198 were not touched.

## Measurements after the fix

`office-shots --only=legislator --desktop-only`, seed 21, 6 captures, 0 trapped, 0 page errors, 0 overflow. The
distribution now includes the controls the old signal could not see:

| View | Controls | Fully visible | Partly visible (share) | Trapped |
|---|---|---|---|---|
| 1440×900 | 43 | 7 | 2 — "Draft a bill" 0.429, "Noted" 0.429 | 0 |
| 2560×1440 | 43 | 11 | 3 — "Pledge to act on housing", "Have your office take their case", "Don't reply", all 0.85 | 0 |
| 1440×900 text 140 % | 43 | 5 | 1 — "Everyone" 0.306 | 0 |

`screen-shots --only=Office,Legislature,Courts,Justice`, 12 captures, 0 trapped, 0 page errors, 0 overflow:

| Screen | 1440 | 1920 | 2560 |
|---|---|---|---|
| Office | 52 controls, 32 full, 0 cut | 52, 35, 0 | 52, 34, 1 ("Read briefing" 0.234) |
| Legislature | 171, 73, 4 clipped (0.23–0.79) | 171, 87, 10 cut (7 clipped 0.56–0.92, 3 obscured share 1) | 171, 87, 10 cut |
| Courts | 40, 32, 0 | 40, 33, 0 | 40, 33, 0 |
| Justice | 39, 27, 0 | 39, 27, 0 | 39, 27, 0 |

Every cut control is scroll-reachable (`trapped` 0). The Legislature rows are members of a long list; the Office
2560 briefing sits under the dock until the column is scrolled. None is a trap; all are partial at rest.

`decision-fold` (legislator comeback decision, `scroll room 0` at every width):

| Viewport | Bar top | Options |
|---|---|---|
| 1280×720 | 649 | two options 601–650 (2 px under the dock), two 657–732 (84 px under); focused option 329–404 |
| 1440×900 | 829 | all four full: 681–730, 737–793 |
| 1920×1080 | 1009 | all four full: 685–760 |
| 2560×1440 | 1346 | all four full: 939–1046 |
| 3840×2160 | 2061 | all four full: 986–1098 |

Before/after verdicts are identical here: the probe has no scroll room, so no control was ever tested under the
ribbon. The F-C fix is proven by construction and by the helper test, not by this probe changing a number.

PR #196 F-2, re-stated with the corrected model: the Executive decision at 1440 has a readable region of
94–829 (735 px). One option row fits; the evidence claimed two. At 1920 the claim holds. At 1280 the governor's
first option measured 628–664 against a dock top of 649, so 16 px (24 %) of it was under the dock.

## Historical evidence to re-read

- `QA/screenshots/screens/*/capture-report.json` → `obscured`: produced by the old window-top test. `[]` meant
  "nothing was cut at the window top", not "nothing is cut by the dock or ribbon". Every acceptance that read an
  empty array as "no control is obscured" needs this narrower meaning.
- `qa/screenshots/office/*/report.json` → `underBar`: was 1 only when the *focused* control was cut. 0 never meant
  "no partial control". The trapped count is still 0 at every measured view; the partial lists above are new.
- `overflowX: false` in both reports: the document-width check could not see column overflow. No screen measured
  here overflows, so no past pass is contradicted — the check was blind, not wrong in its verdict.
- `docs/MASTER-AUDIT-IMPLEMENTATION.md:154` ("All six measured citizen and organizer first actions at default
  desktop size fit above the bottom bar"): narrower than it reads — six actions of two roles, and only the focused
  control was checked for obstruction. The geometry agrees (Office 1440 first action bottom 810 < dock 829), but
  the claim should name the roles, the size and the selector, or be replaced by a per-role count.
- `docs/VISUAL-CHANGELOG.md:102` and `:212` ("0 medium", "0 trapped"): produced by `visual/collect.js` and
  `reach()`, which are measurement-correct (see above). No rerun was made for this audit; the code review is the
  basis. These claims stand.
- `docs/VISUAL-CHANGELOG.md:131` ("the fixed command bar is not a defect class", 44 occlusion findings all
  `#bar`, `trapped=false`): consistent with the corrected model: the bar overlaps mid-scroll content, and every
  affected control scrolls clear. Stands.
- PR #196's "2 option rows in fold at 1440": wrong; 1. Correct the PR evidence and any review that repeated it.

## Limits

- Chromium only, the pinned fixture and the four screens; three text zooms only on the Office role, not every tab.
- The helper judges the control's own box, not its label's legibility; contrast remains `gui.js`'s job.
- `trapped` treats the dock as an obstruction even where the design intends content to pass under it. The count is
  therefore "controls that cannot be brought clear", not "controls that must never be cut".
- The Legislature 1920/2560 "obscured" rows (share 1, covering element named by the helper) were not reproduced in
  a fresh single-width page: the same tab rendered straight at 1920 measured the first sampled row fully visible.
  The difference is layout after a width change, not the helper; it is reported, not explained.

## Reproduce

```
NODE_PATH=C:/Users/dquan/Projects/Republic/node_modules node --test tests/visual-visibility.test.js
NODE_PATH=... node tools/qa/office-shots.js --tag=vis-audit --only=legislator --desktop-only
NODE_PATH=... node tools/qa/screen-shots.js --tag=vis-audit --only=Office,Legislature,Courts,Justice
NODE_PATH=... node tools/qa/decision-fold.js
```
