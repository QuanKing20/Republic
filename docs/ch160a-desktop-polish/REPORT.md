# CH160A — Desktop graphics and interaction polish

Base: `a98df5a13c7af0a8fed6e349e04953ac7a256fcc` (head of `origin/chatgpt/ch158-executive-full-qa-1225`).
Branch: `freebuff/ch160a-desktop-polish-1225`.
Scope: presentation and disclosure layout only. No save schema, game state, handlers, assets, shared runtime inventory or launcher were changed. No new portraits, paid services or mobile work.

## Confirmed defects and implemented fixes

All items below were reproduced on the base commit before the change and re-checked after it with the same packaged QA (real launcher via a temporary profile copy).

1. **Justice: five-stage centrepiece split and overlapped across the CH59 report columns.**
   The CH59 Justice report uses CSS columns. Without `column-span`, the roadmap row was `1014px` wide inside the `515px` first column at 1280×720; the five `.cpj-s` stages were `613px` wide each and overlapped, and the overflow text was sliced in the second column. At 1440×900 the row was `1158px` inside `587px`.
   Fix: `.economic-report > .cp-justice { column-span: all; break-inside: avoid }` and `flex-wrap: nowrap` for `.cpj-row` (wrap only ≤1100px). After: `1014px` row in `1014px` content width, five non-overlapping stages in one row at 1280/1440; 3 rows at 1024 CSS and 200% zoom.

2. **People: empty gold rings in the header.**
   CH80 hid every image in the People header (`.people-strip img`), leaving six empty rings at 1280×720 and four at 1024 CSS.
   Fix: restore `.people-strip img` under `html[data-ch80="1"]`, restore 50px circles, hide the strip below 900px CSS so it cannot cover the title. After: `6/6` portraits shown at 1280 and 1440, `4/4` at 125% scaling (two intentionally hidden by existing narrow rule), strip hidden at 200% zoom.

3. **Elections: active campaign pushed off the first screen and a ~6,000px page.**
   With a live campaign, the ten-year road-ahead card (`cp-road`) was prepended above the race view: campaign board top `855px`, roadmap top `79px`. The campaign headquarters staff hiring panel sat inside the duplicated campaign file, and the 2028 electoral-college map rendered at `1006px` wide.
   Fix: while a race is active, `cpInsert()` keeps the roadmap below the campaign board and before the campaign file; staff hiring (`rk-hq`) is visible above the file; the reference panels are a collapsed `<details class="rk-file">` that opens to the same content; the past-election map is capped at `360px`. Gameplay handlers and data are untouched.
   After: campaign board top `325px`, roadmap top `2598px` at 1280×720; staff visible; page height `6235 → 3296px` at 1280×720, `4576 → 3191px` at 1440×900, `8133 → 4653px` at 200% zoom. The campaign file opens with approval, records and map intact.

4. **Elections: horizontal overflow at 200% browser zoom.**
   At 640×360 CSS the race view produced `222px` main-column overflow (layout A), also `222px` for B/C and `482px` for Original. The roadmap table and flex children kept their minimum width.
   Fix: constrain `.rkv` and its children (`min-width:0; max-width:100%`), wrap the roadmap header, shrink the map, and let the roadmap table scroll inside its card at ≤900px.
   After: `0px` overflow at every scroll depth in all five configurations, and `0px` in variants B, C and Original at 100% and 200% zoom.

5. **200% zoom: removing the `ui4.css` min-width gate.**
   `ui4.css` was linked with `media="(min-width:1000px)"`, so at 200% zoom on a 1280px window (640 CSS px) all centrepiece styling disappeared: Office showed a raw bulleted timeline, Elections lost its card layout, and the page overflowed.
   Fix: removed the `media` attribute so the same desktop stylesheet applies at zoom. After: all 15 tabs pass at 200% zoom with `0px` horizontal overflow; Office career timeline keeps its styled flex cards.

6. **Office: career timeline at 200% zoom.**
   Fix: ≤900px the timeline wraps `li` items at 46% width and wraps long text. Verified on the Office 200% screenshot and 0 clipped text.

7. **Economy: stacked-bar labels and rank names at 200% zoom.**
   The Economy stacked bar clipped segment labels (`Health & education`, `Trade & logistics`, `Professional & tech`, `Manufacturing`, `Hospitality & services`) and the rank list ellipsized the same names at 640px CSS.
   Fix: ≤900px stack bar segments as full-width labelled rows (pseudo-element uses the existing `title` text for small shares; the chart keeps its full `aria-label`), and let rank names wrap instead of ellipsis. After: 0 clipped text on Economy at 200% zoom.

## Inspected without further code changes

- **Press** (`News` key): Print, Broadcast and Original modes; "Poll Watch" Overview, Poll archive and Detailed analysis all render with content, tables/charts, no overflow, no clipped text and no runtime errors in all five configurations. Screenshots included for Broadcast, Print, Poll Watch overview/archive/detail.
- **Polls** are checked through the Press Poll Watch subpanels (above).
- **Nation**: two-column `.nv-grid` bottom imbalance was inspected; the blank left area below the map is about 350px at the end of a 1,750px page and comes from the taller right dossier. Left unchanged to avoid re-ordering gameplay panels.
- **Modals/drawers**: Help guide, Designs dialog, in-game menu drawer and main menu (opening screen) all fit the viewport and close with Escape in all five configurations, including 200% zoom.
- **Keyboard**: first Tab lands on a visible `:focus-visible` ring on all 15 tabs in every configuration; a 10-stop walk at 1280×720 (100%, 125%) and 200% zoom found no off-screen or unringed stops, no focus traps.
- **Scroll depth**: every tab was scrolled through every viewport step at every configuration (up to 57 steps at 200% zoom) with no horizontal overflow, clipped text or broken visible images.
- **CH67 workspace guards**: Laws/Stories keep one centrepiece inside `.ch67-ws`, none in `.ch67-orig`.
- Remaining tabs (Chamber, Draft, Laws, Executive, Courts, Nation, Economy, Energy, History, Stories, Office) passed the same checks; no other confirmed visual defects were found in this pass.

## Evidence and measurements

Receipts: `receipts/ch160a-qa-before.json`, `receipts/ch160a-qa-after.json`, `receipts/ch160a-perf-before.json`, `receipts/ch160a-perf-after.json`, `receipts/ch160a-qa-before-failures.log`.
Screenshots: `screenshots/before/`, `screenshots/after/` (key tabs at 1280×720, 125% scaling, 200% zoom, Elections campaign file opened, Poll Watch panels, Press modes, modal).

Packaged QA summary (`candidate-qa/ch160a-desktop-polish.cjs`):

| Check | Before | After |
| --- | --- | --- |
| Configurations × tabs | 5 × 15 | 5 × 15 |
| Runtime errors | 0 | 0 |
| Failed assertions | 47 | 0 |
| Elections page height (1280×720-100) | 6235px | 3296px |
| Elections page height (200% zoom) | 8133px | 4653px |
| Elections main overflow at 200% (A / B / C / Original) | 222 / 222 / 222 / 482px | 0 / 0 / 0 / 0px |
| People header portraits (1280×720-100) | 0 / 6 | 6 / 6 |
| Justice row width vs column (1280×720-100) | 1014px in 515px, stages overlap | 1014px in 1046px, no overlap |
| Elections past-election map (1280×720-100) | 1006px | ≤360px |
| Keyboard first-Tab ring, 10-stop walk | — | pass on all tabs (3 walk configs + first Tab in all 5) |
| Modals (Help/Designs/Menu/Main menu) fit + Escape | 4/4 fit+close | 4/4 fit+close |
| Clipped text / broken images / overflow across all scroll steps | People/Elections/Economy/Justice failures | 0 |

Render performance (`perf-ch160a.cjs`, 1280×720, 12 warm renders per tab, medians in ms, single run):

| Metric | Before | After | Note |
| --- | --- | --- | --- |
| Elections tab render median | 30.3 | 23.5 | ~22% lower with the collapsed campaign file (smaller DOM) |
| Justice tab render median | 16.0 | 15.3 | within run-to-run noise |
| Energy tab render median | 18.4 | 15.9 | noise; no code path changed for Energy |
| Office tab render median | 13.7 | 13.3 | noise |
| Rail click mean / max over 15 tabs | 16.89 / 40.1 | 16.40 / 38.8 | small sample; effectively neutral |
| Resources | 250 (75 css, 122 scripts, 712 DOM) | 250 (76 css, 122 scripts, 713 DOM) | one new stylesheet, one extra DOM node |
| Navigation DCL / load (single page) | 152 / 153 | 170 / 172 | single navigation sample; not a repeatable regression claim |

Only the Elections render reduction is attributable to the change (removed duplicated content until the file is opened). Other deltas are within noise and are not claimed as speedups.

## Tests run

- `node --test tests/ch160a-desktop-polish.test.js` — 7/7 pass (new static guards for CSS, JS, QA harness, and shared-inventory isolation).
- Combined run of the new test plus `tests/ch154a-packaged-graphics.test.js`, `tests/ch155-pack-checksum.test.js`, `tests/chamber-ch67-workspaces.test.js`, `tests/chamber-ch70-desktop.test.js`, `tests/desktop-design.test.js`, `tests/ch154-runtime-dependencies.test.js` — 38/38 pass. CH154A packaged graphics checks still pass 6 configs × 15 tabs (Chamber/Nation in that older harness still map to Office; the new CH160A harness uses the real keys).
- `tests/centerpiece4-1225.test.js`, `tests/chamber-v7.test.js`, `tests/chamber-v8.test.js`, `tests/elections-card-reveal.test.js` — 13 pass, 0 fail, 2 skipped in the local environment because `playwright` is not resolvable from the local test run; the CH160A packaged QA covers the same desktop focus behaviour with `playwright-core`.
- **Known failure requiring owner repin:** `tests/ch156-runtime-scene-catalog.test.js` test "committed launcher validates every catalog photo and both recovered resources" fails on this branch with `Missing or changed package file: index.html` (actual `4f397e6b…`, inventory expects `63a052a0…`). It passes on base. The shared inventory/launcher are owned by ChatGPT and were intentionally not edited; the inventory must be repinned for `index.html` and the new `src/ch160a-desktop-polish.css`. Local QA uses a temp profile copy for this reason.

## Limitations

- No Windows OS-level 125% display scaling was available; 125% was tested the same way as CH154A, by setting the CSS viewport to 1024×576 / 1152×720 with DPR 1.25. 200% zoom was tested at 640×360 CSS with DPR 2.
- Performance is a single-run sample on this machine, not a benchmark suite; only the Elections DOM reduction is claimed.
- No mobile or paid-service work; Buff 2's save and roster performance work was not touched.

## Reproduce

```bash
cd desktop-preview/..
NODE_PATH=<playwright-core/node_modules> node candidate-qa/ch160a-desktop-polish.cjs --out /tmp/ch160a-after --port 49395
node --test tests/ch160a-desktop-polish.test.js
# before receipt on the base commit:
node candidate-qa/ch160a-desktop-polish.cjs --root ../ch160a-base/desktop-preview --out /tmp/ch160a-before --port 49396
```
