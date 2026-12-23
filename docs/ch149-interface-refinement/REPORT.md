# CH149 — Desktop interface refinement (Freebuff 1)

- **Repository:** `QuanKing20/Republic`
- **Base:** `cdcc6398bcffa3f654b541c5768222a759f802dd` (CH148 checkpoint; includes CH146 desktop polish and career preview `5d39faa0`)
- **Branch:** `freebuff/ch149-interface-refinement` (draft PR; no merge, no self-approval)
- **Scope owned:** presentation CSS and interface tests only. No gameplay state, rules, saves, portraits, generated art, mobile layout or paid services were touched.

## What was done

1. **Audited every desktop tab** (Office, Stories, People, Elections, Legislature, Draft, Laws, Executive, Courts, Justice, State, Economy, Energy, News, History — all 15, plus Settings, Designs, Handbook, Save/Load, tooltips, rail, focus order) at 1280x720, 1440x900, 1920x1080 and 2560x1440 with 100% and 125% text (plus 125% interface scale at 1280x720 and 1440x900), at career start and with populated records.
2. **Fixed every proven defect** in a new last-loaded presentation stylesheet (`desktop-preview/src/ch149-interface-refinement.css`) and a presentation-only focus script (`desktop-preview/src/ch149-interface-refinement.js`). Gameplay scripts and state were not edited.
3. **Automated before/after verification** with `candidate-qa/ch149-interface-refinement.cjs`: each config opens the same fixture twice — "before" (CH149 stylesheet disabled and CH149 focus script skipped) and "after" (the build) — and compares geometry, keyboard behavior, parity, and screenshots. **1216 checks, 0 failures, 35 screenshots.**
4. **Re-ran the CH146 desktop regression** (`candidate-qa/ch146-desktop-ui.cjs`): PASS.

## Defects found and corrected

### 1. History report masthead rendered as an empty strip; "The world" showed a duplicate box
`chamber-ch59.css` hides every `.report-hero` child (`display:none !important`) and collapses the hero; `chamber-ch70.css` re-expands History's height to 88px, so the box was visible but empty. The title ("Personal political record" / "National almanac") and the reporting period existed in the DOM but were invisible. The world archive also carries a second `.ch59-dateline` box under the hero.

**Fix:** restore a compact History masthead (scene art, emblem, kicker, title, reporting period) matching Chamber mastheads, and hide the duplicate world dateline so the tab has one heading.

### 2. Courts had no page title
The same CH59 rule collapsed the Courts `.report-hero` to 0px and the screen had no dateline replacement. The DOM held "Judicial branch / U.S. Supreme Court (or the state court) / Q1 …".

**Fix:** the same compact masthead applies to Courts (federal and state views), using the existing `reportMastH()` markup and scene painting. Verified both "U.S. Supreme Court" and state view ("OH Supreme Court" in the fixture, from `CTN(0)`).

### 3. Keyboard focus left the Draft bill textarea clipped under the command bar
At 1280x720 with 125% text, tabbing to the Draft textarea showed only 39 of 180 px (top 630, bottom 810, `.main` ends at 669); at 100% text only 104 of 180 px. Cause: the scrolling column's `scroll-padding-block-end` was too small, so Chrome stopped scrolling once the top edge was visible.

**Fix:** `scroll-padding-block-end: 120px` on `.shell > .main`. Textarea is now fully visible at every tested config (e.g. 1280x720/125%: 180/180 at y 298–478; 1280x720/100%: 180/180 at y 298–478). The full keyboard walk confirms every focus stop stays above the bar.

### 4. People roster group buttons clipped at 2560x1440 with 125% text
At 2560x1440 the app fits the page with `body zoom: 1.333` (`--z`). The sticky People rail used `max-height: calc(100vh - 150px)` without the zoom, so it grew to 1130 CSS px inside a 1028 CSS px visible column. Tabbing to the last caucus group left it under the command bar (top 1346, bottom 1391 vs column bottom 1370) and it could not be scrolled into view.

**Fix:** inside the wide roster container query only (`@container roster-shell (min-width: 1161px)`), cap `.r80-rail` and `.r80-doss` at `calc(100vh / var(--z, 1) - 150px)`. Narrow stacked layouts keep their existing 35vh/55vh rule. The 52-stop People walk now has 0 bad stops at 2560x1440 (100% and 125% text).

### 5. Keyboard focus was dropped by in-screen actions and overlays
Measured on the base (before) build and fixed by the focus script (no game state, save data, RNG or content is read or changed):

| Action | Base | After |
|---|---|---|
| History → Voting record → **Show more** (Enter) | focus falls to `BODY` (25→50 rows) | focus moves to the new **Show more** button (within `#vrl`, ring, in viewport) |
| **Show more** when all votes are shown (50→60) | focus falls to `BODY` | focus moves to the last `.vr` row (`tabindex="-1"`, visible 2px outline, in viewport) |
| **Open the Chamber** from History / Office (Enter) | screen changes, focus falls to `BODY` | screen changes to Legislature, focus moves to `#main-content`, scroll reset to 0 |
| **Guide** button (top bar) → close (Esc) | focus falls to `BODY` | focus returns to the Guide button |
| Rail **How to Play** → close (Esc) | focus falls to `BODY` | focus returns to the rail "How to play" button |
| **H** opens the guide → close (Esc) | (rail button already restored by render) | focus returns to the control that had focus (rail button) |
| Rail **Settings** → Esc | focus falls to `BODY` | focus returns to rail "Settings" |
| Rail **Save and Load** → Esc | (rail button already restored by render) | focus returns to rail "Save and load" |
| Rail **Designs** → Esc | native `<dialog>` restores | focus returns to rail "Designs" |

Also unchanged/verified in both builds: rail Office/People/History navigation keeps focus on the rail button with the screen change; Earlier outcomes toggles with Enter/Space and keeps focus on the summary; Search (`#vq`) filters in place without losing focus; Filter (`#vt`) narrows to "No matching votes"; Clear returns focus to `#vq` and restores 25 rows. Focus ring for the restored last vote row is the only new focus indicator rule (`.vr:focus-visible`).

## Measurements (from `receipt.json`)

Report masthead heights (px) and visible Draft textarea (visible/total px); `tabs` = tabs passing overflow, clipped-text and heading checks out of 15:

| Config | History hero before | History hero after | Courts hero before | Courts hero after | Draft before | Draft after | Tabs |
|---|---|---|---|---|---|---|---|
| 1280x720-sc100-ts100 | 88 (empty) | 75.5 | 0 (no title) | 75.5 | 104/180 | 180/180 | 15/15 |
| 1280x720-sc100-ts125 | 88 (empty) | 93.4 | 0 (no title) | 93.4 | 39/180 | 180/180 | 15/15 |
| 1440x900-sc100-ts100 | 88 (empty) | 75.5 | 0 (no title) | 75.5 | 225/225 | 225/225 | 15/15 |
| 1440x900-sc100-ts125 | 88 (empty) | 93.4 | 0 (no title) | 93.4 | 225/225 | 225/225 | 15/15 |
| 1920x1080-sc100-ts100 | 88 (empty) | 75.5 | 0 (no title) | 75.5 | 260/260 | 260/260 | 15/15 |
| 1920x1080-sc100-ts125 | 88 (empty) | 93.4 | 0 (no title) | 93.4 | 260/260 | 260/260 | 15/15 |
| 2560x1440-sc100-ts100 | 117.3 (empty) | 100 | 0 (no title) | 100 | 347/347 | 347/347 | 15/15 |
| 2560x1440-sc100-ts125 | 117.3 (empty) | 123.9 | 0 (no title) | 123.9 | 347/347 | 347/347 | 15/15 |
| 1280x720-sc125-ts125 | 110 (empty) | 116.3 | 0 (no title) | 116.3 | 225/225 | 225/225 | 15/15 |
| 1440x900-sc125-ts125 | 110 (empty) | 116.3 | 0 (no title) | 116.3 | 281/281 | 281/281 | 15/15 |

- **All 15 tabs at all 10 configs (after):** 0 horizontal overflow (document, `.main`, `main.view`), 0 clipped text elements, a visible screen heading on every tab.
- **Masthead checks (after):** title + kicker ("Republic archives" / "Judicial branch") + reporting period + emblem (44–59 px) + loaded scene painting (naturalWidth > 0); no hero overflow; title and period inside the hero bounds.
- **Full keyboard walk (after), 279 stops per walked config** — 1280x720 ts125, 1280x720 sc125 ts125, 2560x1440 ts125 — every stop has a visible ring, is fully inside the scrolling column and above the command bar: 0 bad stops. Per-tab stops at 1280x720 ts125: Office 19, Stories 4, People 52, Elections 13, Legislature 29, Draft 16, Laws 2, Executive 17, Courts 14, Justice 11, State 60, Economy 4, Energy 4, News 20, History 14.
- **Tooltips (after):** focus on a `[data-t]` control shows `#tip` clamped inside the viewport at every config; blur hides it.
- **Dialogs/drawers (after):** Designs `<dialog>` opens inside the viewport with focus inside and Escape closes it; Settings pane fits the viewport and scrolls internally without horizontal overflow; Handbook drawer fits the viewport.
- **Presentation parity:** before vs after save text hash/length, RNG state, per-tab view text hash/length and visible control counts are identical in all 10 configs, both at start and after all interactions.

## Files changed

| File | Change |
|---|---|
| `desktop-preview/src/ch149-interface-refinement.css` | New presentation CSS (mastheads, focus clearance, People sticky rail cap, vote-row focus ring). Loaded last. |
| `desktop-preview/src/ch149-interface-refinement.js` | New presentation-only focus continuity script (Show more, in-view links, Guide/menu focus return). No game state or RNG use. |
| `desktop-preview/index.html` | Links the new CSS (after CH146) and JS (last script). |
| `desktop-preview/tools/runtime-profile/inventory.json` | Adds the two files, updates `index.html` hash (2086 entries). |
| `desktop-preview/tools/runtime-profile/launch.cjs` | Updates `INVENTORY_SHA`. |
| `candidate-qa/ch149-interface-refinement.cjs` | New before/after interface verifier (10 configs, receipt + screenshots). |
| `candidate-qa/verify-ch149.cjs` | New pin/receipt verifier. |
| `docs/ch149-interface-refinement/REPORT.md`, `SHA256SUMS.txt`, `receipt.json`, `shots/before/*`, `shots/after/*` | Evidence. |

Package pins:

- `inventory.json`: `8b867dd28e52d7fc07864f926dae6eee86afe4c63ad983e93cf21dd331cdc242` (2086 entries)
- `src/ch149-interface-refinement.css`: `96ec174e9544be7eceb4945c8877967c76389ab0689c4d9d57bac35df8a3f2fa`
- `src/ch149-interface-refinement.js`: `51249d6f5f1f53aa219df0326aa558c6d857bc70a38c24db42651631dc105b17`
- `index.html`: `6f3841e1d74b9ef437eddb36a3494e8209fad080ccef197562bc41c754b9a0d7`
- `launch.cjs`: `6fe6e9a0a84a1d3b842ba39ae3594a880d0799a7c29c14b188ea8d9718b846d7`

## Screenshots

`shots/before/` (9) and `shots/after/` (26) were captured by the verifier in headless Chromium:

- before/after pairs at 1280x720 ts125: History (career), History (world), Courts, Draft focus, career record (Show more).
- before/after pairs at 1280x720 sc125 ts125 and 1440x900 ts125: History (career) and Courts.
- after only at 2560x1440 ts100: History (career) and Courts.
- after only at 1280x720 ts125: all 15 tabs (`tab-Office` … `tab-History`).

A visual review of the after screenshots (1280x720 ts125 History career/world/Courts, 1280x720 sc125 History, 2560x1440 History, and the all-tab set) confirmed the restored mastheads and the unchanged look of the other screens. The before screenshots show the empty History strip and the Courts screen with no masthead.

## How to reproduce

```bash
# from the worktree; Playwright 1.65.2 is installed in Freebuff-PoliticalIntelligence
NODE_PATH="D:/Documents/Republic/Freebuff-PoliticalIntelligence/node_modules" \
  node candidate-qa/ch149-interface-refinement.cjs desktop-preview docs/ch149-interface-refinement/shots docs/ch149-interface-refinement/receipt.json

node candidate-qa/verify-ch149.cjs desktop-preview docs/ch149-interface-refinement/receipt.json

NODE_PATH="D:/Documents/Republic/Freebuff-PoliticalIntelligence/node_modules" \
  node candidate-qa/ch146-desktop-ui.cjs desktop-preview studio-shots/ch146 ch146-desktop-ui-receipt.json
```

## Limitations / holds

- Headless Chromium only (Playwright 1.65.2), 1x device pixel ratio; a real-GPU visual pass at 2560x1440 was not performed.
- The fixture is one mid-career state (Ohio, Democratic state representative, 60 recorded votes, 14 commitment outcomes, Q1 2032 clock) plus fresh careers; other offices/states are covered by the existing CH146 suite and the all-tab audit at career start, not by new screenshots here.
- No merge or self-approval. Merge and release approval remain the owner's.
