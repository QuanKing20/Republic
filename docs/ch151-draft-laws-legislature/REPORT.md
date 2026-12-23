# CH151 — Draft, Laws and Legislature interface audit (Freebuff)

- **Repository:** `QuanKing20/Republic`
- **Base:** `b76f931125477db4f5e2cbd51a1f94b59eca430a`
- **Branch:** `freebuff/ch153-draft-laws-legislature-1223` (carried forward from #638 onto CH152 `b76f931125477db4f5e2cbd51a1f94b59eca430a`; draft PR against `chatgpt/ch152-gameplay-desktop-1223`; no merge, no self-approval)
- **Scope owned:** Draft, Laws and Legislature screens only — presentation CSS, presentation-only focus continuity and their tests. Shared navigation, History, Courts and Energy were left to the owner. No gameplay state, rules, saves, portraits, generated art, spending or paid services were touched.

## Carry-forward onto CH152

CH152 changed the Laws workspace to mount only the selected detail pane (`chamber-ch67.js`) and added `src/ch152-desktop-density.css`. The same CH151 stylesheet and focus script are loaded after `ch152-desktop-density.css` and after `ch149-interface-refinement.js`; no CH152 or CH150 code was changed. The runtime inventory now has **2089** entries (CH152's 2087 plus the two CH151 files). The full harness was re-run on the CH152 build: **282 checks, 0 failures, 40 screenshots**, including the carried-forward Laws selection check against the lazy detail pane.

## What was done

1. Audited the **Draft**, **Laws** and **Legislature** tabs at 1280x720 and 1440x900 with 100% and 125% text, using a populated fixture (six state laws in force/scheduled/expired/enjoined/repealed, saved drafts, an analyzed and filed player bill, a recorded division, routine business).
2. Proved and fixed four defects with one last-loaded stylesheet (`desktop-preview/src/ch151-focus.css`) and one presentation-only focus script (`desktop-preview/src/ch151-focus.js`). No gameplay script was edited.
3. Added `candidate-qa/ch151-draft-laws-legislature.cjs`: each config opens the same fixture twice — "before" (CH151 stylesheet disabled, CH151 script skipped) and "after" (the build) — and compares geometry, keyboard behavior, parity and screenshots. **282 checks, 0 failures, 40 screenshots.**
4. Focused regressions pass: `tests/drafting.test.js`, `tests/chamber-ch67-workspaces.test.js`, `tests/chamber-ch70-desktop.test.js`, `tests/realism-ch149.test.js`, `tests/desktop-successor.test.js`, `tests/tech-desktop.test.js`. The existing desktop interface gate `candidate-qa/ch149-interface-refinement.cjs` also passes unchanged on this build: **1216 checks, 0 failures, 35 screenshots**.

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
| Draft **Analyze bill** | `BODY` | **Analyze bill** button |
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

## Keyboard navigation and controls (verified unchanged/working)

- Tab walks (focus ring, inside the main viewport, clear of the command bar) with **0 bad stops** in every config: Draft editor 20 stops, Draft analysis 21, Draft final check 22, Laws 16, Legislature after filing 32, Legislature with routine business and division names open 36. The base also passed these walks; the fix keeps them.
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
| Final (saved drafts, accepted revision) | 683255 | `8a8a6c94` | 171745182 | `5e4a9748` |

These values are identical in all four configs and in both before/after runs. The fix is presentation-only. The extra long-title save check runs after the final checkpoint and uses the same actions in both modes.

## How to reproduce

```
NODE_PATH=<node_modules with playwright> node candidate-qa/ch151-draft-laws-legislature.cjs desktop-preview docs/ch151-draft-laws-legislature/shots docs/ch151-draft-laws-legislature/receipt.json
node candidate-qa/verify-ch151.cjs
node tests/drafting.test.js
node tests/chamber-ch67-workspaces.test.js
node tests/chamber-ch70-desktop.test.js
```

## Evidence

- `receipt.json` — 282 checks, 0 failures, full before/after measurements for all four configs.
- `shots/before/` and `shots/after/` — 40 screenshots (Draft editor/saved drafts/analysis/final check, Legislature after filing / campaign open / profile drawer, Laws top and detail bottom).
- `SHA256SUMS.txt` — checksums of the evidence files.

## Notes and limits

- Shared navigation, History, Courts and Energy were not edited. CH149's `snap()/restore()` and `ch149-interface-refinement.*` were not modified; the CH151 script wraps `render()` after CH149 and only acts on the three owned screens.
- The CH151 stylesheet and script are loaded last in `desktop-preview/index.html`; both new files are in the runtime inventory and the launcher pin in `desktop-preview/tools/runtime-profile/launch.cjs` was refreshed (2089 entries).
- Not merged; draft PR only. Owner review and merge decision remain with the owner.
