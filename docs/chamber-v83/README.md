# Federalis · CHAMBER 43 — V8.3 CHARTS AND ACCESSIBILITY

**Internal incremental review package. No production merge, owner acceptance, production security clearance, release approval or spending.** Branch `freebuff/chamber-v83-chart-accessibility-1217` starts from exact base `1c7f21ccc2cf7673ad13c6965641998ad5b1553c` (V8.2 tooling and tests preserved). It adds one separate V8.3 comparison package over V8.2 and leaves production `src/`, `natview.*`, approved assets, the original national default and prior V7/V8/V8.1/V8.2 tooling and ZIPs untouched.

## CH43 corrections (package-only overlay)

All six corrections are in `tools/qa/comparison-v8_3/chamber-v83-charts.css` and `chamber-v83-charts.js`, wired last for the foundation/national preview. No state, people, random stream, numeric data, unit or legend text is changed; no production source file is edited.

| ID | Defect found | Correction |
| --- | --- | --- |
| `office-carry-pledge-contrast` | V8.1/V8.2 inherited axe `color-contrast` at 1920×1080 and 2560×1600 on the Office carry-pledge button. Root cause: inherited `.it` fade animation (opacity 0→1, 0.3 s); a scan 120 ms after render measured mid-fade #51412b on #a68e60 (3.11:1); settled colors are #261a10 on #f4cd85 (10.6:1). | Foundation-scoped `.office-desk .it{animation:none}` keeps decision buttons opaque from the first frame; settled colors are unchanged. |
| `ohio-rank-strip-accessible-name` | National A rank-strip button `aria-label="Ohio: 3.6%, 28th highest"` failed axe `label-content-name-mismatch` (WCAG 2.5.3) because its visible label is `OH`. | Post-render DOM only: prefix the visible abbreviation when missing (`OH — Ohio: 3.6%, 28th highest`); value/rank data unchanged. |
| `energy-generation-legend-clipping` | Energy "Where the power comes from" legend `■ Natural gas` measured ~79.6 viewBox units in a 76-unit right gutter and overflowed the SVG right edge by 3.4–7.5 px at every desktop size; `Generation` touched the top edge at 1920/2560. | Widen the Energy mix SVG viewBox right gutter 560→584 units and move the `Generation` heading baseline y=12→16; data, units and the price panel unchanged. |
| `history-timeline-quarter-label-clipping` | History timeline quarter labels sat on the viewBox bottom and overflowed it by 3–6 px at every size (13 label overflow hits in the compare fixture). | Extend the timeline viewBox height by 6 units; all plotted events and labels keep their data positions. |
| `nation-rank-strip-abbreviation-clipping` | Selected/home state abbreviation in the Nation rank strip overflowed the viewBox bottom by 1.3–2 px at 1920/2560. | Extend the rank-strip viewBox height by 4 units. |
| `history-record-filter-zoom-overflow` | At 1280×720 with 200% real browser page zoom (640 CSS px), the History "Your career" voting-record filter `select#vt` crossed the right viewport edge (right 663 vs viewport 640). | Let the select shrink (`max-width:100%;min-width:0`) and wrap the search input below 700 CSS px; select now ends at 252 px at that zoom. Voting data and timeline unchanged. |

### National chart audit

All five National A screens (Nation map/legend/rank strip, Economy overview/state/federal, Energy generation/price/pipeline/capacity/map, Justice flow/released dots, History world timeline/career chain) and National B were inspected at 1280×720, 1440×900, 1920×1080 and 2560×1600, plus actual 125/150/200% browser zoom. After the corrections: 0 clipped SVG text labels across every audited screen, every screen with exact units/legends/numbers intact (Energy `TWh a year`, `cents per kWh`, `Natural gas`; data table rows match plotted quarters), and 0 axe WCAG 2.0/2.1 A/AA violations.

### Matched V8.2 → V8.3 comparison (4 desktop sizes, fixture state)

| Measure | 1280×720 | 1440×900 | 1920×1080 | 2560×1600 |
| --- | --- | --- | --- | --- |
| Office axe violations, V8.2 (`.it` animation `fade`) | 0 | 0 | 1 | 1 |
| Office axe violations, V8.3 (`.it` animation `none`) | 0 | 0 | 0 | 0 |
| Energy legend/label overflow hits, V8.2 → V8.3 | 1 → 0 | 1 → 0 | 2 → 0 | 2 → 0 |
| History quarter-label overflow hits, V8.2 → V8.3 | 13 → 0 | 13 → 0 | 13 → 0 | 13 → 0 |
| Rank-strip visible-label mismatch, V8.2 → V8.3 | 1 → 0 | 1 → 0 | 1 → 0 | 1 → 0 |
| National A axe violations (all five screens), V8.2 → V8.3 | 0 → 0 | 0 → 0 | 0 → 0 | 1 → 0 |
| Default national choice / painted header | original / false in both | original / false in both | original / false in both | original / false in both |
| Unique Legislature guidance | exact visible text in both | exact visible text in both | exact visible text in both | exact visible text in both |

`docs/chamber-v83/compare/` holds all 64 matched screenshots (`1280/1440/1920/2560` × `V82/V83` × Office, default national, National A five screens, National B).

## Verification (local Windows, Node v26.14.0, Playwright Chromium 159.0.8154.6)

| Check | Result |
| --- | --- |
| Focused Node suite (`chamber-v7`, `chamber-v8`, `chamber-v82-coherence`, `chamber-v83-charts-a11y`, `chamber-playability-1217`, `chamber-foundation`, `natview`, `natview-v8-a11y`, `natview-hardening`) | **62 pass, 0 fail** |
| `node tools/audit-m16.js` | clean (no defects or overflow) |
| `node tools/ci/shard.js verify --of=4` | 237 files, each in exactly one shard |
| Browser suite `docs/chamber-v83/browser.json` | 4 sizes, **84 shots, 71 axe scans, 0 violations, 0 errors**; save roundtrip, legacy #264 import, carry decision, quarter advance, themes, shells, lanes, National A/B, Settings/Designs sync |
| Matched comparison `docs/chamber-v83/compare.json` | **64 shots, 0 failures, 0 errors**; all table rows above verified |
| Contrast `docs/chamber-v83/contrast.json` | **88 screens, 0 failures, 0 errors**, minimum 5.56:1 (`executive-a-classic`, 1280×720) |
| 200% zoom emulation `docs/chamber-v83/zoom.json` | **60 screens, 0 failures, 0 errors** |
| Actual browser zoom `docs/chamber-v83/real-zoom.json` | **84/84 rows pass**: 4 sizes × 125/150/200% × original Elections/Legislature/News and foundation Office/State/Energy/History; 0 clipped controls, 0 sideways overflow, 0 render mutations, **28 axe scans at 200%, 0 violations**; uses Chromium `chrome.tabs.setZoom` through a local helper extension, headed Chromium |
| Keyboard/focus/a11y `docs/chamber-v83/keyboard.json` | 4 sizes × Office + five National A screens: **24 axe scans, 0 violations**; 353 focusable controls tested per size and all show a focus-visible indicator; rank-strip Enter and Space selection pass; Energy tabs Enter/Space pass; History timeline 119 events passes ArrowLeft/ArrowRight/Home/End and Enter open/close; 5 `.plat-chip` onboarding buttons do not accept focus and are recorded as skipped. Captures: `keyboard/1440-history-timeline-focus.jpg`, `keyboard/1440-state-rank-focus.jpg` |
| Fresh extraction verification | see ZIP section below |

## P1 interaction benchmark (expanded; author-collected, not independent)

`docs/chamber-v83/perf-panel.json` (schema `federalis-ch43-perf-panel/1`) measures two source-identified packages: V8.2 package (`federalis-graphics-comparison-v8_2`, overlay absent) and the V8.3 package extracted from the ZIP (`federalis-graphics-comparison-v8_3`, manifest revision `a590114d95f8aa10d86bd2da77cf1063d362c894`). Each build ran **3 fresh-page runs**, **8 real screens** (Office, State, Economy, Energy, Justice, History, People, Legislature under foundation/national A, 10 measured rounds after 1 warm-up) and **4 real click-to-visible actions** (Office "Open press", State rank-strip select, Energy "The nation" tab, History timeline event; 6 measured rounds after 1 warm-up each, 18 samples per action per build).

| Build | Identity | Overlay CSS | Overlay JS | Render p50 range (8 screens) | Actions visible p50 / p95 | All actions reached expected state | Decode failures / errors |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V8.2 baseline | `9c4ab1c0…` | absent | absent | 1.7–5.7 ms | 32.6–33.5 / 34.1–35.1 ms | yes (18/18 each) | 0 / 0 |
| V8.3 package | `ace680b2…` | `43980e17…` | `aff6429e…` | 1.8–5.9 ms | 33.0–33.4 / 34.5–35.9 ms | yes (18/18 each) | 0 / 0 |

`frameMs` medians are 33.0–33.6 ms (two animation frames at 60 Hz); click dispatch p50 is 1.7–8.2 ms. The V8.3 overlay keeps the same performance range as V8.2; no speedup is claimed. Render purity, save format and `src/natview.js`/`src/natview.css` hashes are identical between builds (`3adbc395…` / `9014e9a9…`).

## V8.3 ZIP (fresh extraction verified)

- **Absolute path:** `D:\Documents\Federalis\Federalis-worktrees\chamber-v83-chart-accessibility\dist\Federalis-Chamber-V8.3-1217.zip`
- **Bytes:** 38,307,403
- **SHA-256:** `c399a6944329dab024965bb485481d8e19a8549c5c1eb80c20e329eb87fef7e5`
- **Entries:** 788 (one top-level folder, no nested ZIP)
- **Package manifest revision:** `a590114d95f8aa10d86bd2da77cf1063d362c894` (commit at which `bundle.py` built the ZIP; a later commit only updates documentation and verification tooling, not payload files)
- **Fresh extraction:** extracted with Python `zipfile` to `D:\Documents\Federalis\Freebuff-PoliticalIntelligence\qa-report\ch43\extract-V83`; `node tools/qa/comparison-v8_3/verify.cjs <extract>` passed **787 payload hashes**, images, 14 fields, Opening C lock, V7/V6/V5 preservation, CH19/CH22 national screens, CH27 playability and visible legislative guidance, shell/Executive hierarchy/People/Courts/Stories/Laws/Drafting and refinement interactions, and the six CH43 assertions (Office animation `none`, static pledge colors, rank-strip accessible name, Energy viewBox `0 0 584 <height>` with 0 label overflow, History timeline 0 overflow).
- **V8.2 ZIP preserved unchanged:** `..\chamber-v82-coherence\dist\Federalis-Chamber-V8.2-1217.zip`, 38,302,489 bytes, SHA-256 `01cca02b7d2d5168bbc35dd6f873497d7688bf37484b1c8c5dbdc1f37b34c385`. V7/V8/V8.1 packages, tooling and ZIPs remain untouched; production source hashes are unchanged.

### How to open the package (plain steps)

1. Extract the entire ZIP once (for example to a new folder on the Desktop). Do not run it from inside the ZIP.
2. Open `START HERE.html` in desktop Chrome or Edge. The game runs offline from double-clicked files; no server or install is needed.
3. Use Designs (or Alt+G) in the preview to switch between the Foundation theme and National screens A/B. The original national view stays the default in every preset.
4. Pick a look and start a career as usual; saves use the separate `federalis.compare12` preview slot and do not touch normal saves or earlier preview slots.

## Limitations (stated plainly)

- All browser, contrast, zoom, keyboard and performance measurements are author-collected on one Windows machine with fixture states; they are not independent measurements.
- **Assistive-technology screen-reader testing (NVDA/JAWS/VoiceOver) was not available and was not run**; keyboard operation, focus-visible indicators and axe automated checks are reported instead.
- **RSS/working-set memory was not measured**; only timing, DOM node counts, decode failures and state purity are recorded.
- Hosted CI results were not awaited at authoring time; local focused tests, `audit-m16` and shard verification are reported.
- Hosted GitHub checks, owner visual acceptance and production merge remain owner actions. No merge, release approval or production security clearance is claimed.
