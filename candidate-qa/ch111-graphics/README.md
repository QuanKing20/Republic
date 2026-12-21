# CH111 graphics polish — field wrap, Press/Poll Watch, Nation, Economy and Energy

Presentation-only recovery layer on top of **#513** commit `b10b5f6b01b01d5504f5e06a122c41b367ca49c4`, on branch `freebuff/ch111-graphics-polish-1221`. **No production merge.**

## Claimed paths (#65)

Paths claimed in [#65 comment](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7918496695):

- `desktop-preview/src/ch111-graphics.css` — new final scoped overlay; all CH111 CSS lives here and loads after `ch110-graphics.css`
- `desktop-preview/index.html` — one stylesheet link added only
- `desktop-preview/tools/runtime-profile/inventory.json` — registers `src/ch111-graphics.css` and updates the `index.html` hash
- `desktop-preview/tools/runtime-profile/launch.cjs` — updated `INVENTORY_SHA` pin only
- `candidate-qa/ch111-graphics/` — screenshots, metrics and test receipts

## Changed product files

| Path | Change |
| --- | --- |
| `desktop-preview/src/ch111-graphics.css` | New scoped presentation overlay (Field wrap, Press/Poll Watch, Nation, Economy, Energy) |
| `desktop-preview/index.html` | One `<link rel="stylesheet" href="src/ch111-graphics.css">` after `ch110-graphics.css` |
| `desktop-preview/tools/runtime-profile/inventory.json` | Entry count 1648 → 1649; new CSS hash; updated `index.html` hash |
| `desktop-preview/tools/runtime-profile/launch.cjs` | `INVENTORY_SHA` → `0c80693007c8967065ec32f601a2a4edc6745ecb158ec5c87ec2982e18ec1c86` |

Preserved and verified by diff against `b10b5f6b`:

- **Portrait assets:** unchanged — 1,456 `.webp` portrait files (1,458 portrait directory files, same as base tree); `git diff b10b5f6b -- desktop-preview/assets` is empty.
- **Gameplay/JS, catalogs and saves:** unchanged — no JS diff against base.
- **Existing CSS layers:** no existing CSS file is modified; `ch110-graphics.css` and all prior CSS layers are unchanged and remain loaded before the CH111 overlay.

## Independent combined review

Office (A/B/C), People (selected/unselected) and Elections (none/A/B/C, desk views) were captured at 1280, 1440 and 1920 on the untouched #513 tree. Combined visuals were already strong; no combined defect was found apart from the narrow Field table wrap. CH111 touches only Field in Elections and leaves Office and People visuals untouched.

## What changed per screen

- **Elections — Field wrap fix:** the fixed role column shrinks from `96px` to `72px` with a `6px` left inset, giving the primary cell more measure; the fine-print line gets `text-wrap: balance` and a 1.5 line height. The role line stays on one line at all three widths; the weak-point sentence is one line at 1280/1920 and balanced over two lines at 1440 (no orphan word).
- **Press:** framed editorial shell; segmented publication/presentation tabs and filters with clear pressed states; search desk frame and controls; framed editor's note, story index rows, briefing, wire and compare-coverage modules; Broadcast desk/side/below panels; Poll Watch overview ballot/history panels, fact cards, archive table, balance/flag rows and framed method disclosure; detailed-analysis cards harmonised with title-case serif headings and full-width summary cards.
- **Polling / Poll Watch:** both Print and Broadcast presentations and the Print + Broadcast Poll Watch views are polished via the shared scoped rules; detailed analysis cards, summary cards, tables and old-record disclosure follow the same framing.
- **Nation:** framed scene banner; consistent card frames/shadows; gold dossier accent; title-case serif card headings; styled map/state selectors; gold top rule on dossier; refined dossier comparison table, hover rows and recorded-conditions note; metric buttons restyled with gold active border/inset bar and 11px labels; National conditions action gets the gold outline treatment.
- **Economy:** shared report cards get the teal/gold framed surface and title-case serif headings; top KPI strip becomes six equal stacked cells (label/value/context) with full visibility; fiscal balance sub-cards and ledger rows/tracks refined; state year cards and breakdown rows polished; briefing callout shares the same frame; fiscal headings title-case.
- **Energy:** policy desk framed with header rule and availability badge; policy cards get gold top rules, 3px gold statement bars, 11px jurisdiction pills and gold outline buttons; `Energy legislation` grid is 2 columns at 1280/1440 and 4 columns at 1920; national comparison map/record cards framed, selectors and legend styled, table row headers title-case with refined padding/hover, pipeline project cards refined; headings title-case.

## Measurable results

Machine-readable evidence: `metrics/summary.json`, `evidence.json`, `provenance.json`; raw before/after captures in `metrics/metrics-before.json` and `metrics/metrics-after.json`.

### Field table wrap (primary cell)

| Width | Before cells / body / role lines / weak-point lines | After cells / body / role lines / weak-point lines |
| --- | --- | --- |
| 1280 | `[345, 41, 96]` · 289px · 1 line · 2 lines `[281, 11]` (orphan `it)`) | `[368, 42, 72]` · 296px · 1 line · **1 line `[296]`** |
| 1440 | `[199, 41, 96]` · 143px · 2 lines `[127, 30]` · 3 lines `[114, 128, 48]` | `[223, 41, 72]` · 167px · **1 line `[160]`** · **2 balanced lines `[148, 145]`** |
| 1920 | `[339, 41, 96]` · 283px · 1 line · 2 lines `[281, 11]` | `[361, 42, 72]` · 296px · 1 line · **1 line `[296]`** |

### Layout health across 28 measured screen states (1280/1440/1920)

| Check | Before | After |
| --- | --- | --- |
| Clipped text/controls | 0 | 0 |
| Buttons under 34px tall | 0 | 0 |
| Text under 11px | 0 | 0 |
| Overflowing elements | 0 | 0 |
| Root horizontal overflow | 0 | 0 |
| Runtime errors | 0 | 0 |

Capture logs (`tests/capture-before.log`, `tests/capture-after.log`, extra scrolled/detail logs) also report `ERRORS []` and `clipped: 0`, `tiny: 0`, `overflowEls: []` for every captured screen at all three widths.

### Other measured changes at 1440

- **Energy policy grid:** 1280 = 2 columns × 495px; 1440 = 2 columns × 567px; 1920 = 4 columns × 385.5px (8 cards, 4 per row at 1920).
- **Poll Watch detailed analysis:** summary card width 278px → 374px (three cards fill the row); detail heading 12px uppercase sans → 19px `none` (title-case serif); summary label becomes 12px gold `Republic Sans` bold.
- **Press:** 84 computed style property changes across 9 sampled elements recorded in `metrics/summary.json` (`styleChanges1440`), including framed nav groups, search desk, panels and expanded 36/38/46px touch targets.
- **Nation:** headings change from uppercase to title case; active metric button border becomes gold `rgb(209, 180, 122)` with gold inset bar; 11px metric labels. Dossier table cells animated spacing/hover rows; notes panel gold-left framed.
- **Economy:** card headings title-case serif; top KPI cells become six equal stacked flex cells with 92px min height; 32 computed style property changes across 5 sampled elements recorded; zero clipped/tiny elements.
- **Energy:** desk and cards framed with gold top accent; jurisdiction pills uppercase 11px; policy buttons 38px gold outline; comparison row headers title-case; all 11px+ text.

## Screenshots

All screenshots are live gameplay captures from `desktop-preview` at 1280×800, 1440×900 and 1920×1080.

### Before / after pairs at 1440

`screenshots/before-1440/` and `screenshots/after-1440/`:

| View | Files |
| --- | --- |
| Field wrap | `field-1440.png` |
| Press Print | `press-print-1440.png` |
| Press Broadcast | `press-broadcast-1440.png` |
| Poll Watch Print overview | `polling-print-overview-1440.png` |
| Poll Watch detailed analysis | `polling-detail-1440.png` |
| Nation (state selected) | `nation-selected-1440.png` |
| Economy — Your state | `economy-your-state-1440.png` |
| Economy — Federal budget | `economy-federal-budget-1440.png` |
| Energy — Policy | `energy-policy-1440.png` |
| Energy — The nation | `energy-the-nation-1440.png` |

### Combined baseline review at 1440

`screenshots/combined-review/` contains untouched #513 baseline captures used for the independent combined Office/People/Elections review: `office-A-1440.png`, `people-selected-1440.png`, `elections-live-A-1440.png`.

### After at 1280 and 1920

`screenshots/after-1280/` and `screenshots/after-1920/` contain `field`, `press-print`, `press-broadcast`, `polling-top`, `nation-top`, `economy-top` and `energy-top` for each width.

## Tests and receipts

- **Capture geometry:** `tests/capture-before.log`, `tests/capture-after.log`, `tests/extra-before.log`, `tests/extra-after.log` — all `ERRORS []`, zero clipped/tiny/overflow findings.
- **Metrics:** `metrics/metrics-before.json` vs `metrics/metrics-after.json` — `errors: []`, 28 states × 3 widths with zero health findings.
- **`candidate-qa/studio-1221-browser.cjs` (unmodified):** fails at line 50 on a pre-existing retained-catalog pin: the test asserts `1435` portrait names and the 1440 run reported `1456`, because #513 already carries 1,456 `.webp` portrait files and the shared portrait library count is 208 (the test also pins `library === 205` at line 66). This assertion fails before any tab checks and is unrelated to CSS; the original failing output is in `tests/studio-1221-browser-unmodified.log`.
- **Scratch-adapted run of the same test:** a temporary copy changed only the two stale catalog counts (`1435 → 1456`, `205 → 208`); it passed all 16 portrait cases, 1,608 painted/decoded rows, 16 save round-trips, 60 tab cases, zero clipped/overflowing tabs, zero missing portraits and `errors: []`. Receipt and full log: `tests/studio-1221-browser-adapted.json`, `tests/studio-1221-browser-adapted.log`. No test or JS file in the repository was changed.

## Notes / limits

- Draft PR only; **do not production merge**.
- CSS-only recovery; no gameplay, state, save format, catalog, portrait asset or JS behavior was changed.
- Visual review covers the listed screens and scrolled/detail states at 1280, 1440 and 1920; other screens were not modified by this change beyond shared untouched layers.
