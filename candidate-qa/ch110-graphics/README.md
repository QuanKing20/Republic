# CH110 graphics recovery evidence

Base: `50327f07a83d8502ae9e9697995a9213cd2d1410` (#508)
Branch: `freebuff/chamber-quality-recovery-1221`
Date: 2026-12-21

This is a draft, presentation-only candidate. No production merge, no paid services, no portrait asset, shared catalog, save-format or gameplay JS changes.

## Changed files
- `desktop-preview/src/ch110-graphics.css` — new final, scoped presentation overlay for Elections, People and Office.
- `desktop-preview/index.html` — loads that stylesheet after the three existing graphics stylesheets.
- `desktop-preview/tools/runtime-profile/inventory.json` and `launch.cjs` — add the CSS file and refresh the runtime allowlist hash/pin.

## Defects corrected
- **Elections inactive (`.rk-none`)**: replaced the three-column squeeze that pushed the filing brief into 111px columns with a balanced two-column workspace. The explore rail and context ladder stack on the left; the filing desk takes the remaining width. The office picker is a two-column card grid; the office brief has readable eligibility/ability columns with a single-column fallback when narrow. This also restores a desktop workspace at 1280 instead of a forced single column.
- **Elections race board (`.rkv-a .rk-board`)**: balanced the board into three readable panes at 1440/1920 (two panes plus full-width moves at 1280) and compacted the action rows so three cost buttons never split awkwardly across lines.
- **Elections active chrome**: consistent segmented layout switch, framed filing card, calmer dispatch rail with compact one-line action buttons and balanced terrain/stage columns; campaign-trail stop cards stay three across at 1280.
- **People**: larger dossier column at 1440, wider left rail and six-column roster at 1280, clear identity placard with an unwrapped name at 1280/1440/1920, readable glance rows, panel rules, and better selected/hover hierarchy.
- **Office B (Day sheet)**: fixed the inherited flex `order` bug that moved the title to the right of the meters; the header is now title / schedule pips / meters in reading order. Powers fill the lane evenly at 1280, standing lanes keep their cards and labels readable.
- **Office C (Authority board)**: fixed the inherited flex order that pushed the heading to the far right and made power cards leave an empty grid track. Heading and meters now read left to right, powers fill the row, and columns are labelled and spaced.
- **Office A**: shared segmented switch and panel polish only; layout unchanged.

## Screenshots
All before images were captured from the exact base in a clean worktree; after images were captured from this branch on the same fixtures. Selected pairs are in `screenshots/before/` and `screenshots/after/`; see `evidence.json` for the pair list. Viewports: 1280x800, 1440x900, 1920x1080. Scrolled pairs show the same state and scroll position. Full local capture sets remain outside the product tree.

Key pairs:
- `elections-default-1280`, `elections-default-1440`, `elections-default-1920`
- `elections-none-brief-1440` (broken eligibility columns fixed)
- `elections-live-A-board-1440` (balanced board and compact actions)
- `elections-live-C-dispatch-1440` (terrain/dispatch hierarchy and one-line spend buttons)
- `office-A-1440`, `office-B-1280/1440/1920`, `office-C-1280/1440`
- `people-selected-1280/1440/1920`, `people-ushouse-1440`

## Verification
- `node candidate-qa/studio-1221-browser.cjs desktop-preview .visual/ch110/browser-receipt.json` — passed: 16 portrait cases, 1608/1608 painted+decoded, 16/16 save round-trips, 60/60 tab cases, zero tab overflow/clipping, zero errors. Field geometry 46x58 at 1440 and 1280; selected People dossier inside/visible with `dossier list` areas at 1440 @ 125% scale.
- Focused local check `.visual/ch110-focus-check.cjs` — 40 changed-state configurations passed (Office A/B/C, People selected, Elections none and live A/B/C across 1280/1440/1920 plus 1440 @ 125%/120% and 1280 @ 120% text): no horizontal overflow, clipped labels, bad chips or off-screen panels; no page errors.
- `clip-report.txt` — zero clipped controls/text and zero panel overflow across the same 40 states.
- No changes to portrait assets, shared catalogs, save format or gameplay JS.
