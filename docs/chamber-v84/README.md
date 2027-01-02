# CHAMBER 47 — V8.4 creator and information overlay integration

**Internal incremental review package. No production merge, owner acceptance, production security clearance, release approval or spending.** Branch `freebuff/chamber-v84-creator-integration-1217` starts from exact base `a123fd90a5824280687cce33259e7b43e8d21651` (V8.3 CH43 head). It adds one separate V8.4 comparison package over V8.3 and leaves production `src/`, `index.html`, `natview.*`, approved assets, the original national default, the unique Legislature guidance and prior V7/V8/V8.1/V8.2/V8.3 tooling and ZIPs untouched (`src/natview.js` `3adbc395…`, `src/natview.css` `9014e9a9…`).

## Integrated overlays

The V8.4 comparison package (`tools/qa/comparison-v8_4/`, schema `federalis-graphics-comparison-v8_4`, root `dist/ChamberV84/Game`, name `Chamber Consolidated V8.4`) is a copy of the V8.3 CH43 tooling plus the exact #326 CH42 creator and R information overlays and the exact #321 CH40 dependency. **#325 is not imported or referenced.** No production source file is edited.

| Overlay | Source | SHA-256 (payload copied byte-exact) |
| --- | --- | --- |
| CH40 dependency CSS | #321 `5b492b051a0186652116c2f6241fb549647ca990`, `tools/qa/comparison-ch40/ch40.css` | `c71ada13f7ec613de1b91f559c47748144908440a03de83a7166c3d79e4bdf0d` |
| CH40 dependency JS | same commit, `tools/qa/comparison-ch40/ch40.js` | `c576fde6215bd99859487b00e23e2f3eb338357c763fadb7e5eb105369c6971e` |
| CH42 creator CSS | #326 `12e991719b05b218d92ed6592dfe80b1caf5f23f`, `tools/qa/comparison-ch42/ch42.css` | `af4ea34a73945e0dc1285ab1bd0cc028edbccf0575ad921e52060e5b924f9d28` |
| CH42 R information CSS | same commit, `tools/qa/comparison-ch42/info.css` | `79595f86dd918e6a9a8a5dfbff1ef7955af2a2ff38f05ecadc8c64359a5a11cf` |
| CH42 creator/R JS | same commit, `tools/qa/comparison-ch42/ch42.js` | `b4fb447156d798fd2a912dea9ff6df32faf38ec3afc0a61bdb000dd7f8733b39` |

CSS order: `… chamber-office-national, chamber-v83-charts, chamber-ch40, chamber-ch42, chamber-ch42-info, preview, comparison-v8`. JS order: `… chamber-office-national, chamber-v83-charts, chamber-ch40, chamber-ch42, main.js`. The V8.3 CH43 files are carried unchanged (CSS `43980e17…`, JS `aff6429e…`).

- **Default off:** with no switch set, the package is the exact V8.3 presentation. Creator default-off captures are pixel-equal to the V8.3 package captures at all four desktop sizes; information default-off DOM matches the V8.3 baseline in all 24 rows.
- **Creator (`?ch42=A|B|off`, Alt+Shift+C cycles off → A → B → off):** A · Casting desk (candidate file checklist beside the form, aging strip in the Identity step), B · Studio strip (full-width form, one-line candidate bar, large gallery). Both show the aging strip only on the Identity step, keep every fact and handler, use the same painted portraits, and remove the Review dossier overlap (dossier columns `2`, `overflow: visible`, verified at all four sizes). The overlay applies to the default C Chamber presenter; `?look=original` still opens the original `.wz` wizard, and the START HERE links use the plain creator queries.
- **R information (`?ch42i=R`, builds on CH40 A; `?ch40=A|B|off`, Alt+Shift+K):** Office press echo returns in a closed fold (`Press echo · N headlines`, nothing removed), the district sentence returns where the overlay applies, People keeps the relationship legend/counts and person background, and Stories names every outlet.
- **Preserved V8.3 behavior:** original national default, unique legislative guidance, Opening C lock, CH43 chart/accessibility corrections, themes, shells and lanes are checked in `compare.cjs` and the extracted ZIP `verify.cjs`.

## Evidence

All browser evidence is author-collected with Playwright Chromium on one Windows machine using fixture states and one seed. Raw files are in `docs/chamber-v84/`.

| Check | Result | Details |
| --- | --- | --- |
| Focused Node suite (`chamber-v7`, `chamber-v8`, `chamber-v82-coherence`, `chamber-v83-charts-a11y`, `chamber-v84-creator-integration`, `chamber-playability-1217`, `chamber-foundation`, `natview`, `natview-v8-a11y`, `natview-hardening`) | **67 pass, 0 fail** | Includes 5 V8.4 contract tests (pins, hashes, default-off, no #325, START HERE queries, extracted verification coverage) |
| `node tools/audit-m16.js` | clean | `DEFECTS: none`, `OVERFLOW: none` |
| `node tools/ci/shard.js verify --of=4` | pass | 238 files, each in exactly one shard |
| Matched comparison `docs/chamber-v84/compare.json` | **160 shots, 0 failures, 0 errors** | 112 creator captures (4 builds × 7 stages × 4 desktop sizes: V8.3-off, V8.4-off, V8.4-A, V8.4-B) and 48 information captures (V8.3 baseline and V8.4-R × citizen/office × Office/People/Stories × 4 sizes). Default-off creator pixels equal in 4/4 sizes; default-off info `matchesBase` in 24/24; creator A/B candidate-file, Identity-only aging strip and Review columns pass 8/8; R info retains every baseline line (`missingFromDom` 0 in 24/24) with overflow 0 |
| Audit `docs/chamber-v84/audit.json` | **0 failures, 0 errors** | Creator 126 rows (off/A/B × desktop + zoom emulation × 7 stages), functional 18 rows, info 72 rows, finish/save 3 rows, platform chips 8 rows, contrast 160 samples. Two inherited baseline rows are recorded separately (see below), not counted as failures |
| Contrast `docs/chamber-v84/audit.json` | 160 samples, minimum **11.75:1** (maximum 13.81:1), 0 failures | Computed from solid computed foreground/background colors for new overlay text; text over photographs is not verified |
| Keyboard/focus `docs/chamber-v84/keyboard.json` | 4 sizes, **0 failures** | Creator A/B: 13 focus stops, 0 without a visible focus indicator, 0 offscreen; Enter selects a portrait and enables Next; Alt+Shift+C from A gives B and from B gives off; six R info screens (citizen/office × Office/People/Stories) have no missing focus ring or offscreen stop. Captures: `docs/chamber-v84/keyboard/1440-creator-A-portrait-focus.jpg`, `docs/chamber-v84/keyboard/1440-office-press-fold-open.jpg` |
| CH43 regression keyboard `docs/chamber-v84/a11y-keyboard-ch43.json` | 4 sizes, **0 failures, 0 axe violations** | 353/353 focusable controls show focus-visible per size; 5 closed platform chips skipped as inherited; rank-strip, Energy tabs and History timeline keyboard journeys pass |
| CH47 real browser zoom `docs/chamber-v84/real-zoom.json` | **120 rows, 0 failures, 0 errors** | Headed Chromium with `chrome.tabs.setZoom` (local MV3 helper): 4 sizes × 125/150/200% × creator A/B stages and R info screens; 0 clipped controls, 0 sideways overflow, 0 stage mutation; **40 axe scans at 200%, 0 violations** |
| CH43 regression real browser zoom `docs/chamber-v84/real-zoom-ch43.json` | **84 rows, 0 failures, 0 errors** | 4 sizes × 125/150/200% × original Elections/Legislature/News and foundation Office/State/Energy/History; **28 axe scans at 200%, 0 violations**; unique Legislature guidance remains visible |
| Save/path compatibility `docs/chamber-v84/audit.json` | 3/3 pass | In each creator variant (off/A/B), save slot A writes, `ld("A")` restores the same name and portrait look, the page reloads, and loading slot A again restores the same name and portrait look. The package uses the separate `federalis.compare12.*` preview namespace, leaving normal saves and earlier preview namespaces untouched |
| Fresh extraction verification | pass | See ZIP section below |

## Platform chips (investigated)

The five Office platform chips are real `<button class="s plat-chip">` controls inside a closed `<details class="office-platform">`. They have non-zero layout rects, but native `<details>` behavior prevents focus while the disclosure is closed: before opening, all five refuse focus at every tested size and both starting states (8 rows). After opening the disclosure, all five accept focus and show a visible focus ring. No production source or overlay change was made for this native disclosure behavior. Screen-reader testing was not available.

## Inherited baseline finding

Under `?ch42=off` at 1440×900 with 200% zoom emulation, the two Portrait creator stages (unselected and selected) produce `scrollable-region-focusable:1` on `#pv` (2 rows). This is inherited V8.3 baseline behavior: when the preview panel scrolls, it has no keyboard-focusable region. The A and B overlays add `tabIndex=0` conditionally when `#pv` scrolls, and have 0 axe violations in the tested matrix. The off rows are recorded as `inheritedBaseline` in `audit.json` and are not counted as V8.4 failures.

## V8.4 ZIP (fresh extraction verified)

- **Absolute path:** `D:\Documents\Federalis\Federalis-worktrees\chamber-v84-creator-integration\dist\Federalis-Chamber-V8.4-1217.zip`
- **Bytes:** 39,655,398
- **SHA-256:** `a0987ff3ff2db9a29798400811234a64c56b982548232fe5d76f4e3b0bfe6be2`
- **Entries:** 801 (top-level `Game/`, `Screens/`, `SOURCES.json`, `START HERE.html`, `READ ME.txt`, `MANIFEST.json`; no nested ZIP)
- **Package manifest revision:** `b440d6eb09a516d827931b0f24efff3bda9fa6e1` (commit at which `bundle.py` built the ZIP; a later commit only updates documentation and verification tooling, not payload files)
- **Fresh extraction:** extracted with Python `zipfile` to `D:\Documents\Federalis\Freebuff-PoliticalIntelligence\qa-report\ch47\extract-V84`; `node tools/qa/comparison-v8_4/verify.cjs <extract>` passed **800 payload hashes**, 170 screenshot images (162 inherited + 8 V8.4), manifest schema and pins (including #326 `12e99171` and #321 `5b492b05`, #325 absent), Opening C lock, V7/V6/V5 preservation, CH19/CH22 national screens, CH27 playability and visible legislative guidance, shell/Executive hierarchy/People/Courts/Stories/Laws/Drafting and refinement interactions, CH43 corrections, and CH47 default-off, creator A/B and R information assertions (including the Identity-only aging strip).
- **V8.3 ZIP preserved unchanged:** `..\chamber-v83-chart-accessibility\dist\Federalis-Chamber-V8.3-1217.zip`, 38,307,403 bytes, SHA-256 `c399a6944329dab024965bb485481d8e19a8549c5c1eb80c20e329eb87fef7e5`. V7/V8/V8.1/V8.2 packages, tooling and ZIPs remain untouched; production source hashes are unchanged.

## How to open the package (plain steps)

1. Extract the entire ZIP once into a new folder (for example on the Desktop). Do not run it from inside the ZIP.
2. Open `START HERE.html` in desktop Chrome or Edge. The game runs offline by double-clicking files; no server or install is needed.
3. Use the four V8.4 cards to preview Creator A, Creator B, Office R and People R. Inside the game, `?ch42=A|B|off` or Alt+Shift+C switches the creator, `?ch42i=R` switches the R information candidate (which turns on CH40 A), and `?ch40=A|B|off` or Alt+Shift+K switches CH40.
4. Pick a look and start a career as usual. The package saves in its separate `federalis.compare12.*` preview namespace and does not touch normal saves or earlier preview slots.

## Limitations (stated plainly)

- All browser, contrast, zoom, keyboard and audit results are author-collected on one Windows machine with fixture states and one seed; they are not independent measurements.
- **Assistive-technology screen-reader testing (NVDA/JAWS/VoiceOver) was not available and was not run**; keyboard operation, focus-visible indicators and axe automated checks are reported instead. Platform-chip screen-reader behavior is likewise unverified.
- Contrast samples cover new overlay text on solid computed backgrounds; text over photographs is not verified, and axe color-contrast may be incomplete over images.
- Firefox and Safari were not tested. Creator captures cover the default C Chamber presenter; `?look=original` intentionally keeps the original `.wz` wizard.
- No new performance benchmark was run for V8.4; no speedup is claimed. The V8.3 benchmark covers the preserved base and the added overlays are small CSS/JS files.
- Hosted CI checks were not awaited at authoring time; local focused tests, `audit-m16`, shard verification, matched comparison, audit, keyboard and real-zoom evidence are reported.
- Internal incremental review package only: **no production merge, no release marker, no owner acceptance and no production security clearance**. V7, V8, V8.1, V8.2 and V8.3 packages and ZIPs are preserved unchanged.
