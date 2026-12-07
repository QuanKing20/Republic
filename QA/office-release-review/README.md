# Office release review: portrait prominence and the phone ballot path

Review candidate for [#128](https://github.com/QuanKing20/Republic/pull/128), reconciled with the visual decisions in [#134](https://github.com/QuanKing20/Republic/pull/134) on the owner-approved painted baseline.

| | Revision |
| --- | --- |
| Baseline | `67240abd2971ce456d756acb3076a8af7ba3c000` |
| Reviewed candidate | `e927e2236b96683889f4869c168b99c389bb58c3` (branch `freebuff/office-release-review`) |

A follow-up commit on the same branch removes a capture check that could not fail; it touches the QA tool only and does not change the game.

The candidate keeps this branch's relationships, casework and staffing panels. It takes two things from #134: the painted portrait is the subject of the header, and a citizen or organizer can reach their first ballot action without scrolling on a phone. #134's shared caption stylesheet is not merged; this build already carries the Office's own painted header.

## What changed

- **Portrait.** A later "Office identity header" block had overridden the identity sizing with `96×118px`, and `64×80px` under 600px. The portrait is now `clamp(120px, 12vw, 172px)` on desktop and `clamp(78px, 24vw, 108px)` on phones, in an `auto` grid column so it cannot collide with the name. The last stylesheet rule for the portrait can no longer shrink it below the 74px floor used at 320px, and a test reads every such rule and fails if one does.
- **First ballot action.** For a private citizen or community organizer the ballot path now precedes the decision desk. Its explanatory sentence and stacked totals compact below 600px; below 360px the duplicated dateline and header sentence give way. The first action ends at y=653 at 390×844 and y=661 at 320×844, with the quarter bar at y=769 and y=752.
- **Ribbon labels.** Dossier labels and detail lines were 10px and ignored the text setting; they are now 11px and scale with `--ts`, with slightly brighter ink. At 140% and 200% the metric grid drops to three (or two) columns, so `NAME RECOGNITION` breaks at a space instead of mid-word. Volunteer organization prints as `7.04`, not `7.0394129`.

## The guard that now fails on the regressions

`tools/qa/office-shots.js` previously queried `.bar` for the fixed quarter bar, but the bar's class becomes `cmd` after render, so its obstruction count was always zero. The script now selects `#bar`, records the computed portrait width and the first enabled ballot action's position against it, and fails the run on either regression.

| Run | Captures | Defects |
| --- | --- | --- |
| `67240ab` (same script) | 49 | 49 — portrait 70–86px, first action behind the bar on every phone and at 140% |
| `e927e22` | 49 | 0 |

`tools/qa/office-audit.js` gained two keyboard checks per role, measured at 390×844: the portrait keeps its prominence (≥82px and decoded) and, for citizen and organizer, the first ballot action is above the fixed bar. It reports 79 checks, 0 failed, 0 no-op, 0 broken and 0 unexplained disabled controls.

## How to reproduce

```bash
node tools/qa/office-shots.js --tag=release-review
node tools/qa/office-audit.js --tag=release-review
npm test
node tools/audit-m16.js
```

`tools/qa/office-shots.js` writes 49 captures (seven roles × 2560×1440, 1920×1080, 1440×900, 390×844, 320×844, 140% and 200% text) plus `capture-report.json` with every measurement. `before/` holds the matched baseline captures for the seven roles at desktop, mobile, 320px, 140% and 200% (the baseline report also lists its 2560/1920 rows). The baseline captures came from a separate `67240ab` worktree with only this QA script copied in; no product code was changed there.

## Remaining shortcomings

- At 200% text on a 1440×900 desktop the first ballot action starts below the first screen (y=853, bar at y=769). That setting is checked as a stress case, not as a required first-view target; the requirement is the 390px phone view, which passes with 116px of clearance.
- The 2560px reports show a 229px portrait because the game applies its own auto zoom there (172 CSS px × 1.333), not because the portrait grows without limit.
- `DEVELOPMENT.md` contains an older duplicate copy of the log from its second `# Development log` heading. It is recorded, not merged, in this pass.
- Independent review and integrated QA are still merge gates. This branch is not merged.
