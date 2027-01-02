# CHAMBER 51 — V8.4.1 accessibility closure and V8.4 visual review readiness

**Internal incremental review package. No production merge, owner acceptance, production security clearance, release approval or spending.** Branch `freebuff/chamber-v84-accessibility-closure-1217` starts from exact base `08f66e3f02497f8b4f6b5b552387d9db3cb3c309` (CH47 V8.4 head). It adds one separate V8.4.1 comparison package over V8.4 and leaves production `src/`, `index.html`, `natview.*`, approved art, the original national default, unique Legislature guidance, and V7/V8/V8.1/V8.2/V8.3/V8.4 tooling and ZIPs untouched (`src/natview.js` `3adbc395…`, `src/natview.css` `9014e9a9…`).

## What changed

`tools/qa/comparison-v8_4_1/` is a copy of the V8.4 CH47 tooling with schema `federalis-graphics-comparison-v8_4_1`, root `dist/ChamberV841/Game`, name `Chamber Consolidated V8.4.1`. The five transferred overlays (`chamber-ch40.css/js`, `chamber-ch42.css`, `chamber-ch42-info.css`, `chamber-ch42.js`) and the CH43 chart files are carried byte-exact with the same hashes. One new overlay script is added and loaded last, after `chamber-ch42.js`:

| Overlay | SHA-256 | Role |
| --- | --- | --- |
| `chamber-v84-a11y.js` | `1a812ad8296d6735b54c7e446087942b200f824d2559a242d52543bb34caffca` | Post-render DOM/attribute only: sets `tabindex="0"` (and `data-a11y-scroll="1"`) on a genuinely scrollable region that has no focusable content, and removes it when the region no longer scrolls. No `rnd()`, no `Math.random`, no `G`/`NG` writes, no `innerHTML`, no new art. |

- **Default off:** no switch is needed or added. `?ch42=A|B|off`, `?ch42i=R` and `?ch40=A|B|off` behave exactly as in V8.4.
- **Baseline defect reproduced:** V8.4 default-off creator, portrait selected, 1440×900 at 200% emulation (720×450 CSS px, deviceScaleFactor 2): axe `scrollable-region-focusable:1` on `#pv` (the preview pane scrolls, 553 > 526 px, and has no focusable content). CH47 recorded two rows because its "Portrait-unselected" capture was taken after selecting a portrait; the truly unselected state passes in both builds.
- **Candidate fix:** the same state has 0 axe violations; `#pv` has `tabindex="0"` only while it scrolls. At 1280×720 unselected and at 1440×900 unselected there is no `tabindex` and no extra tab stop. At 1280×720 selected the pane scrolls (673 > 662), gets `tabindex="0"`, shows the existing focus ring, and PageDown scrolls it (0 → 11 px); at 1440×900@200% PageDown scrolls 0 → 27 px.
- **Visual design preserved:** decoded-pixel comparison of baseline V8.4 vs candidate V8.4.1 creator screenshots at 1280×720, 1440×900, 1920×1080 and 2560×1600 for off, A and B is identical in 12/12 pairs (0 differing pixels, max delta 0). No default art change.

## Evidence

All browser evidence is author-collected with Playwright Chromium on one Windows machine using fixture states and one seed. Raw files are in `docs/chamber-v841/`.

| Check | Result | Details |
| --- | --- | --- |
| Focused Node suite (`chamber-v7`, `chamber-v8`, `chamber-v82-coherence`, `chamber-v83-charts-a11y`, `chamber-v84-creator-integration`, `chamber-v841-accessibility-closure`, `chamber-playability-1217`, `chamber-foundation`, `natview`, `natview-v8-a11y`, `natview-hardening`) | **63 pass, 0 fail, 9 skipped** | 72 tests; includes 5 new CH51 contract tests (package separation, byte-exact overlays, overlay purity, metadata/START HERE, production untouched) |
| `node tools/ci/shard.js verify --of=4` | pass | 239 files, each in exactly one shard |
| `docs/chamber-v841/a11y.json` | **0 failures, 0 errors** | Creator candidate 126 rows (off/A/B × 4 desktop sizes + 2 zoom emulations × 7 stages), creator baseline 105 rows, keyboard 2 rows, in-game screens 36 rows (citizen/office × Office, Laws, Draft, People, Stories × 6 sizes), modals 36 rows (Settings, Load career, Save/Load drawer, Profile drawer, Guide drawer, Designs dialog × 6 sizes), accessibility tree 2 rows. Baseline defect recorded separately (1 row) |
| Creator axe | 0 fresh violations in 126 candidate rows | Baseline: 1 `scrollable-region-focusable` row at 1440×900@200% off; candidate: 0. A/B unchanged |
| In-game screens axe | 0 fresh violations in 36 rows | Inherited `.dec` shell label mismatch recorded separately; identical in baseline and candidate |
| Keyboard reachability | 0 failures | Creator default off/A/B: 14 stops at 1280×720 and 1440×900@200%, 0 missing focus rings, 0 offscreen; `#pv` keyboard scroll verified; Drafting title input reachable, ring visible, typed text accepted; Settings range changes with ArrowRight (100 → 105); Save/Load, Profile and Guide drawers move focus inside, keep Tab inside, close on Escape; Designs dialog keeps Tab inside and closes on Escape (`.open` false) |
| Real browser zoom `docs/chamber-v841/real-zoom.json` | **36 rows, 0 failures, 0 axe violations, 0 errors** | Headed Chromium with `chrome.tabs.setZoom` (local MV3 helper): 4 desktop sizes × 125/150/200% × Portrait/Identity/Review, default off. `#pv` gets `tabindex="0"` only when it scrolls; no overflow or clipped controls |
| Contact sheet `docs/chamber-v841/contact-sheet.jpg` | 913,590 bytes, 31 captures | Labeled side-by-side owner-choice sheet: default off, A, B, Office R, People R, Stories R, and the 200% default-off `#pv` focus state; 1440×900 unless stated |
| Accessibility tree (programmatic) | 2 snapshots | Chromium CDP `Accessibility.getFullAXTree`: creator default off shows complementary "Candidate preview" (177 nodes); Settings shows headings and 10 controls (204 nodes). This is a programmatic tree check, not human AT |
| V8.4.1 ZIP | see below | Separate single ZIP, manifest, fresh-extraction verification |

## Baseline vs candidate defects

| Defect | Baseline V8.4 | Candidate V8.4.1 | Status |
| --- | --- | --- | --- |
| Default-off creator `#pv` scrollable-region-focusable at 1440×900@200% (selected portrait) | 1 axe violation | 0 violations; `tabindex="0"` only while scrollable | **Fixed** in V8.4.1 |
| Extra tab stop when preview does not scroll | none | none (no `tabindex` at 1280×720 or 1440×900 unselected) | Preserved |
| Default/A/B creator pixels | reference | identical 12/12 pairs | Preserved |
| Inherited shell `button.dec` label-content-name-mismatch | present on game screens | present on game screens | **Remaining** (production shell, outside CH51 scope) |
| Inherited Designs dialog preset button contrast 1.37:1 (`button[value="dusk"]`, `button[value="original"]`, `#prev-import-btn`) | present | present | **Remaining** (approved design, outside CH51 scope) |
| Human screen-reader session (Windows Narrator / NVDA) | not run | not run | **Remaining** (Narrator.exe is installed but no speech capture or manual AT session was performed) |
| Firefox, Safari, macOS VoiceOver | not tested | not tested | **Remaining** |

## ZIP

- **V8.4.1 ZIP:** `dist/Federalis-Chamber-V8.4.1-1217.zip` — 39,658,945 bytes, SHA-256 `9f604565437d590733ee4f9684449a65046f1efe968fa50a8d1877a60185fa03`, manifest revision `0d8c0848dd53b40a151dd2c652e2b3b45f61decd` (commit at which `bundle.py` built the ZIP; a later commit only fixes verification tooling and docs, not payload files), 802 entries. Fresh extraction with Python `zipfile` to `D:\Documents\Federalis\Freebuff-PoliticalIntelligence\qa-report\ch51\extract-V841`; `node tools/qa/comparison-v8_4_1/verify.cjs <extract>` passed **801 payload hashes**, 170 screenshot images, manifest schema and pins (including #326 `12e99171`, #321 `5b492b05`, #325 absent), Opening C lock, V7/V6/V5 preservation, CH19/CH22 national screens, CH27 playability and visible legislative guidance, shell/Executive hierarchy/People/Courts/Stories/Laws/Drafting and refinement interactions, CH43 corrections, CH47 creator/info overlays and CH51 default-creator scroll focus (no extra tab stop when the preview does not scroll).
- **V8.4 ZIP preserved unchanged:** `..\chamber-v84-creator-integration\dist\Federalis-Chamber-V8.4-1217.zip`, 39,655,398 bytes, SHA-256 `a0987ff3ff2db9a29798400811234a64c56b982548232fe5d76f4e3b0bfe6be2`. V8.3 and earlier packages/ZIPs remain untouched.

## How to open the package (plain steps)

1. Extract the entire ZIP once into a new folder (for example on the Desktop). Do not run it from inside the ZIP.
2. Open `START HERE.html` in desktop Chrome or Edge. The game runs offline by double-clicking files; no server or install is needed.
3. Use the V8.4 cards to preview Creator A, Creator B, Office R and People R. Inside the game, `?ch42=A|B|off` or Alt+Shift+C switches the creator, `?ch42i=R` switches the R information candidate (which turns on CH40 A), and `?ch40=A|B|off` or Alt+Shift+K switches CH40.
4. Pick a look and start a career as usual. The package saves in its separate `federalis.compare12.*` preview namespace and does not touch normal saves or earlier preview slots.

## Limitations (stated plainly)

- All browser, axe, zoom, keyboard and tree results are author-collected on one Windows machine with fixture states and one seed; they are not independent measurements.
- **Human assistive-technology testing was not run.** Windows Narrator is installed but was not driven and no speech was captured; NVDA/JAWS/VoiceOver were not available. Keyboard operation, focus rings, axe automated checks and CDP accessibility-tree snapshots are reported instead.
- 200% emulation uses a 720×450 CSS-pixel viewport at deviceScaleFactor 2 (1440×900@200%) and 640×360@2 (1280×720@200%); the separate real-zoom script uses actual Chromium page zoom.
- Firefox and Safari were not tested. Creator captures cover the default C Chamber presenter; `?look=original` keeps the original `.wz` wizard.
- Text over photographs is not covered by programmatic color-contrast checks.
- Hosted CI checks were not awaited at authoring time; local focused tests, shard verification, axe/keyboard/zoom evidence and fresh-extraction verification are reported.
- Internal incremental review package only: **no production merge, no release marker, no owner acceptance and no production security clearance**. V7, V8, V8.1, V8.2, V8.3 and V8.4 packages and ZIPs are preserved unchanged.
