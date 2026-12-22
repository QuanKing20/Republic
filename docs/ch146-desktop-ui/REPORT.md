# CH146 — desktop UI polish (Freebuff 1)

Branch: `freebuff/ch146-desktop-ui-1222`
Base pin: `aa9614abc6947886206272fddb882d678404b88d` (#600 exact head, shared base for CH146).
Implementation and test commit: `556a8d505de25353ee7fa23195eab10dd6455648` (this report is updated in the following evidence commit).
Mission: issue #65 comment 7971175049 — audit the actual desktop at 1440x900 and 1280x720 (100% and 125% text scale) across Office, Elections, Legislature, Press and Almanac; fix two to four proven readability/overflow/focus/density defects, CSS/layout only; capture exact before/after screenshots and keyboard/overflow assertions. No production merge, no art generation, no catalog/inventory asset updates.

## Scope reviewed first

- **#605** (`chatgpt/hourly-gameplay-justice-clearance-1222-1708`, head `87d13b87bd9390f513ba8b88e79084a17c0e9021`): two files only — `desktop-preview/src/justice.js` (+1/-1 clearance clamp) and `candidate-qa/hourly-justice-clearance.cjs`. It does not touch `desktop-preview/tools/runtime-profile/inventory.json` or `launch.cjs`. **Outstanding integration hold:** the packaged desktop launcher verifies every file against the inventory pin at startup, so #605 as written cannot start the package (`Missing or changed package file: src/justice.js`). It needs its own inventory + `INVENTORY_SHA` refresh (or explicit test-only V8 execution evidence accepted without claiming package runtime). It is gameplay, outside this CSS/layout lane, and was not absorbed here; `desktop-preview/src/justice.js` stays byte-identical to the pin and `verify-ch146.cjs` enforces this.
- **#600** (`chatgpt/ch144-editorial-density-1222`, head `aa9614a`): compact Elections filing rail and Press search stylesheet (`ch144-refinement.css`), its link in `desktop-preview/index.html`, and package pin refresh. This branch sits exactly on that commit. The new stylesheet loads after `ch144-refinement.css` and does not modify it or duplicate its rules. `candidate-qa/ch144-refinement-browser.cjs` was rerun against this candidate and passed (see Checks).
- **#602** (CH145 art review evidence, head `a07554d86bcb2e372c294f73148ac0b452cb3d51`) and #597/#599/#601 art work: no art, portrait, asset, catalog or evidence files from those branches were changed. `verify-ch146.cjs` rejects any path outside the CH146 presentation scope.

## Defects confirmed and corrected

All three are presentation-only CSS in `desktop-preview/src/ch146-desktop-polish.css`, loaded last in `desktop-preview/index.html`.

### 1. Short fixed rail cut off Press and History at 1280x720, 125%

- **Where:** left navigation rail (shell A · Ledger), every screen, at 1280x720 with interface/text scale 125% (effective 1024x576).
- **Before:** rail height is the viewport divided by zoom, so the 15 destinations no longer fit. Measured `nav` client height **470** vs content **572**; three destinations (Energy, Press, History) were below the visible rail box, with "Energy" sliced at the footer edge. No visible scrollbar or cue.
- **Fix:** make the shell-A rail a size container (`container: ch146rail / size`) and, only when its content box is 620px or shorter, tighten the brand padding, group-heading margins, nav row height (30px → 24px at 100% layout, still 30px physical at 125%), and footer spacing. The query does not match at 1440x900 125% (rail 720px) or at 100% scale, so those layouts keep their original row geometry (37.5px / 30px physical).
- **After:** `nav` client **482** = content **482**; **0** hidden destinations; minimum row height **30px** physical; all 15 destinations visible and keyboard reachable without scrolling (`scrollTop` stays 0).

### 2. Command-bar next-election line truncated at 1280x720, 125%

- **Where:** bottom command bar `.nx` ("Next: …"), visible on every screen.
- **Before (1280x720 sc125 ts125):** `.nx` client width **171** vs content **187** → ellipsis, showing "Next: General election · Q4 ...".
- **Fix:** at viewport widths of 1360px or less, reduce the shell-A command-bar gap (12px → 8px), inline padding (16px → 12px) and button inline padding (16px → 14px). Bar height, labels and controls are unchanged.
- **After (1280x720 sc125 ts125):** `.nx` client **207** = content **207**, full "Next: General election · Q4 2028". Fits at all six tested configurations. 1440x900 and 100% layouts keep the original bar geometry except the tighter 1280px row; controls remain 40px high at 100% and 50px at 125%.

### 3. Legislature seating plan crushed by three fixed side columns at 125%

- **Where:** Legislature (Chamber) screen, CH70 B floor board (`.ch70-board.ch70-b`), all viewport widths where the content column is narrow after zoom.
- **Before:** the board kept fixed 300px and 270px side columns, leaving the middle "The seating" column 247px wide at 1280x720 125% (hemicycle SVG **203x111px**, "Assembly floor / Party alignment · 99 seats" header stacked into three lines) and 387px wide at 1440x900 125% (SVG **343x188px**, legend wrapped).
- **Fix:** make the Legislature `.lgx` root an inline-size container. At container width 960px or less (matches 1280x720 and 1440x900 at 125%; does not match 100% desktop widths), switch the board to two columns (`minmax(0,1fr) minmax(0,1.15fr)`) and let the third column (Chamber business + Recorded division) span the full board as two sub-columns. All 99 seats, controls, labels and order are preserved. The 100% desktop layouts stay three columns and are pixel-identical (the 1440x900 100% before and after PNG hashes are equal).
- **After:**
  - 1280x720 sc125: seating panel **247.5 → 521.5px**, hemicycle **203.5 → 477.5px** wide; legend on one line; desk and seating share the first row; floor column spans the board.
  - 1440x900 sc125: seating panel **387.5 → 596.4px**, hemicycle **343.5 → 552.4px** wide; floor column spans the board as two sub-columns.
  - 99 seat buttons still present; no document or view horizontal overflow.

## Before/after metrics (from `receipt.json`)

| Defect | Configuration | Before | After |
|---|---|---|---|
| Rail overflow | 1280x720 sc125 ts125 | nav 470 / 572, 3 hidden, row 37.5px | nav 482 / 482, 0 hidden, row 30px |
| Next-election line | 1280x720 sc125 ts125 | 171 / 187 (clipped) | 207 / 207 (full) |
| Chamber seating 1280 | 1280x720 sc125 ts125 | panel 247.5, plan 203.5 | panel 521.5, plan 477.5 |
| Chamber seating 1440 | 1440x900 sc125 ts125 | panel 387.5, plan 343.5 | panel 596.4, plan 552.4 |
| Chamber 1440 reference | 1440x900 sc100 ts100 | panel/plan unchanged | identical (PNG hash equal) |

All 30 config/tab rows (6 configs x 5 screens) passed:

- save text, seeded RNG state `R`, full DOM `textContent`, visible control list and seat count are identical with the stylesheet off and on (presentation-only parity);
- document horizontal overflow and view horizontal overflow are **0** (assertion allows at most 3px);
- the next-election line is unclipped on every screen and configuration;
- the rail keeps 15 destinations with minimum row height ≥ 29.5px physical and zero hidden items;
- no page errors or failed resources.

## Keyboard assertions (1280x720, sc125 ts125)

- From a fresh focus, Tab passes the skip link and then all 15 rail destinations in order; each focused rail item is fully inside the visible rail (top/bottom within the nav box and viewport), has a solid **2.4px** focus outline with `:focus-visible`, and the rail keeps `scrollTop = 0` and `scrollHeight = clientHeight` throughout (it never needs to scroll to reveal a destination).
- Pressing **Enter** on "History" navigates to the History (Almanac) screen.
- On all five screens (Office, Elections, Legislature, Press, History), keyboard Tab reaches controls in the main view; each checked focus target matches `:focus-visible`, shows a solid outline of at least 2.4px (or the control's visible focus shadow), and is inside the viewport.

## Files changed

| File | Change | SHA-256 |
|---|---|---|
| `desktop-preview/src/ch146-desktop-polish.css` | new stylesheet (3 targeted fixes) | `b5c9b8a7f5dd7d822628ce9255a1bed3dadda04529bed789336d02267131c265` |
| `desktop-preview/index.html` | adds the stylesheet link last, before `</head>` | `a2543d2c2edc05328e2a7dde12a4f80d4162a170ad90dcc9bdda4fbd43d6f09a` |
| `desktop-preview/tools/runtime-profile/inventory.json` | adds CSS entry, updates `index.html` hash (2083 → 2084 files) | `79043d53cd931932d729c15619c08c0b682aa6923db31c5aa32228e0ac15d312` |
| `desktop-preview/tools/runtime-profile/launch.cjs` | `INVENTORY_SHA` updated to the new inventory | `03f802b93712033f2766e026de68507ca9b697be79fcb86bcd1cd4203da98df8` |
| `candidate-qa/ch146-desktop-ui.cjs` | new Playwright layout/keyboard test and receipt writer | `75d910a10a0e83f398f87a869766d3ae589741fd962072ecdf9c00f9c8058195` |
| `candidate-qa/verify-ch146.cjs` | new static scope/pin verifier | `5dab5863ba54d00135f1a1740d08de66eb6a635c80a51c36585489e6476137be` |
| `docs/ch146-desktop-ui/**` | report, receipt, 14 before/after screenshots, checksums | see `SHA256SUMS.txt` |

No runtime JavaScript, gameplay, art, portraits, catalog, saves, stylesheets from earlier milestones, or prior evidence files were changed.

## Actual package tested

The Playwright test launches `desktop-preview` through `desktop-preview/tools/runtime-profile/launch.cjs` (`desktop: true`), which verifies the allowlisted package snapshot before serving. Runtime snapshot receipt:

- files: **2084**
- inventory hash: `79043d53cd931932d729c15619c08c0b682aa6923db31c5aa32228e0ac15d312`
- launcher hash: `03f802b93712033f2766e026de68507ca9b697be79fcb86bcd1cd4203da98df8`

## Checks run

Environment: Windows 11, Git Bash, Node v26.14.0, Playwright 1.65.2 bundled Chromium headless (`NODE_PATH` pointed at the existing local Playwright install; no packages installed, no paid services).

1. `node candidate-qa/ch146-desktop-ui.cjs desktop-preview` → **PASS** (6 configs x 5 screens before/after, parity, overflow, rail, bar, seating, keyboard; receipt written).
2. `node candidate-qa/verify-ch146.cjs .` → **PASS** (2084 package pins, 4 presentation files vs pin, no art/runtime/gameplay paths, `justice.js` at pin).
3. `node candidate-qa/ch144-refinement-browser.cjs desktop-preview` → **PASS** (existing #600 Elections/Press compact-layout gate still passes with CH146 CSS loaded; see separate receipt note if attached).
4. `cd docs/ch146-desktop-ui && sha256sum -c SHA256SUMS.txt` → all 15 evidence files OK.

## Evidence screenshots (`before/` and `after/`)

- `1280x720-sc125-ts125-{office,elections,legislature,press,history}.png` — all five screens at 1280x720, 125% interface + 125% text.
- `1440x900-sc125-ts125-legislature.png` — 1440x900, 125% (three-column crush before; two-row board after).
- `1440x900-sc100-ts100-legislature.png` — 1440x900, 100% reference (identical before/after; both PNGs share SHA-256 `8b796955c1eb7c928e142c262026eddfcb21e7fab6088b84531d241050111b50`).

## Outstanding holds

- No production merge and no self-approval. Lead/owner must review the draft PR and independently qualify the exact head.
- #605 has the packaging pin gap noted above; it is outside this lane and should be corrected there before package-level integration.
- No remaining HOLD for this CH146 lane; art work from #597/#599/#601 and staged frames remain untouched and out of scope.
