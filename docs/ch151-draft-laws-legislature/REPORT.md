# CH151/CH153 — Draft, Laws and Legislature interface audit and desktop polish (Freebuff)

- **Repository:** `QuanKing20/Federalis`
- **Base:** `b76f931125477db4f5e2cbd51a1f94b59eca430a`
- **Branch:** `freebuff/ch153-draft-laws-legislature-1223` (carried forward from #638 onto CH152 `b76f931125477db4f5e2cbd51a1f94b59eca430a`; draft PR against `chatgpt/ch152-gameplay-desktop-1223`; no merge, no self-approval)
- **Scope owned:** Draft, Laws and Legislature screens only — presentation CSS, presentation-only focus continuity and their tests. Shared navigation, History, Courts and Energy were left to the owner. No gameplay state, rules, saves, portraits, generated art, spending or paid services were touched.

## Carry-forward onto CH152

CH152 changed the Laws workspace to mount only the selected detail pane (`chamber-ch67.js`) and added `src/ch152-desktop-density.css`. The same CH151 stylesheet and focus script are loaded after `ch152-desktop-density.css` and after `ch149-interface-refinement.js`; no CH152 or CH150 code was changed. The runtime inventory now has **2089** entries (CH152's 2087 plus the two CH151 files).

The carry-forward commit `718e8222d` re-ran the full harness on the CH152 build: **282 checks, 0 failures, 40 screenshots**, including the carried-forward Laws selection check against the lazy detail pane. The later desktop polish batches (sections 5 to 24 below) raised the harness to **506 checks, 0 failures, 74 screenshots** on the same base (418 for the four main configs, 70 for the App Settings matrix added in section 22, 8 for the U.S. House seating view and 10 for the U.S. Senate member figures added in section 25). The official visual audit (`tools/qa/visual-audit.js`) was also run on the built preview; see "Official visual audit" below.

## What was done

1. Audited the **Draft**, **Laws** and **Legislature** tabs at 1280x720 and 1440x900 with 100% and 125% text, using a populated fixture (six state laws in force/scheduled/expired/enjoined/repealed, saved drafts, an analyzed and filed player bill, a recorded division, routine business).
2. Proved and fixed twenty-one visual and text defects with one last-loaded stylesheet (`desktop-preview/src/ch151-focus.css`) and one presentation-only focus script (`desktop-preview/src/ch151-focus.js`), plus three player-facing text fixes in rendering code: the projected bill title in the Chamber figures (`desktop-preview/src/legislature.js`), the income-tax provision wording (`desktop-preview/src/policy.js`) and the singular bill-history count (`desktop-preview/src/screens.js`, "1 event" instead of "1 events"). None of the text fixes changes rules, state, ids or RNG; no gameplay mechanic was edited.
3. Added `candidate-qa/ch151-draft-laws-legislature.cjs`: each config opens the same fixture twice — "before" (CH151 stylesheet disabled, CH151 script skipped) and "after" (the build) — and compares geometry, keyboard behavior, parity and screenshots. **506 checks, 0 failures, 74 screenshots** (including five App Settings interface-scale/text-size configs in section 22, the U.S. House seating view and the U.S. Senate member figures in section 25).
4. Focused regressions pass: `tests/drafting.test.js`, `tests/chamber-ch67-workspaces.test.js`, `tests/chamber-ch70-desktop.test.js`, `tests/realism-ch149.test.js`, `tests/desktop-successor.test.js`, `tests/tech-desktop.test.js`, plus `tests/m5.test.js`, `tests/m8.test.js`, `tests/m9.test.js` and `tests/m15.test.js` after the provision wording fix (129 tests, 0 failures). The existing desktop interface gate `candidate-qa/ch149-interface-refinement.cjs` also passes on this build: **1238 checks, 0 failures, 35 screenshots**. Its "before" mode now also disables the CH151 stylesheet and focus script where present, because CH151 fixes the same Draft textarea clipping that CH149 proved; without that, the CH149 base-defect proof no longer reproduced (the 1 failing check was the old clipping proof, and all "after" checks still passed). No CH149 assertion was removed or loosened.

## Defects found and corrected

### 1. Legislature bill card: stage tracker labels clipped by the next cell
The five stages (`.stg span`) were equal-width flex cells (51 px each) with `overflow: visible`, so text wider than 51 px spilled under the next cell's opaque background: "Hearing", "Markup", "Other chamber" and "Signature" were cut off at 100% and 125% text in the player's bill card.

**Fix:** let the stages size to their text, stay on one line each and wrap as whole chips (`flex: 1 1 auto; min-width: max-content; white-space: nowrap`). The tracker now uses two tidy rows and no label is covered.

| Config | Base clipped labels | After |
|---|---|---|
| 1280x720, 100% | Hearing, Other chamber, Signature | none (5 spans, 23 px high) |
| 1280x720, 125% | Hearing, Markup, Other chamber, Signature | none (5 spans, 27 px high) |
| 1440x900, 100% | Hearing, Other chamber, Signature | none |
| 1440x900, 125% | Hearing, Markup, Other chamber, Signature | none |

At 1280x720 / 125% the full label widths are now 97, 88, 74, 151 and 112 px (`scrollWidth == clientWidth` on every span, no overlaps, all inside the card).

### 2. Laws detail pane trapped its action buttons in a hidden inner scroll
`.ch67-detail-wrap` was sticky with `max-height: calc(100vh - 150px); overflow: auto`. At 1280x720 with 125% text the detail card needed 611 px inside a 570 px pane; the two action buttons wrapped to two rows and "Open the Legislature" was cut by 24 px (bottom 946 vs pane 922). The inner scrollbar was not visible, so the buttons looked broken; keyboard Tab could still reach them but mouse users had to guess.

**Fix:** the Laws detail wrap keeps its natural height and is no longer sticky (`position: static; max-height: none; overflow: visible`), so the page scrolls to the whole card and the action buttons stay visible and reachable at every size.

| Config | Base | After |
|---|---|---|
| 1280x720, 100% | 511 / 511 px, no clip | 511 / 511 px, no clip |
| 1280x720, 125% | **611 px content in 570 px pane, "Open the Legislature" cut** | 611 / 611 px, visible, no clip |
| 1440x900, 100% | 511 / 511 px | 511 / 511 px |
| 1440x900, 125% | 561 / 561 px | 561 / 561 px |

### 3. Draft saved-draft rows stacked Open and Delete at 125% text
In the "open now" row the extra status text squeezed the button group, so Open and Delete stacked vertically (row 104 px high at 1280x720 / 125%; Open at y 1036–1078, Delete at y 1078–1120) instead of sitting side by side like every other row.

**Fix:** the row's text block shrinks and the action group stays on one line. The open-now row is now 72 px high with both buttons on the same line in all four configs.

### 4. Focus fell to `<body>` after screen actions and after the CH70 decorator rebuilt nodes
`render()` rebuilds the view and the chamber decorator (CH70) rebuilds its nodes one frame later. `snap()/restore()` only preserves ids, rail buttons, `data-k`/`data-g` and form indices, so plain buttons lost focus to `<body>`; the filter select was focused and then replaced by the decorator. Measured on the base and fixed by the focus script (it reads no game state, save data, RNG or content):

| Action (Enter unless noted) | Base | After |
|---|---|---|
| Draft **Analyze bill** | `BODY`, results below the fold | **Analysis heading** (focused and scrolled into view) |
| Draft **Review for introduction** | `BODY` | **File this bill** (final check) |
| Draft **Return to editing** | `BODY` | **Review for introduction** |
| Draft **Save draft** | `BODY` | **Open** of the saved/open-now draft (in view) |
| Draft saved draft **Open** | `BODY` | that row's **Open** |
| Draft saved draft **Delete** | `BODY` | next saved draft's **Open** |
| Draft **New draft** | `BODY` | title field (`#ttl`) |
| Draft **Accept the revised bill** | `BODY` | **Review for introduction** |
| Legislature **Color seats by** select (changed) | `BODY` after decorator | `#lgx-filter` select |
| Legislature **Project vote** | `BODY` | **Project vote** |
| Legislature **Run the campaign** | `BODY` | **Close campaign** |
| Legislature **Close campaign** | `BODY` | **Run the campaign** |
| Legislature profile link → drawer → Escape | `BODY` | the member link (same name, scrolled into view) |
| Legislature **Open profile** → drawer → close | `BODY` | **Open profile** |
| Draft **File this bill** (screen change) | `#main-content` (CH149) | `#main-content` (unchanged) |

All restored controls are inside `main.view`, carry `:focus-visible` and the focus ring, and are inside the main viewport (verified in all four configs).

### 5. Draft editor hid its legislative text box below the fold on short desktop screens
At 1280x720 the painted banner (128-140 px), a second command toolbar and generous top spacing pushed the editor down: at 125% text the bill title sat at y 493, the action bar at 349-415, and the legislative text box at y 633-813, while the visible scroll column ended at y 669. Only 36 px of the text box showed; at 100% text 104 px of the 180 px box showed. Browser zoom at 1440x900/125% produces the same 720 px tall column.

**Fix (short heights up to 820 px, width 1000 px and up):** the painted banner keeps its painting and title as a one-row masthead (kicker + "Write the law"), the duplicate subtitle hides as it already does on the Stories screen at short heights, padding and gaps tighten, the Draft columns use a 24 px gap, and the Draft saved-draft rows keep their earlier fix. Font sizes still follow the player's text-size setting (banner title 23 px × text scale: 23 px at 100%, 28.75 px at 125%; the text box and labels keep their base sizes). At 1440x900 the full banner and spacing are unchanged.

| Config | Base banner / text box (visible column) | After banner / text box | Result |
|---|---|---|---|
| 1280x720, 100% | 128 px / 567-747 (end 671) | 39 px / 398-578 | whole title, text box, status and action bar visible |
| 1280x720, 125% | 140 px / 633-813 (end 669) | 46 px / 453-633 | whole title, text box, status and action bar visible |
| 1440x900, 100% | 128 px / 567-792 (end 851) | unchanged | already fit; kept |
| 1440x900, 125% | 140 px / 606-831 (end 849) | unchanged | already fit; kept |

At 1280x720/125% the title is now at y 327-370, the status line at 267-295 and the action bar at 215-263, all inside the first screen. The banner remains visible with its painting and the title "Write the law".

### 6. Legislature: misaligned committee rows and a squeezed sponsor line in Chamber business
- **Committees:** each card is a flex column with its "Members (N)" disclosure directly after the content. When one card in the row also carried a "You sit on this committee" badge, its disclosure dropped below the others. At 1280x720/125% the first row spread was 50 px; at 1440x900/125% it was 69 px (and 53 px in the second row).
- **Chamber business (CH70 B):** the narrow side column used a two-column grid with the **Project vote** button beside the title, leaving only 156 px for the bill name and sponsor. At 125% text "Maya Walker (R) · Labor & Human Services" wrapped into a three-line sliver (94 px tall at 1280x720, 68 px at 1440x900), and the stage chip sat under it while the button floated at the top right.

**Fix:** the committee card's Members disclosure takes the remaining space above it (`margin-top: auto`), so every card in a row keeps its disclosure on the same bottom edge. In the CH70 B business row the title and sponsor take the full row width; stage and projection share the next row and **Project vote** sits below them, left-aligned.

| Config | Committee Members spread (base -> after) | Business row main width (base -> after) | Button below title |
|---|---|---|---|
| 1280x720, 100% | 47 px / 17 px -> 0 / 0 px | 173 -> 270 px (row 270) | yes |
| 1280x720, 125% | 50 px / 17 px -> 0 / 0 px | 156 -> 270 px (row 270) | yes |
| 1440x900, 100% | 65 px / 54 px -> 0 / 0 px | 182 -> 279 px (row 279) | yes |
| 1440x900, 125% | 69 px / 53 px -> 0 / 0 px | 165 -> 279 px (row 279) | yes |

### 7. Laws register wrapped two law titles at 1280x720
The register grid gave the date column 84 px, the level column 66 px and 10 px gaps, leaving the law title only 197 px inside the 527 px list. "School Construction Bond Act" (198 px natural width) and "Classroom Capacity and Wage Act" (227 px) wrapped to two lines at both 100% and 125% text, while the 84 px date column and 66 px level column had spare room.

**Fix:** the register header and rows now use `minmax(0, 2.4fr) 64px 46px minmax(0, 1.1fr)` with an 8 px gap. The title column grows to 253 px at 1280x720, so all six sample titles stay on one line; the date, level and status cells and the column headers still fit with no clipped text.

| Config | Title column (base -> after) | Titles on two lines (base -> after) |
|---|---|---|
| 1280x720, 100% | 197 -> 253 px | 2 -> 0 |
| 1280x720, 125% | 197 -> 253 px | 2 -> 0 |
| 1440x900, 100% | 242 -> 303 px | 0 -> 0 |
| 1440x900, 125% | 242 -> 303 px | 0 -> 0 |

No header cell, date cell, level cell or status chip overflows (`scrollWidth == clientWidth`), and the status chips (including "Expired or ended") stay inside the 115 px status column at 1280x720/125%.

### 8. Draft: Analyze bill left the results below the fold, and the saved-draft meta split at its dot
- **Analyze bill:** clicking **Analyze bill** appends the analysis below the editor. At every tested size the heading landed below the visible screen (top y 1053 at 1280x720/100%, 1149 at 1280x720/125%, 1147 at 1440x900/100%, 1198 at 1440x900/125%; the visible scroll column ends at y 671 / 669 / 851 / 849), so the player saw only the status line "The analysis below matches this draft" and no results. Focus also fell to `<body>`.
- **Saved-draft meta:** at 1280x720/125% the long open-now row broke `saved Q3 2031 · open now` after the middle dot, leaving "open now" alone on the next line.

**Fix:** the focus script treats **Analyze bill** like an in-page jump: it puts `tabindex="-1"` on the existing analysis heading, focuses it and scrolls it to the top of the view (the shared visible focus ring stays on the heading, matching the app's campaign jump pattern in `candidacy.js`). Recorded menus are untouched. The saved-draft meta is kept on one line (`white-space: nowrap`) so it moves as a unit under a long title.

| Config | Base analysis heading top (visible end) | After heading top | Focused | Base meta lines -> after |
|---|---|---|---|---|
| 1280x720, 100% | 1053 (671) | 79 | heading | 1 -> 1 |
| 1280x720, 125% | 1149 (669) | 79 | heading | 2 -> 1 |
| 1440x900, 100% | 1147 (851) | 79 | heading | 1 -> 1 |
| 1440x900, 125% | 1198 (849) | 79 | heading | 1 -> 1 |

The focus script reads no game state, save data, RNG or content; parity at every checkpoint is unchanged (section below). Screenshots of the analysis state now exist for all four configs in both modes.

### 9. Legislature: Recorded division count labels overlapped or wrapped in the narrow rail
In the CH70 B right rail the four count cells of the Recorded division panel are 67–70 px wide. `Not voting` wrapped to two lines at every tested size. At 125% text `Present` is 67 px wide in a 49–51 px box: its text ran 18 px past the cell (cell `scrollWidth` 77 vs 67 at 1280x720) and into the next label (`Present` ended at x 1199 and `Not voting` started at x 1200, so the headers read "PRESENTNOT VOTING").

**Fix:** in the narrow CH70 B rail the counts use a 2×2 grid (`repeat(2, minmax(0, 1fr))`, 4 px row gap), with the left divider and padding kept only on the right-hand cell of each row. Every label now sits on one line inside its own cell; the top rules, numbers and order (Yea, Nay, Present, Not voting) are unchanged.

| Config | Base text box vs cell (Present / Not voting) | After cells and labels |
|---|---|---|
| 1280x720, 100% | Present 54 in 49 px; Not voting 2 lines | 135/134 px cells; Present 127 in 127, Not voting 116 in 116, one line each |
| 1280x720, 125% | Present 67 in 49 px (cell 77/67); Not voting 56 in 49, 2 lines | 135/134 px cells; Present 127 in 127, Not voting 116 in 116, one line each |
| 1440x900, 100% | Present 54 in 51 px; Not voting 2 lines | 139.5 px cells; Present 132 in 132, Not voting 121 in 121, one line each |
| 1440x900, 125% | Present 67 in 51 px (cell 77/69); Not voting 56 in 51, 2 lines | 139.5 px cells; Present 132 in 132, Not voting 121 in 121, one line each |

Label overlaps: 1 at 1280x720/125% before, **0** after in all four configs; every label fits its cell (`scrollWidth == clientWidth`) and every cell fits its grid track in all four configs.

### 10. Draft: Final check before filing landed without its heading (and its buttons below the screen on the base)
After **Review for introduction**, the final-check card appears in the right column and is taller than the card it replaces. When the player clicks Review from the top of the Draft page, that card now extends below the viewport; the old landing focused **File this bill** and let the browser scroll just enough to show the button, which pushed the heading "Final check before filing" above the top edge (measured with the earlier head: card top −94, heading −78…−50, scroll 560 at 1280x720/125%). On the CH152 base without the CH151 script, the same click lost focus to `<body>` and left both action buttons below the visible screen (File this bill 824–869 / Return to editing 869–907 against a view ending at 671 at 1280x720/100%; 957–1045 against 669 at 125%). At 1280x720/125% the Review button itself also sat under the command bar at the top of the page (639–684 against a view ending at 669).

**Fix:** Review for introduction keeps focus on **File this bill** but now scrolls the final-check heading to the top of the view (`scroll-margin-top: 10px`, same pattern as the analysis landing and the campaign jump), so the heading and both buttons are on screen together in every tested config. The heading is scrolled, not put in the Tab order.

| Config | Base after Review: card / File + Return (view end) | After: card / heading / File + Return |
|---|---|---|
| 1280x720, 100% | 518–929 / 824–907 (671) — buttons below | 62–473 / 78–106 / 368–451 — all visible |
| 1280x720, 125% | 583–1067 / 957–1045 (669) — buttons below | 57–542 / 73–101 / 431–520 — all visible |
| 1440x900, 100% | 518–929 / 824–907 (851) — buttons below | 61–472 / 77–105 / 367–450 — all visible |
| 1440x900, 125% | 583–1067 / 957–1045 (849) — buttons below | 58–542 / 74–102 / 432–520 — all visible |

In all four configs after the fix: heading and both buttons inside the viewport, focus on **File this bill** with the visible focus ring, and no change to the text sizes or the card's content. Before/after screenshots of the division state now exist for all four configs (`legislature-division`).

### 11. Draft: the "Before you file" committee name split inside its own parentheses
In the final check side card the heading is bold text followed by an inline small parenthetical: "The committee gate (Education Committee)". At 125% text the bold heading leaves less room than the parenthetical needs on the first line, so the parenthetical broke inside itself: "(Education" stayed on the heading line while "Committee)" dropped to the next line (both 1280x720 and 1440x900; at 100% it already fit on one line).

**Fix:** the classless body `small` directly after the bold heading in a `.n` row gets `white-space: nowrap`, so it moves whole to the next line when it does not fit beside the heading. Other `.n` rows (`<small class="m">` metadata, history rows) are not matched.

| Config | Base parenthetical lines -> after | Inside card after |
|---|---|---|
| 1280x720, 100% | 1 -> 1 | yes |
| 1280x720, 125% | **2 -> 1** | yes |
| 1440x900, 100% | 1 -> 1 | yes |
| 1440x900, 125% | **2 -> 1** | yes |

### 12. Legislature: THE CHAMBER figures left an orphan card and cut the bill name mid-word
- **Orphan card:** at 1280x720 the centre column is 454px wide. The CH70 auto-fit grid (118px minimum, 12px gap) fits three cards per row, so the fourth card ("Your schedule") sat alone on a second row as a 3 + 1 layout at both 100% and 125% text.
- **Mid-word cut:** the projected-bill line printed `b.t.slice(0, 28)`, which cut "Classroom Capacity Act of the Current Session" to "Classroom Capacity Act of th" — an unmarked mid-word stop on every size and text scale ("Classroom Capacity Act of th · 17 of 33 needed").

**Fix:** a four-card figure set in the CH70 board uses a balanced 2x2 grid below 1400px (five-card sets such as U.S. Senate with Cloture, and the 1440x900 four-across row, keep the existing grid). The projected bill name now uses the same 28-character cap but ends on a word boundary with an ellipsis and drops a dangling short word ("of", "and", …): "Classroom Capacity Act… · 17 of 33 needed".

| Config | Base figure rows -> after | Grid columns after | Projected bill line after |
|---|---|---|---|
| 1280x720, 100% | 3 + 1 -> **2 + 2** | 2 | Classroom Capacity Act… · 17 of 33 needed |
| 1280x720, 125% | 3 + 1 -> **2 + 2** | 2 | Classroom Capacity Act… · 17 of 33 needed |
| 1440x900, 100% | 4 -> 4 | 4 | Classroom Capacity Act… · 17 of 33 needed |
| 1440x900, 125% | 4 -> 4 | 4 | Classroom Capacity Act… · 17 of 33 needed |

Every card stays inside its column and every label and sub-line stays inside its card in all four configs. The 2x2 property is proven in the receipt on the base (3 + 1 at 1280x720, 100% and 125%); the ellipsis text is a rendering-code fix and therefore present in both modes.

### 13. Laws: a single-point tax change read "1 pts"
The provision line for a one-point bracket change read "raise income tax by 1 pts on incomes over $200,000".

**Fix:** the shared bracket provision description uses `point` / `points` (all other values keep the same wording with "points"). The Laws detail now reads "raise income tax by 1 point on incomes over $200,000". No rule, rate or parse changed; the wording is also correct in the Draft analysis, bill impact panels and the lawbook.

### 14. Legislature: the selected chamber tab differed only by colour
The official visual audit (`state.colour-only`, low) found `#lgx-tab-SH` ("State House · your chamber") selected only by text and rule colour: in the CH70 B build the selected tab measured font-weight 600 with no fill, and variant A changed only the accent colour and the underline colour. A colour-blind or low-contrast viewer could not tell which chamber was active.

**Fix:** the selected tab now has a filled tinted background (a gold gradient), bold weight (700) and a 3px inset underline. Variant B already keeps the gold fill, so the rule is scoped to the selected tab only and leaves idle and hover tabs unchanged.

| Config | Base selected tab (weight, fill) | After |
|---|---|---|
| 1280x720, 100% | 600, none | **700, gradient fill + 3px underline** |
| 1280x720, 125% | 600, none | **700, gradient fill + 3px underline** |
| 1440x900, 100% | 600, none | **700, gradient fill + 3px underline** |
| 1440x900, 125% | 600, none | **700, gradient fill + 3px underline** |

### 15. Legislature: disclosure toggles below the 24px pointer target floor
The official visual audit reported nine `target.small` findings: "Names by recorded vote" (17.4px tall), "Recently resolved and the legislative record" (16-18px), "Routine business in the State House" (16-18px) and each committee's "Members (33)" line (15.4-16.7px).

**Fix:** these four disclosure summaries get `min-height: 24px; padding-block: 4px` with border-box sizing, so each target measures 24-26px without moving the committee card's bottom alignment or the disclosure marker.

| Config | Base heights | After |
|---|---|---|
| 1280x720, 100% | 17.4 / 18 / 18 / 15.4 | **25.4 / 26 / 26 / 24** |
| 1280x720, 125% | 17.4 / 18 / 18 / 15.4 | **25.4 / 26 / 26 / 24** |
| 1440x900, 100% | 17.4 / 18 / 18 / 15.4 | **25.4 / 26 / 26 / 24** |
| 1440x900, 125% | 17.4 / 18 / 18 / 15.4 | **25.4 / 26 / 26 / 24** |

### 16. Legislature (variant A): panel headings and one-line notes were deferred with a 340px placeholder
`comparison-v8.css` gives every direct child of a `.lgx-panel` `content-visibility: auto; contain-intrinsic-size: auto 340px` for off-screen deferral. On the empty Caucuses panel, the `<h2>` and the one-line note are themselves direct children, so off-screen they reserved 340px each (680px) until scrolled into view. The official visual audit flagged the Caucuses heading as an empty section (`section.empty`, medium) at 125% and 150% text, and the same heading moved by 35px between collections as the placeholder collapsed.

**Fix:** in the Legislature screen, panel headings, notes, headers and footers paint normally (`content-visibility: visible; contain-intrinsic-size: none`); real list bodies keep the deferral. After the fix the Caucuses heading reports its note in every audit view and the audit finding is gone.

### 17. Draft: the suggestion chips were cut by the bottom bar at the top of the editor
Below the legislative text box are ten quick-suggestion buttons ("+ Sales tax", "+ Income tax", "Find Spending", … "+ Sunset"). At 1280x720 with 125% text the first row started at y 650 and the bottom bar starts at 669, so the 34px buttons were cut to 21px; the second row (689–723) was hidden. At 1440x900 the second row started at 847 behind the bar at 851 (a 4px sliver), and at 1440x900 with 125% text the first row itself started at 848 behind the bar at 849.

**Fix (heights up to 900px, width 1000px and up):** the text box height follows the player's text-size setting (`clamp(150px, calc(25vh - 16px - 160px * (var(--ts, 1) - 1)), 240px)`; 150px floor kept), the chip wrapper becomes a flex row with a 1px row gap and 4px column gap, chips are 26px tall (above the 24px pointer floor), and the helper sentence under the chips is hidden at short heights (the suggestions themselves stay, and the "Find"/"+" labels and tooltips explain them). The helper sentence returns above 900px height.

| Config | Base chip rows (bottom) vs bar | After rows (bottom) vs bar |
|---|---|---|
| 1280x720, 100% | 594–667 (fits), hint below | 572–630 vs 671 |
| 1280x720, 125% | 650–723 — first row cut, second hidden | **610–666 vs 669** |
| 1440x900, 100% | 808–881 — second row a 4px sliver | **782–839 vs 851** |
| 1440x900, 125% | 848–921 — first row behind the bar | **782–839 vs 849** |

All ten chips are inside the first screen in every config (`allInVp` true), every chip is ≥26px tall, and no horizontal overflow appears.

### 18. Legislature: "Projected yea in committee" pushed its number below the others in its row
In THE CHAMBER figures, the "Projected yea in committee" label wraps to two lines while the other labels stay on one line, so its 24px number sat 15–19px lower than its neighbours (at 1440x900/100%: number top 795 vs 780; at 1280x720/125%: 862 vs 843). This happened in both the 4-across row and the 2x2 grid.

**Fix:** every figure label reserves two lines (`min-height: 2lh`, with a 30px fallback), so all numbers in a row share one baseline. The cards stay inside their column, and the balanced rows are unchanged.

| Config | Base number tops in row | After |
|---|---|---|
| 1280x720, 100% | 761, 761, **776** (3+1 rows) | 776, 776 / 854, 854 |
| 1280x720, 125% | 773, 773, **862** (row 2: 862 vs 843) | 792, 792 / 882, 882 |
| 1440x900, 100% | 780, 780, **795**, 780 | 795, 795, 795, 795 |
| 1440x900, 125% | 792, 792, **811**, 792 | 811, 811, 811, 811 |

### 19. More disclosure toggles below the 24px pointer target floor
Three more summary toggles on the owned screens were 17–21px tall: Legislature "Full legislative record" (17.4px at every config), the routine bill card's "History (N events)" line (20.3px at 100% text), and Laws "What limits the evidence?" inside a recorded outcome (21px at 100% text; 26.3px at 125% text because the font scales).

**Fix:** those summaries get the same `min-height: 24px; padding-block: 4px; box-sizing: border-box` treatment as the earlier four toggles (one general rule for `.lgx details > summary` and `.policy-outcome > details > summary`, after the specific rules).

| Screen / toggle | Base height (100% / 125%) | After |
|---|---|---|
| Legislature "Full legislative record" | 17.4 / 17.4 | **24 / 24** |
| Legislature "History (N events)" | 20.3 / 20.3 | **24 / 24** |
| Laws "What limits the evidence?" | 21 / 26.3 | **29 / 26.3** (line height + padding) |

### 20. Legislature: the routine bill card read "History (1 events)"
The bill-history summary in `screens.js` printed the count with a fixed plural: "History (1 events)".

**Fix:** the word now follows the count ("1 event", "2 events"). This is a text-only rendering change; the same fix applies in the bill card, the resolved list and the full record.

### 21. App Settings: interface scale and text size broke the compact layouts
The repository audit only tests text size at 100% interface scale. The app's own Settings also apply **interface scale** (75–150%) as `body.style.zoom`, on top of the **text size** (85–140%) through `--ts`. CSS media queries cannot see that zoom, so the CH151 compact rules keyed on `@media` stopped matching when the player zoomed the interface. With interface scale 125% at 1280x720, 1366x768, 1440x900 and 1920x1080 (and 150% at 1920x1080), or text size 140% at 1280x720:
- **Draft:** the legislative text box, the action bar and the ten suggestion chips fell under the bottom bar (base: text box 798–1023px vs bottom bar top 659px at 1280x720 / 125% interface scale; chips 1043–1183px); at 150% the action bar also wrapped to two rows.
- **Laws:** law titles wrapped to 2–3 lines and status cells overflowed at 1280x720 / 125% (base: 3 of 6 rows with an overflowing cell); the compact Enacted column was a fixed width, so "Q1 2031" wrapped onto two lines at 100% text.
- **Legislature:** the four Chamber figures left a 3+1 orphan at the effective width.

**Fix (presentation only):** `ch151-focus.js` now computes the effective width and height from the window size and the body zoom (and reads `--ts`) and marks the root with `data-ch151-compact / short / narrow / tight / stack / snug / tiny`. It updates on load, resize, Settings changes (style observer) and after each render. `ch151-focus.css` replaces the old media queries with these markers:
- the Draft compact spacing and text box height are kept, with a `tiny` floor (80px, still shaped by the text size) that keeps the editor and chips above the bottom bar;
- when the Draft main column is under 900px effective, the editor and the side cards stack; between 900 and 1060px the side cards narrow to 240px so the action bar stays on one row;
- when the Laws register column is under 1120px effective it stacks above the detail pane;
- suggestion chips use compact 5px padding and 1px gaps (10 chips fit one row at 1440x900 and 1920x1080 / 125%; two rows at 1280x720);
- the compact register columns follow the text size: Law / Enacted `calc(62px + 54px × (ts − 1))` / Level `calc(37px + 23px × (ts − 1))` / Status `minmax(116px, 1.1fr)` with 6px gaps, so the title, "Q1 2031" and the "Expired or ended" chip each stay on one line from 100% to 140% text.
The 1440x900 / 100% banner stays 128px and all text sizes still follow Settings unchanged.

After values at the App Settings matrix (receipt `settingsScale`):

| Viewport | Settings | Text box (px) | Chips rows / last bottom vs bar | Banner (px) | Laws rows (title/date/overflow) |
|---|---|---|---|---|---|
| 1280x720 | scale 125%, text 100% | 130 | 2 rows, 647 vs 659 | 46 | 6 × 1/1/0 |
| 1280x720 | scale 125%, text 125% | 100 | 2 rows, 652 vs 657 | 54 | 6 × 1/1/0 |
| 1440x900 | scale 125%, text 125% | 175 | 2 rows, 788 vs 837 | 54 | 6 × 1/1/0 |
| 1920x1080 | scale 125%, text 125% | 191 | 1 row, 758 vs 1017 | 54 | 6 × 1/1/0 |
| 1280x720 | scale 100%, text 140% | 150 | 2 rows, 657 vs 666 | 47 | 6 × 1/1/0 |

Before the fix the same five configs all had the text box ending below the bottom bar (1023 > 659, 1079 > 657, 1135 > 837, 1154 > 1017, 840 > 666) and every suggestion row cut (`allInVp: false`). Before/after Laws values are in the receipt: at 1280x720 / 125% three rows of six wrapped a title onto two lines and three cells overflowed; after the fix every row is 1 line with 0 overflow.

**Limits:** 1280x720 at 150% interface scale leaves an effective 853x480 window; the editor scrolls normally there (controls stay reachable and nothing overlaps), but the first-screen fit rule is not claimed for that extreme combination. 1920x1080 at 150% (effective 1280x720) fits (chips [7,3], last bottom 997 vs bar 1000 at 140% text).

### 22. Tests for the App Settings matrix
`candidate-qa/ch151-draft-laws-legislature.cjs` now runs five extra App Settings configs (1280x720 scale 125% text 100%; 1280x720 scale 125% text 125%; 1440x900 scale 125% text 125%; 1920x1080 scale 125% text 125%; 1280x720 scale 100% text 140%), each in before and after mode, and records them under `settingsScale` in the receipt:
- Draft editor, action bar, status line and all ten suggestion chips stay on the first screen; the banner title stays visible; clipping scans stay clean.
- Analyze and Review keep focus and land on the right control (Review focuses File this bill) in the zoomed/stacked layout.
- Laws titles, "Q1 2031" dates and status chips stay on one line with no cell or header overflow; the detail pane never clips its buttons.
- Recorded division count labels stay inside their cells on one line; Chamber figures stay balanced (2x2 at 1280/1440, 4 in a row at 1920) inside the column with aligned numbers.
- Save/RNG/view parity holds before = after at every checkpoint.
The harness is now **488 checks, 0 failures, 60 screenshots**; `verify-ch151.cjs` asserts the five settings configs and their results. The runtime pins were refreshed (2089 entries), `ch149-interface-refinement.cjs` still passes (**1238 checks, 0 failures, 35 screenshots**), and the focused node suites pass (including `tests/realism-ch149.test.js`, 8 tests). The focus script now also guards its marker code so the minimal node-VM test DOM (which has no `hasAttribute`) loads it without error.

### 23. Legislature: U.S. House seating plan drew 435 seat tiles too small to read
The shared hemicycle gives the U.S. House (435 seats) the minimum tile size (2.4 SVG units). On a 1280x720 screen the plan is 418 px wide (0.653 scale), so each seat tile measured only 2.07 px (bounding box) and the 435-seat plan read as faint dotted arcs instead of a red/blue seating chart; at 1440x900 the tiles were 2.74 px.

**Fix (presentation CSS only):** in section 22 of `ch151-focus.css`, the seat tile, hit area, selection ring and player marker of the U.S. House seating SVG (`aria-label="U.S. House seating"`) are scaled 2.2x around each seat's own centre; the 1 px decorative seat edge is not drawn at this size. The U.S. Senate (100 seats) and the state chambers already draw 5-12 px tiles and are unchanged.

| Config | Base tile (px) | After tile (px) | Seats | Closest seat centres | Clearance after | Inside plan |
|---|---|---|---|---|---|---|
| 1280x720, 100% and 125% | 2.07 | 4.55 | 435 | 8.81 px | 1.44 px | yes |
| 1440x900, 100% and 125% | 2.74 | 6.02 | 435 | 11.65 px | 1.90 px | yes |

Tile sizes are bounding boxes of the rotated seats (`minW`/`minH`); `maxDim` is 7.37 px at 1280 and 9.75 px at 1440, below the nearest seat-centre distance, so no two seats touch. The five App Settings configs keep the same guards (tiles 4.55-8.10 px, all 435 inside the plan).

### 24. Legislature: a U.S. Senator's five "THE CHAMBER" figures left "Your schedule" alone on a second row
For a player seated in the U.S. Senate the figures show five cards (Seats, Majority, Cloture, Projected yea, Your schedule). The shared auto-fit grid fits four 118 px tracks at 1440x900 (a 590 px centre column), so at both 100% and 125% text the fifth card wrapped to a second row alone: 4 + 1.

**Fix:** `ch151-focus.js` sets `data-ch151-five` when the main column is narrower than 1320 px (five tracks do not fit); section 23 of `ch151-focus.css` gives a five-card `.lgx-figures` three equal columns. It lays out 3 + 2 at 1280 and 1440 and keeps all five across at 1920. Four-card sets (State House, State Senate, U.S. House) and the rules in section 11 are unchanged.

| Config | Base rows | After rows | After columns |
|---|---|---|---|
| 1280x720, 125% | 3 + 2 | 3 + 2 | 3 x 143 px |
| 1440x900, 100% | **4 + 1** | **3 + 2** | 3 x 188 px |
| 1920x1080, 100% | 5 | 5 | 5 x 153 px |

All five cards stay inside the column in every config. The test fixture moves the player into an open U.S. Senate seat with the game's own `seatPlayer("USS", target)` and `G.off = 5` in the browser only (no save or gameplay rule is changed).

### 25. Tests for the two chamber views
- Every main config switches to the U.S. House tab, measures all 435 tile bounding boxes and the nearest seat-centre distance, then returns to the State House. After: `minW/minH >= 4.4`, `minCentreDist > maxDim + 0.8`, all tiles inside the plan; base: tiles below 3 px. Screenshots `legislature-house` (all four configs, before and after).
- A separate U.S. Senate member fixture (1280x720 125%, 1440x900 100%, 1920x1080 100%, before and after; receipt `chambersExtra`) checks the five cards, balanced rows inside the column (3 + 2 at 1280/1440, 5 across at 1920) and proves the base 4 + 1 orphan at 1440. Screenshots `senate-figures`.
- Harness total: **506 checks, 0 failures, 74 screenshots**; `verify-ch151.cjs` asserts the new measurements (exit 0). `ch149-interface-refinement.cjs` still passes (**1238 checks, 0 failures, 35 screenshots**), and the focused node suites pass (`tests/drafting.test.js` 18, `tests/chamber-ch67-workspaces.test.js` 7, `tests/chamber-ch70-desktop.test.js` 6, `tests/realism-ch149.test.js` 8; 0 failures). The runtime pins were refreshed (2089 entries).

## Official visual audit

The repository's objective audit (`tools/qa/visual-audit.js`) was extended with `draft` and `laws` scenarios in `tools/qa/visual/scenarios.js` (Draft with two saved drafts, Laws with three enacted state laws) so the same system checks all three owned screens. Command:

```
NODE_PATH=<node_modules with playwright> node tools/qa/visual-audit.js --game --root=desktop-preview --scenarios=draft,laws,legislature --views=desktop --out=<dir>
```

- **Before** (`audit/before-legislature-findings.json`, Legislature only, 4 views): 16 findings — 5 high `clip.text` on the shared rail footer labels, 1 medium `section.empty` on the Caucuses heading, 1 low `state.colour-only` on the selected chamber tab, 9 low `target.small` on the disclosure summaries.
- **After** (`audit/after-findings.json`, Draft + Laws + Legislature, 18 views: 1440, 1920, 2560, 125% and 150% text, panes; re-run after sections 23–24): 18 views, **18 findings, 0 for review**: 0 `state.colour-only`, 0 `target.small`, 0 `section.empty`, 0 contrast or overflow findings on the three screens. The 18 remaining findings are all in the shared shell and owned by another lane: 15 high `clip.text` on the five rail footer labels (`lg-paper.css` visually-hidden `span` labels inside icon buttons that already carry `aria-label` and `title` — the audit treats the 1px clipped screen-reader text as cut text) and 3 medium `clip.text` where the shared command bar `#bar .nx` clips "Next: General election · Q4 2028" by 2.2px at 2560 (`ch146-desktop-polish.css`). Neither shared file was edited.

Audit screenshots are kept as `audit/before-legislature-w1440.png` and `audit/after-legislature-w1440.png`, `after-legislature-text125.png`, `after-draft-w1440.png`, `after-laws-w1440.png`.

## Keyboard navigation and controls (verified unchanged/working)

- Tab walks (focus ring, inside the main viewport, clear of the command bar) with **0 bad stops** in every config: Draft editor 20 stops, Draft analysis 21, Draft final check 22, Laws 16, Legislature after filing 32, Legislature with routine business and division names open 36. The base also passed these walks; the fix keeps them. The analysis heading is a programmatic focus target (`tabindex="-1"`), so it is not added to the Tab order.
- Laws: search (`#ch67-q`) filters in place and keeps focus; status chips toggle with Enter, keep focus and restore rows; law rows switch the detail pane and keep focus on the row; "Measured outcomes and laws passed without you" opens with Enter and keeps focus on its summary.
- Legislature: chamber tabs keep focus and switch chambers; "Routine business" and "Names by recorded vote" open with Enter and keep focus on their summary; the division name search filters in place and keeps focus; the drawer opens with focus on its Close button.
- No horizontal overflow (`main.scrollWidth - clientWidth <= 1`), no clipped controls or clipped text in the Draft editor, Draft analysis/check states, Draft saved drafts (including a long title), Laws (full list, filtered, and no-match search), or Legislature after filing / with the campaign open. Every bill-card stage tracker in the Legislature (including the cards loaded under Routine business) shows five unclipped, non-overlapping stages inside its card.
- Draft saved drafts: deleting the last saved draft with Enter focuses **New draft**; deleting one draft focuses the next saved draft's **Open** button.
- Newly filed bills appear in the Legislature with the same title, state and stage in both modes.

## Save and RNG parity

The same keyboard action sequence runs in "before" and "after". At every checkpoint (fixture, analyzed draft, filed bill, final) the saved game text hash and length, the RNG state `R`, and the view text hash are identical:

| Checkpoint | Save length | Save hash | RNG `R` | View text hash (both modes) |
|---|---|---|---|---|
| Fixture | 682706 | `26fee7d8` | 171745182 | `ba64f77f` |
| Draft analyzed | 682706 | `26fee7d8` | 171745182 | `af381be4` |
| Bill filed | 683195 | `ad8fa1b5` | 171745182 | `9856ee02` |
| Final (saved drafts removed, accepted revision) | 683109 | `674adaa1` | 171745182 | `e43fe0f2` |

These values are identical in all four configs and in both before/after runs. The fix is presentation-only. The extra delete-last and long-title save checks run after the final checkpoint and use the same actions in both modes.

## How to reproduce

```
NODE_PATH=<node_modules with playwright> node candidate-qa/ch151-draft-laws-legislature.cjs desktop-preview docs/ch151-draft-laws-legislature/shots docs/ch151-draft-laws-legislature/receipt.json
node candidate-qa/verify-ch151.cjs
node tests/drafting.test.js
node tests/chamber-ch67-workspaces.test.js
node tests/chamber-ch70-desktop.test.js
```

## Evidence

- `receipt.json` — 506 checks, 0 failures, full before/after measurements for all four configs plus the five App Settings configs (`settingsScale`) and the three U.S. Senate member configs (`chambersExtra`).
- `audit/` — official visual-audit before/after findings (JSON) and screenshots for Draft, Laws and Legislature. The after run was refreshed after sections 23–24: same 18 views, same 18 shared-shell findings (0 for review on the three owned screens).
- `shots/before/` and `shots/after/` — 74 screenshots (Draft editor/saved drafts/analysis at all four configs/final check, Legislature after filing / recorded division / U.S. House seating / campaign open / profile drawer, Laws top and detail bottom, and the U.S. Senate member figures at 1280/1440/1920).
- `SHA256SUMS.txt` — checksums of the evidence files.

## Notes and limits

- Shared navigation, History, Courts and Energy were not edited. CH149's `snap()/restore()` and `ch149-interface-refinement.*` were not modified; the CH151 script wraps `render()` after CH149 and only acts on the three owned screens.
- The CH151 stylesheet and script are loaded last in `desktop-preview/index.html`; both new files are in the runtime inventory and the launcher pin in `desktop-preview/tools/runtime-profile/launch.cjs` was refreshed (2089 entries).
- The Draft banner subtitle ("Draft, analyze and introduce bills. Every provision is explained, costed and counted.") is hidden only at short desktop heights (up to 820 px), the same treatment the Stories banner already uses; it returns at 1440x900. The banner title, kicker and painting stay visible.
- Observed but not edited (shared shell, owned by another lane): the floating "Open your desk" button from `shellDecH` overlaps the bottom-left of the Laws list and other screens at 1280x720 with 125% text. It belongs to the shared command bar, so it was left for its owner.
- Three text-only rendering changes are included beyond the stylesheet and focus script: `src/legislature.js` (projected bill title ellipsis), `src/policy.js` ("point" / "points" in the income-tax provision description) and `src/screens.js` ("1 event" / "N events"). Their runtime inventory hashes and the launcher pin were refreshed with `src/ch151-focus.css` (still 2089 entries); the gameplay suites listed above pass. The small dot after each provision's status chip is the intended support-level badge (● fully supported) from `badge()`, not an artifact.
- Draft editor at heights up to 900px (sections 5, 17 and 21): the banner stays compact only up to 820px; at 1440x900 the full banner is kept. Section 17 shortens the text box and hides the helper sentence under the chips; section 21 makes the same rules respond to the app's interface scale and text size (effective width/height markers). At 100% interface scale the text box is 209px at 1440x900/100%, 162px at 1440x900/125%, 164px at 1280x720/100%, 150px at 1280x720/125%; at 125% interface scale it is 130px (text 100%) and 100px (text 125%) at 1280x720, and 175px at 1440x900/125%. Font sizes follow the text-size setting unchanged. At 1440x900 and 1920x1080 the ten chips fit one row; at 1280x720 they use two rows, all above the bottom bar.
- The harness accepts `CH151_PORT` (default 48051) so it can run beside another lane's copy of the same harness; the final evidence run (sections 23-25) used port 48053 with the default behaviour otherwise unchanged.
- Official visual audit (section "Official visual audit"): the only findings left after the fixes are shared-shell artifacts outside this lane — the rail footer's visually-hidden screen-reader labels (buttons already have `aria-label` and `title`) and a 2.2px clip on the command bar's next-election line at 2560px. They are recorded here and left for the shared-shell owner. `tools/qa/visual/scenarios.js` is QA tooling, not a runtime file, so it is outside the runtime inventory.
- Not merged; draft PR only. Owner review and merge decision remain with the owner.
