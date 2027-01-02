# Visual changelog

Owner-review record of interface changes. Every entry pairs captures of the **same state, same seed, same viewport** on the tree before the change and on the tree after it, at 1920×1080 and 2560×1440, produced by `tools/qa/probe-visual-shots.js`. Nothing here replaces the approved cinematic Office direction; these are corrections inside the existing visual language.

Base: `05aa01d` (staging visual pass). This batch: the SVG label, focus and workspace-coverage pass.

## Dec 12 (correction) — the fold measured inside the dock, an emergency brought to the top, 1280×720 cleared

Independent review of the first polish pass found the instrument 94px too generous and two visibility defects.
Corrected and re-measured on the same fixture at 1280×720, 1440×900, 1920×1080 and 2560×1440; captures and exact
blobs in `QA/screenshots/art-executive-polish/` (`before-*.png` on the candidate, `*.png` here).

| | President 1280 | Governor 1280 | President 1440 | Governor 1440 | Governor 1920 |
|---|---|---|---|---|---|
| First option, candidate → corrected | 664 → **414** (below dock → **above it**) | 662 → **444** (below → **above**) | 644 → **472** | 642 → **478** | 685 → **419** |
| Option rows fully above the dock | 0 → 1 | 0 → 1 | 1 → 1 | 1 → 1 | 4 → 2 |
| Matters named above the dock | 1 → 2 | 1 → 2 | 1 → 2 | 1 → 2 | 2 → 3 |

The first pass had reported "2 option rows in the fold at 1440"; against the dock it was one. What is real: the first
option moved ~170–220px up, a second matter's title is readable, the column is 17–27% shorter, the Governor's first
controls clear the dock at 1280×720, and an emergency in force is now a strip under the masthead instead of a panel
after section 08. At 1920 the candidate's four visible Governor rows came from 151px-wide memo bodies; the corrected
page shows two readable matters.

---
## Dec 12 — the Executive preview desk, before and after, at both desktop widths

The opt-in L2 desk on the combined candidate (`b52bbe90`) was measured with one harness and then rebuilt. Same
fixture, same seed, same viewports; captures and the exact file blobs are in `QA/screenshots/art-executive-polish/`
(`before-*.png` on the candidate, `*.png` on this revision). Full record: `report.md`, `polish.md`.

| | President 1440 | Governor 1440 | President 1920 | Governor 1920 |
|---|---|---|---|---|
| First option, candidate → polished | 644 → **472** | 642 → **478** | 557 → **413** | 685 → **419** |
| Option rows above the fold | 1 → **2** | 1 → **2** | 2 → 2 | 2 → **3** |
| Column height | 5461 → **4421** | 5512 → **4449** | 5308 → **4105** | 5569 → **4117** |
| Memo measure (est. chars) | 72 | 72 | 74 | 74 |

What the pictures show: the banner and the second title block are one masthead over the painted room; sections are a
number on the rule and their own name, so "The pen" no longer labels two instruments; the Governor's paper is the
President's width with a state letterhead instead of a squeezed two-up memo column (151px → a document measure); the
pen is a spread at 1920; the cabinet is two-up with its measurements under each name; and the observer's dossier
opens on the state's room.

## Dec 8 — the 232 contrast review samples, measured instead of excused

On the alpha candidate (#160, head `5e23e13f`) the strict desktop audit had **0 findings and 232 review samples** over 66/66 views. They were one hole and one nesting bug, not 232 pictures to inspect:

- **231 SVG samples** are 44 distinct labels (43 state abbreviations, the seat count and "State House") repeated across views. The hidden-glyph frame masked CSS `color` only; SVG text is painted by `fill`/`stroke`, so every label stayed painted, the two frames were identical and the sampler could only say "not painted".
- **1 sample** was a `History (3 events)` summary inside a card that was itself collapsed. The nearest-closed-`<details>` test cannot see a second closed ancestor, and a closed details now keeps its content laid out (`content-visibility`), so the summary kept a rect while nothing of the card was painted.

The correction is in the detector: the mask hides SVG glyphs, the ink comes from `fill` (or `stroke`), an SVG label is judged at its painted size, a halo is used as the colour the glyph is read against, and every closed `<details>` ancestor is checked. What that revealed is the reason it could not be waved through:

| State of the detector | 66 desktop views |
|---|---|
| shipped (`5e23e13f`) | 0 findings · **232 review** |
| measures SVG text and the nested card | **84 findings** — 12 `contrast.text` (4 high, 8 medium, worst **1.17:1**), 72 `contrast.comfort` |
| + halo as the label's background | **0 findings · 0 review**, coverage complete |

All 84 land on map abbreviations. The attached crop of the worst sample (`"FL" has 1.17:1`, [crop](QA/screenshots/a160-svg-contrast/fl-pixel-sample-1.17.png)) is the label as it appears on screen: dark ink inside a cream halo over a salmon state. The dark pixels in that sample are the state border and the sea at the corner of the line box — not what the letters are drawn on. Judged against the halo the label is **18.09:1** (cream halo, dark ink) or **12.86:1** (slate halo, cream ink), and the same rule still fails a dark halo under dark ink (unit test) and an unhaloed low-contrast label (calibration `L15`).

| Surface | 1920 | 2560 |
|---|---|---|
| Electoral College card, all 44 labels measured | [capture](QA/screenshots/a160-svg-contrast/map-labels-1920.png) | [capture](QA/screenshots/a160-svg-contrast/map-labels-2560.png) |
| The collapsed card whose summary was sampled | [capture](QA/screenshots/a160-svg-contrast/legislature-collapsed-card.png) | — |

No pixel of the game changed. Evidence and provenance: [`QA/screenshots/a160-svg-contrast/README.md`](QA/screenshots/a160-svg-contrast/README.md). Gates on the correction: full regression 1299/1299, `--calibrate` PASS on 15 labelled defects with precision 1, recall 1, 0 false positives, and both new closed-card checks; `tools/audit-m16.js` no errors, defects or overflow; desktop acceptance 126/126 at 1920×1080 and 2560×1440.

## Dec 7 — SVG label ink and small-card map typography

**Measured before:** four state abbreviations on the Electoral College card read 1.88–2.2:1 (white ink on the pale Republican fill); the same card painted its 12.5-unit labels at 5.4 px because its 975-unit viewBox is drawn 410 px wide.

**After:** each label chooses the ink its own fill can carry (white or near-black, both with the cream/dark halo), and maps drawn in a narrow card declare themselves `sm-map` so labels paint at ~8.2 px. Measured across 338 labels on 21 screens × 3 views: 0 failures, 0 unmeasurable, 0 collisions (148 were covered by a surface and are excluded, not passed).

| Surface | 1920 before | 1920 after | 2560 before | 2560 after |
|---|---|---|---|---|
| Electoral College card (the defect) | [before](../qa/screenshots/visual-before/college-card-1920.png) | [after](../qa/screenshots/visual-after/college-card-1920.png) | [before](../qa/screenshots/visual-before/college-card-2560.png) | [after](../qa/screenshots/visual-after/college-card-2560.png) |
| Nation map (control: no defect on these fills) | [before](../qa/screenshots/visual-before/nation-map-1920.png) | [after](../qa/screenshots/visual-after/nation-map-1920.png) | [before](../qa/screenshots/visual-before/nation-map-2560.png) | [after](../qa/screenshots/visual-after/nation-map-2560.png) |
| Full frame, Elections | [before](../qa/screenshots/visual-before/college-card-frame-1920.png) | [after](../qa/screenshots/visual-after/college-card-frame-1920.png) | — | — |
| Full frame, Nation | [before](../qa/screenshots/visual-before/nation-map-frame-1920.png) | [after](../qa/screenshots/visual-after/nation-map-frame-1920.png) | — | — |

## Dec 7 — keyboard focus on the state atlas

**Measured before:** the focus ring reached 2.28:1 (WCAG 2.2 1.4.11 needs 3:1); the 1.8 px stroke was also painted *behind* the fill and clipped by neighbouring states, so it barely existed. **After:** a 3 px white outline outside the shape plus a 5 px stroke painted over the fill.

| Surface | 1920 before | 1920 after | 2560 before | 2560 after |
|---|---|---|---|---|
| Colorado focused by keyboard | [before](../qa/screenshots/visual-before/map-focus-1920.png) | [after](../qa/screenshots/visual-after/map-focus-1920.png) | [before](../qa/screenshots/visual-before/map-focus-2560.png) | [after](../qa/screenshots/visual-after/map-focus-2560.png) |

## Dec 7 — workspace copy and legend keys

**Measured before:** on the Courts bench the title "U.S. Supreme Court" appeared twice within 211 px (masthead and card); budget legend keys were coloured `■` glyphs at 2.75:1 and 3.37:1; the energy chart caption was clipped by 3.2 px. **After:** "The justices" names the card, legend keys are swatch elements with a dark edge, and the caption sits inside the plot box.

| Surface | 1920 before | 1920 after | 2560 before | 2560 after |
|---|---|---|---|---|
| Courts bench heading | [before](../qa/screenshots/visual-before/courts-bench-1920.png) | [after](../qa/screenshots/visual-after/courts-bench-1920.png) | [before](../qa/screenshots/visual-before/courts-bench-2560.png) | [after](../qa/screenshots/visual-after/courts-bench-2560.png) |
| Budget legend keys | [before](../qa/screenshots/visual-before/nation-map-lower-1920.png) | [after](../qa/screenshots/visual-after/nation-map-lower-1920.png) | [before](../qa/screenshots/visual-before/nation-map-lower-2560.png) | [after](../qa/screenshots/visual-after/nation-map-lower-2560.png) |
| Energy chart caption | [before](../qa/screenshots/visual-before/energy-report-1920.png) | [after](../qa/screenshots/visual-after/energy-report-1920.png) | [before](../qa/screenshots/visual-before/energy-report-2560.png) | [after](../qa/screenshots/visual-after/energy-report-2560.png) |
| History statistic tiles (no visual change; markup only) | [before](../qa/screenshots/visual-before/history-record-1920.png) | [after](../qa/screenshots/visual-after/history-record-1920.png) | [before](../qa/screenshots/visual-before/history-record-2560.png) | [after](../qa/screenshots/visual-after/history-record-2560.png) |

## Not changed, and why

- **Office, Elections banners, portraits and scene art** are untouched. No artistic design was replaced; the only art-adjacent change is the ink of map abbreviations, which follows the fill that is already painted.
- **The Nation map labels look the same before and after** because every fill in that metric view already carried white at ≥4.5:1; the pair is kept as a control.
- **Five `focus.obscured` findings on the atlas** are a sampling artifact of the audit's nine-point focus test: the corners of an irregular state's bounding box fall outside the state into a neighbour or the water. Verified point by point; not a visual defect and not "fixed" in the UI.
- **One `heading.duplicate` remains** on the History tiles: two statistics legitimately both read 100%. The heading heuristic treats any short bold line as a title; the proposal is to exclude numeric-only stat values in the audit rule, not to change the figures.

## Desktop quality sprint — career phases, long content, scaling (2026-12-07)

20 career-phase scenarios × 5 views (1440×900, 1920×1080, 2560×1440, 125 % and 150 % text). **173 → 108 findings,
7 high → 0, 8 medium → 0**, 0 page errors, `target.small` 42 → 1, all AA contrast failures cleared. Full method,
measurements and the calibration note for Claude 2: `docs/VISUAL-SPRINT.md`.

The original matched screenshots are available in [Freebuff PR #147](https://github.com/QuanKing20/Federalis/pull/147). See [the sprint notes](VISUAL-SPRINT.md) for the reconciled checks.
Matched before/after (same scenario, same viewport):

- governor Office — [before](QA/screenshots/sprint-before/gov-office-w1440.png) / [after](QA/screenshots/sprint-after/gov-office-w1440.png)
- President Office — [before](QA/screenshots/sprint-before/pres-office-w1440.png) / [after](QA/screenshots/sprint-after/pres-office-w1440.png)
- defeat result — [before](QA/screenshots/sprint-before/defeat-result-w1920.png) / [after](QA/screenshots/sprint-after/defeat-result-w1920.png)
- settings — [before](QA/screenshots/sprint-before/menu-settings-w1440.png) / [after](QA/screenshots/sprint-after/menu-settings-w1440.png)
- save slots — [before](QA/screenshots/sprint-before/menu-load-w1440.png) / [after](QA/screenshots/sprint-after/menu-load-w1440.png)
- House chamber — [before](QA/screenshots/sprint-before/house-chamber-w1920.png) / [after](QA/screenshots/sprint-after/house-chamber-w1920.png)
- long bill title at 2560 — [before](QA/screenshots/sprint-before/long-bill-w2560.png) / [after](QA/screenshots/sprint-after/long-bill-w2560.png)
- long player name — [before](QA/screenshots/sprint-before/long-name-w1440.png) / [after](QA/screenshots/sprint-after/long-name-w1440.png)
- governor Office at 150 % text — [before](QA/screenshots/sprint-before/gov-office-text150.png) / [after](QA/screenshots/sprint-after/gov-office-text150.png)

## Scrolled coverage, the reading target, and the fixed-bar finding (2026-12-07, second pass)

The 100-view set above judged only the first screenful of each state: `collect()` deliberately skips text parked outside a
scrollable box (the `parked` rule), and the desktop view set never scrolled the document. So everything below either fold
went unmeasured. This pass adds that measurement to the same engine rather than starting a second framework.

**Coverage.** `DESKTOP_VIEWS` gained a `panes` walk: each scenario's document is scrolled to 50 % and 100 %, and each
scrollable pane (up to four, largest hidden height first) is read at its top, middle and bottom, scoped to that pane.
Controls keep being judged by the whole-page views, which own the `reach()` test that separates "below the fold" from
"trapped". 20 scenarios: **100 → 120 views, 39 scroll positions, 1 real pane (the settings pane), 0 page errors.**
`--views=panes` runs the walk alone; a misspelled `--scenarios` is now an error instead of an empty document that
claimed complete coverage.

**Findings.** With the new coverage, 182 → 52 (0 blocker, 0 high, 0 medium in both). On the identical 100-view set the
comparison is apples to apples:

| | before | after |
|---|---|---|
| total | 108 | **50** |
| `contrast.comfort` (below the 7:1 reading target) | 63 | **6** |
| `target.small` | 1 | **0** |
| `contrast.text` (AA failures) | 0 | 0 |
| `clip.text` | 0 | 0 |
| `occlusion.*` | 44 | 44 |

Across the 120 views `contrast.comfort` went 137 → 8 and the worst reading rose from 5.14:1 to 6.07:1.

**What was actually wrong** (each fixed at its cause, no rule was relaxed):

- **Party badges** were 24 of the comfort readings: white on `#35629f`/`#a8403a` measured 6.07-6.18:1. Both fills are now
  two steps darker; the letters are unchanged.
- **The candidacy card** read 5.19-6.15:1 not because its inks were wrong but because a 2026 "clarity" rule painted every
  secondary button — cards included — with a `#39434e` plate. The rule now scopes itself away from `.cdc`, the card keeps
  its own `#19242e`, and all four leaves of its ink hierarchy clear 7:1.
- **The muted secondary ramp** (`#94a2b0`, `#9dacba`, `#9fadba`, `#9fadbe`, `#93a2b1`) sat at 6.04-6.78:1 on the Office,
  History and career surfaces; it moved to `#a9b7c8`, still well below the `#f0e4cd` primary ink.
- **The hero caption** reads over scene art; the scrim under it was too thin (a mid-brown pixel under the glyphs capped
  the possible contrast at 6.5:1). The scrim is deeper and taller; the artwork itself is untouched.
- **Yea/Nay inks** in voting records were 5.14:1 (Nay) on the record plate.
- **"You"** in the governor's legislature measured 23.8 × 26 px: 0.2 px under the 24 px target.

**The fixed command bar is not a defect class.** All 44 remaining occlusion findings name `#bar` and every one of them is
`trapped=false`: `reach()` scrolls the page and brings each control fully clear, `focus.obscured` is 0 (no control is ever
covered once focused), and the content's own bottom reserve (`.view{padding-bottom:22px+96px}`) already clears the bar at
the end of the page. A fixed footer covers the bottom strip of whatever is mid-scroll; that is the approved interaction
model, so the bar was not restyled and the shell was not restructured. The finding stays in the report rather than being
filtered out.

**Matched before/after** (same scenario, same viewport; before = the pre-fix run with the new coverage):

- defeat result at 1920 — [before](../QA/screenshots/sprint2-before/defeat-result-w1920.png) / [after](../QA/screenshots/sprint2-after/defeat-result-w1920.png)
- governor Office at 1440 — [before](../QA/screenshots/sprint2-before/gov-office-w1440.png) / [after](../QA/screenshots/sprint2-after/gov-office-w1440.png)
- settings pane at 1440 — [before](../QA/screenshots/sprint2-before/menu-settings-w1440.png) / [after](../QA/screenshots/sprint2-after/menu-settings-w1440.png)
- 28-quarter career at 1440 — [before](../QA/screenshots/sprint2-before/long-career-w1440.png) / [after](../QA/screenshots/sprint2-after/long-career-w1440.png)
- President's Office at 1920 — [before](../QA/screenshots/sprint2-before/pres-office-w1920.png) / [after](../QA/screenshots/sprint2-after/pres-office-w1920.png)

**Interaction acceptance** now also drives the executive, congressional and legislative workspaces with real controls:
signing an executive order from the Executive tab (asserting the order is recorded and the quoted schedule slot is spent),
opening the U.S. House from the chamber tabs, and opening and closing a member's dossier. **126/126 checks** at 1920×1080
and 2560×1440, 0 console errors (was 110/110).

**Preservation.** No artwork, portrait, scene, save shape or game value changed; the two CSS edits are ink and scrim values
plus one rule scope, and `target.small`'s fix is padding on one inline link.

## 2026-12-08 — U1 and U2: the footer leaves the content plane; the last reading samples

**Correction to the section above.** It concluded that the fixed command bar was an approved interaction model and not a
defect class. The independent review (ledger #65) held the opposite, and it was right on the measurement: the bar was not
merely covering the bottom strip of mid-scroll content, it was covering a *decision*. The paragraph above is left as
written; this section supersedes it.

### U1 — the measured geometry

`#bar` was `position:fixed` (72 px tall at 1440/1920, 94 px at 2560). On the Stories petition decision:

| Viewport | Bar top | Decision block | Covered option row | Worst label |
|---|---|---|---|---|
| 1920×1080 | y = 1009 | y = 724 → 1494 | three buttons at y 959–1052, **47 %** of every probe point | — |
| 2560×1440 | y = 1346 | y = 1030 → 2188 | 26 % of a button | **42 %** of "Host a house meeting…" |

Padding cannot fix that: `.main` already reserved 112 px at the end of the page, and the covered rows were in the middle of
it. So the bar became part of the window frame instead of an overlay:

- `body:has(.shell)` is a 100vh flex column, `#bar` is `position:relative` with `margin-inline-start: var(--rw)` — it keeps
  its exact look, height and position, it simply owns the space it occupies.
- `.shell > .main` is the scroll region, `min-block-size: 0`, ending exactly at the bar's top edge. Measured after the
  change: main bottom 1008.5 = bar top 1008.5 at 1920, and 1345.72 = 1345.72 at 2560. **Zero probe points under the bar.**
- The desktop zoom is honoured: at 2560 the app sets `body.style.zoom = 1.333` (`menu.js`), so a viewport unit inside the
  frame is 4/3 too large; the frame height is `calc(100vh / var(--z, 1))`.
- The scroll plumbing moved with it: `appMain()` in `ui.js`, the render snapshot/restore in `menu.js`, `office.js`'s
  conversation reset, and the skip link. The collector reads and scrolls the same region (`pageRoom`/`pageTo`/`pageEnd`),
  `reach()` steps the nearest scrollable ancestor, and horizontal overflow is now read from the column's `scrollWidth`
  so a clipped body cannot hide a reflow defect.

Correction from an earlier reconciliation, where the two scroll-pane rules differed: contrast is still sampled only on lines
fully inside the pane, clipping is still checked on every intersecting line, and the page's own column is walked by the page
pass rather than a second time as a pane.

### U2 — the reading samples that were left over

Each value below is the sample the audit took on the real screen, not a colour chosen by eye; the ink is raised until the
worst sampled background clears the 7:1 reading target.

| Text | Before | After | Change |
|---|---|---|---|
| Press mast labels ("The Capitol Ledger", "The Free Dispatch", "Commonwealth Herald") | 5.39–6.05:1 | 7.1–10.1:1 | the three `--press-accent` values |
| Case-file kind label ("Developing situation", "Rebuilding", "Constituent") | 5.06–5.19:1 | 9–10:1 | mixed 52 % towards white, hue kept |
| Decision slot price ("1 slot") | 6.57:1 | 7.7:1 | `.opt-cost` |
| Candidacy status ("Signatures needed") | 6.66:1 | 8.4:1 | `.st-sig` |
| Negative difference ("-0.5", "closed — it ended in March 2028") | 5.87–6.39:1 | 7.3:1 | `--no` and `.dn` |
| Campaign trail coverage ("1%") | 5.67:1 | 7.4:1 | `.trail-coverage` |
| Election-cycle labels ("Q3 2028", "now") | 6.40–6.53:1 | 9.1:1 | the inherited `opacity:.8` |
| Workspace muted ramp, person roles and backgrounds on the `#39434e` plate | 6.40–6.51:1 | 7.6–8.7:1 | `--mut`, `--clarity-muted` |
| Record disclosure under a case | 11 px tall | 25 px | 24 px minimum target |

### Result, same command on both sides

`node tools/qa/visual-audit.js --game --views=desktop` — 11 scenarios × 6 views (1440, 1920, 2560, 125 % text, 150 % text,
scrolled panes), coverage complete, 0 page errors:

| | Before | After |
|---|---|---|
| Findings, total | 186 | **9** |
| Blocker / high / medium | 0 / 4 / 2 | 0 / 0 / 0 |
| `occlusion.hit-test` | 26 | 0 |
| `occlusion.edge-strip` | 9 | 0 |
| `occlusion.label` | 3 | 0 |
| `contrast.comfort` | 137 | 0 |
| `target.small` | 11 | 9 |

The nine remaining are one family: `span.rb2`, the 84 × 8 trust bar, is focusable (`tabindex="0" role="img"`, with the value
as its label) and is therefore counted as a small pointer target, although it is an indicator rather than a button and is
never clicked. It is reported, not filtered: shrinking the finding would mean changing the rule or the control, and neither
is the right correction.

**Matched before/after** (same scenario, same viewport, same command):

- Stories petition decision at 1920 — [before](../QA/screenshots/u1-before/petition-w1920.png) / [after](../QA/screenshots/u1-after/petition-w1920.png)
- Stories petition decision at 2560 — [before](../QA/screenshots/u1-before/petition-w2560.png) / [after](../QA/screenshots/u1-after/petition-w2560.png)
- A story decision at 1440 — [before](../QA/screenshots/u1-before/decision-w1440.png) / [after](../QA/screenshots/u1-after/decision-w1440.png)
- Official result at 1920 (candidacy status, cycle labels, differences) — [before](../QA/screenshots/u1-before/result-w1920.png) / [after](../QA/screenshots/u1-after/result-w1920.png)
- People at 1440 (muted ramp, person roles) — [before](../QA/screenshots/u1-before/people-w1440.png) / [after](../QA/screenshots/u1-after/people-w1440.png)
- Citizen Elections at 1920 — [before](../QA/screenshots/u1-before/citizen-elections-w1920.png) / [after](../QA/screenshots/u1-after/citizen-elections-w1920.png)

**Preservation.** Artwork, portraits, scene art, saves, storage, the secret scanner, workflows and every simulation value are
unchanged; the diff is one layout block, one ink block, scroll plumbing in three files, and the audit that measures them.
