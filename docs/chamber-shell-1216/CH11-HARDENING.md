# Chamber 11: shared interface hardening (follows Chamber 08, PR 294)

Base `41c07b10` (PR 294 release). Branch `claude/chamber-shell-hardening-1216`. Nothing here is owner acceptance; A Ledger, B Dispatch and Current are all preserved.

## 1. The overlapping Files to read panel (reproduced, cause found, fixed)
Evidence of the defect: `qa/shell-1216/s-governor-Office-v2-1440x900.jpg` (PR 294, Dispatch). The card holding "Files to read" ended while the first "ORDER" row of the executive desk was drawn underneath its lower edge.

**Cause (measured, not assumed).** In the Office, the desk can be several sibling sections: for a governor or president, the "What only you can sign" orders (`.office-desk.office-decide`) and the "Files to read" section (`.office-desk.office-read`). `ui3.css` (container query, 1300 px and up) pinned every `.office-desk` to `grid-column:1; grid-row:1 / span 6`. Two siblings pinned to one grid area are placed on top of each other; the grid then collapsed rows 4 to 6 to 0 px (computed `grid-template-rows: 285px 122px 288px 0 0 0`), so the later section was painted over the earlier one's lower text. It was not a shell regression: Dispatch's narrow rail simply made the Office container 1380 px wide, past the 1300 px threshold, at a 1440 window. The same bug existed in Current at wider windows below 1600 px (above 1600 px `ui4.css` switches the Office to a block layout). Hit testing agreed with the geometry: `elementFromPoint` at the order rows returned the overlapping section.

**Fix.** The desk sections now render inside one wrapper (`officeDeskColH`, `.office-deskcol`) that is the single grid item pinned to the column. Inside it they stack in a flex column. Single-column layouts are unchanged (one extra block with the same 14 px gap). Files: `src/screens.js`, `src/ui3.css`, `src/ui4.css`.

**Negative control.** `tests/shell-1216.test.js` re-applies the old pinning with an injected style and requires the geometry check to report an overlap or a covered control; the unit test requires two top-level desk sections before wrapping and none after.

## 2. One decision signal that tells the truth
The governor's optional order list carried a round count badge ("2") while the command chip and rail said 0 decisions. Orders are offers, not waiting decisions, and `officeWork().total` correctly excludes them. The badge stays (the art-preview gate reads it) but is relabelled "N available" with an aria-label and tooltip saying none is required; the chip, the rail badge and the desk now agree.

## 3. Navigation discoverability (Dispatch)
- A **Keep menu open / Collapse menu** button in the rail footer (aria-pressed, tooltip, remembered as `ST.rail`: 1 open, 0 collapsed, unset = automatic). Open shows all 15 destination names and group headings and moves the content column over (no overlay).
- Automatic: windows 1700 px and wider open the menu; narrower windows keep icons and open on hover or keyboard focus, as in PR 294.
- Ledger already names everything; its rail is unchanged.

## 4. Decision chip, buttons, accent
- Chip: letter icon + count (+ words from 1600 px). Idle it is a quiet outline; with work waiting it takes the role accent. Count equals `officeWork().total`.
- The active destination and the primary "Advance a quarter" button now wear the role accent in both shells. Before, older rules (`.shell .rail .nv.on` grey plate with gold edge; the gold `.cmd .big`) out-ranked the shell, so governor brick and president gold only reached the meters. Governor, president and legislator now differ, which the test asserts.
- Secondary controls share one height (36 px B, 40 px A), hover on the accent.

## 5. Desktop zoom including 200 percent
The shells used to switch off under 760 css px, which is exactly 200 percent on a 1440 window (720). They now apply from 620 css px (200 percent on 1280). Verified viewports (CSS px, device scale 2): 640x360, 720x450, 960x540 plus the four desktop sizes at 100 percent.
- The rail nav scrolls instead of clipping (at 450 px high only half of the 15 destinations fit; before, the rest were unreachable).
- Metric labels wrap in sentence case instead of ellipsizing; the one-line "Next:" hint yields to the controls; the status strip and controls are two tidy lines in B.
- 640x360 is extreme: A hides the name and Guide button (H key and rail still open the guide) and B shows the portrait without the name so the work keeps at least 60 percent of the height (test).
- This is a desktop accessibility case, not mobile layout work.

## 6. Other graphical defects found while reviewing screenshots
- B at 1280: the date ran into "Campaign funds" and "Quarter schedule" was truncated. Fixed (cluster width reserved 480 px; the name text yields to the portrait below 1360 px). The test now asserts a gap between metrics and time controls and no cut labels at four sizes.
- B at 640: date overlapped the name. Fixed.
- Stray tooltip captured by the screenshot tool: capture parks the pointer at the window edge.

## 7. Playwright dependency boundary (hosted regression failure)
Hosted `test` failed because `tests/shell-1216.test.js` required `playwright`, which the unit workflow does not install (only the Playwright workflows do). Following `nominee-browser.test.js` and `artwork-lab-gallery.test.js`:
- `tools/qa/shell-1216/lib.cjs` loads Playwright in a try block; the browser test file skips each test with a reason when it is absent.
- Coverage is not weakened: `.github/workflows/career-interface.yml` (installs Playwright and Chromium) now runs `node --test tests/shell-1216.test.js` and triggers on changes to the shell tests and tools.
- `tests/shell-1216-unit.test.js` needs no browser and always runs in the regression shards.
No retry, no paid install, no skipped assertion.

## Measured results (local, Chromium on Linux)
- `node --test tests/shell-1216.test.js`: browser file 27 tests, unit file 5, all 32 pass; without Playwright the browser file reports 27 skipped and 0 failures. `node --test tests/shell-1216-unit.test.js`: 5 pass.
- `qa/shell-1216/ch11/manifest.json`: 34 frames, 0 overlapping blocks, 0 covered controls, 0 page errors.
- Related suites (16 files that touch screens, ui, office or shell CSS): 206 of 206 pass.

## Limits
Hosted CI not awaited. Chromium on Linux only; no screen reader, no Windows high contrast. 200 percent is emulated by viewport size and device scale, not by changing browser zoom. Not tested: 400 percent (320 css px), phones and tablets (mobile is paused). Dispatch hides the player's name text below 1360 px (portrait stays). The "2 available" label is slightly detached on narrow desk columns (cosmetic).

## Addendum: hosted run findings
- `visual-atlas` (art-preview gate) asserts that the executive order count element equals the number of order buttons. The first push removed that element; it is restored (relabelled "N available", aria-label says none is required) so the gate and the optional wording both hold.
- `real-interface` failed on the hosted runner only: its fallback system font is wider and cut the metric labels ("Name recognition", "Quarter schedule") that fit locally. Labels now wrap instead of ellipsizing, Ledger uses sentence case under 1360 px, and a new test forces a wide face (DejaVu Sans) so the defect fails locally too.
- Second hosted pass (wide font again): Ledger's strip grew to 113 px at 1440 (limit 110) and Dispatch's metrics touched the time controls at 1280. Ledger now uses sentence-case labels from 1480 px down, the Dispatch cluster reserves 510 px, and the wide-font test also asserts the 110 px chrome limit and the metrics-to-controls gap for citizen, governor and president at four sizes.
