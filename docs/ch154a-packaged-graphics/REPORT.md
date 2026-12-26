# CH154A — Packaged graphics recovery (Freebuff 1 / buff1)

- **Repository:** `QuanKing20/Republic`
- **Base:** `a1a85960f839a4b9c124e367f42297570e01427c` (`claude/integration-preview-1224`, #746)
- **Branch:** `freebuff/ch154a-packaged-graphics-1225`
- **Scope:** UI, rendering and CSS only. No save logic, simulation logic, `mind.js`, performance code, portraits, artwork or shared launcher/inventory files were changed. No new paid assets.
- **Draft PR:** opened against `claude/integration-preview-1224`; no production merge.

## What changed

| File | Change |
|---|---|
| `desktop-preview/src/chamber-ch67.js` | `mount()` now moves the single `.cp-laws` / `.cp-stories` overview out of `.ch67-orig` and places it after `.ch67-bar` inside the active `.ch67-ws`. The node is moved, not cloned; the existing `:scope > .ch67-ws` guard stops repeat mounts. |
| `desktop-preview/src/ch146-desktop-polish.css` | At ≤1360px the Ledger command bar column gap is 10px (was 5px), so the “Open your desk” decision button no longer almost touches the next-election label at 1280×720 / 125%. |
| `desktop-preview/src/ui4.css` | Removed text-clipping rules: Executive department names and head names wrap instead of ellipsis; Stories file-card titles wrap in full instead of a 2-line clamp; the Economy stacked-bar label wraps inside its segment at 125%. |
| `desktop-preview/src/pid75.css` | Compact People mode hides the decorative portrait strip along with the banner paint instead of leaving empty, top-clipped circles in the short header. Portraits remain in Leadership and the directory. |
| `candidate-qa/ch154a-packaged-graphics.cjs` | New launcher-level visual regression check. |
| `tests/ch154a-packaged-graphics.test.js` | Focused static guards for the mount, bar gap, clipping CSS and QA script. |
| `docs/ch154a-packaged-graphics/` | This report, before/after receipts and screenshots. |

## Fixed defects

### 1. Invisible Laws and Stories centerpieces in the packaged game (#820)
On the base, `cpInsert()` draws `.cp-laws` / `.cp-stories` into the original tab HTML; `chamber-ch67.js` then hides every original child in `.ch67-orig`, so both centerpieces were 0×0 and invisible while the packaged URL runs `ch67l=A&ch67s=B`.

After the fix, each overview is a direct visible child of the active `.ch67-ws`, with one DOM node and no copy in `.ch67-orig`. Laws keeps its search, row table and detail panel; Stories keeps its agenda cards and records. Navigating away and back twice, and re-rendering twice on Laws, leaves exactly one centerpiece.

| Config | Before (Laws / Stories) | After (Laws / Stories) |
|---|---|---|
| 1280×720 @100% | 0×0 in `.ch67-orig` | 1048×304.7 / 1048×151.3 |
| 1280×720 @125% (1024×576 CSS, DPR 1.25) | 0×0 in `.ch67-orig` | 916×537.4 / 916×151.3 |
| 1440×900 @100% | 0×0 in `.ch67-orig` | 1192×304.7 / 1192×188.2 |
| 1440×900 @125% (1152×720 CSS, DPR 1.25) | 0×0 in `.ch67-orig` | 920×304.7 / 920×151.3 |
| 1280×720, 125% text | 0×0 in `.ch67-orig` | 1048×342.3 / 1048×162.8 |
| 1440×900, 125% text | 0×0 in `.ch67-orig` | 1192×342.3 / 1192×222.7 |

### 2. “Open your desk” overlap at 1280×720 / 125%
- **Command bar (shell Ledger):** the decision button (`button.dec`, accessible name “open your desk”) had a 5px gap to the next-election label at ≤1360px because of the 5px bar gap. The gap is now 10px at 1280×720 (12px at 1440×900) in all six configs. The bar is a flex row below the scrolling `.shell > .main`, so its controls never cover content; the QA checks every pair of visible bar children for overlap and checks the bar starts at or below the content column bottom.
- **First-day Office button:** the inline “Open your desk” button in the first-day checklist (shown when an inbox matter is waiting) was checked with real text-node bounding boxes at all six configs: 0 overlaps with surrounding text, 0 span overflow, button 133.5×30.8px.

### 3. Desktop tab audit and clipping fixes
Every desktop tab (Office, Stories, People, Elections, Chamber, Draft, Laws, Executive, Courts, Justice, Nation, Economy, Energy, News, History) was opened in the real launcher at all six configs. Fixes from the audit:

- **Executive:** “Health and Human Services” was clipped by 38px at 1280×720. Department and head names now wrap.
- **Stories:** “Keystone Medical Group shops a 480-job plant” was cut by a 2-line clamp at 1440×900. File-card titles now show in full.
- **People:** compact mode hid the portrait images with a broad `img { display:none }` rule but left the 58px gold circles, showing six empty rings at 1280×720 and half-clipped rings at 1440×900. Compact mode now hides the decorative strip cleanly; the same portraits remain in Leadership and the directory.
- **Economy:** the stacked-bar label “Health & education” was clipped inside its 24% segment at 125% display/text scale (9–27px overflow); it now wraps inside the segment.
- **All tabs:** document horizontal overflow 0, main-column horizontal overflow 0, clipped direct text 0, broken visible images 0, page/console/HTTP errors 0 (with the local QA inventory copy described below). Contact sheets show all 15 tabs after the fixes at 1280×720 and 1440×900, 100% and 125%.

The visible Laws chart/status/newest-laws panel and Stories clock-card board now appear on the packaged CH67 variants, bringing both screens in line with the Chamber’s illustrated centerpieces.

## Automated checks and evidence

Run from the repository root:

```bash
NODE_PATH=<path-to-playwright-core> node candidate-qa/ch154a-packaged-graphics.cjs --out ch154a-packaged-graphics-shots
```

The script launches the real desktop launcher (via a temporary profile copy), drives a mid-career fixture (Ohio, Democrat, seed 45123, 8 quarters), audits all 15 tabs at six configs, and asserts:
- no page error, console error or HTTP ≥400 per config;
- no document or main-column horizontal overflow;
- no clipped direct text or broken visible images;
- every expected centerpiece is visible, positive size, single, in the active view, and not in `.ch67-orig`;
- Laws/Stories centerpieces survive navigation and repeated render with exactly one node;
- Laws search, table rows and detail panel and Stories cards/agenda remain present;
- command-bar children do not overlap; the `dec` gap is at least 8px; bar sits below the scrolling column;
- first-day “Open your desk” button has no text overlap or overflow;
- first Tab lands on a control with a `:focus-visible` ring;
- screenshots are written for every tab and config.

**Result on this branch:** PASS — 6 configs × 15 tabs, 0 runtime/console/HTTP errors, 0 failures (`receipt-after.json`).
**Same script on base `a1a85960f`:** FAIL — 144 failures, including 12 “still inside hidden .ch67-orig” checks, 12 “outside vertical viewport”, 12 navigation duplicate/lost checks, 6 re-render lost checks, 60 bar gap failures, 2 Executive clip failures and 4 Economy clip failures (`receipt-before.json`). Before run used the same script version before the later keyboard-focus check was added; the fixed tree was rerun with the focus check included.

Node tests: `node --test tests/ch154a-packaged-graphics.test.js tests/midcareer-1225.test.js tests/chamber-ch67-workspaces.test.js tests/chamber-ch70-desktop.test.js tests/people-short-window.test.js tests/executive-polish.test.js` → **59 pass, 0 fail, 2 skipped** (two existing Playwright tests skip because `playwright` is not installed in this checkout; the launcher QA above supplies browser coverage).

Evidence files:
- `receipt-after.json`, `receipt-before.json`
- `shots/after/` and `shots/before/`: 1280×720 @100% and @125% Laws/Stories, 1280×720 Executive/People, 1280×720 @125% Economy, 1280×720 125%-text Office first-day, plus 15-tab contact sheets for 1280×720 and 1440×900 at 100% and 125%.

## Remaining weaknesses and packaging dependency

1. **Shared runtime inventory/launcher pin is not edited here (owned by ChatGPT).** Base `a1a85960f` is missing five local resources referenced by the packaged preview:
   - `src/ch151-focus.css`, `src/ch151-focus.js`, `src/storylines.js` (restored separately by #852/#854 on another draft);
   - `assets/scenes/people-hall.webp`, `assets/scenes/situation-room.webp` (not covered by #852; the launcher returns 404 for them).

   The base launcher also validates inventory hashes, so the four edited source files in this branch (`chamber-ch67.js`, `ch146-desktop-polish.css`, `ui4.css`, `pid75.css`) must be re-pinned in `desktop-preview/tools/runtime-profile/{inventory.json,launch.cjs}` by the runtime owner before the package can run this branch directly. Local QA copied the profile to a temp directory, added the five entries, recomputed hashes from current files and ran the real launcher from that copy; no shared inventory or launcher file was changed. Until that repin lands, the actual packaged launcher on the integrated preview will still 404 the two scene paints and reject the edited source file hashes.

2. **Display-scale interpretation.** The four display-scaling configs use CSS viewport reduction plus `deviceScaleFactor: 1.25` (1280×720 → 1024×576 CSS; 1440×900 → 1152×720 CSS), matching the narrow desktop cases in CH146. Windows OS-level 125% scaling was not available in headless Chrome; two extra configs cover `ts=125` text scaling. Other interface-scale (`ST.sc`) combinations and 200% browser zoom were not exhaustively re-audited in this pass.

3. **Audit depth.** All tabs were checked by automated geometry/content/error assertions and the 15-tab contact sheets; individual scroll depths, secondary dialogs and every interactive tab flow were not manually reviewed. Keyboard focus was checked for the first Tab stop per config and existing focus CSS was preserved, but full per-tab keyboard walks were not repeated (the existing Playwright focus tests skip in this environment without the `playwright` package).

4. **People compact header:** the decorative portrait strip is now intentionally hidden at compact heights to remove the broken rings; if the strip should remain visible in compact mode, the header needs a taller compact variant in a follow-up.
