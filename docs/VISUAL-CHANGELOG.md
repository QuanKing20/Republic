# Visual changelog

Owner-review record of interface changes. Every entry pairs captures of the **same state, same seed, same viewport** on the tree before the change and on the tree after it, at 1920×1080 and 2560×1440, produced by `tools/qa/probe-visual-shots.js`. Nothing here replaces the approved cinematic Office direction; these are corrections inside the existing visual language.

Base: `05aa01d` (staging visual pass). This batch: the SVG label, focus and workspace-coverage pass.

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
