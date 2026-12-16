# Shared interface shell: design contract (Chamber 08)

Scope: the rail, status strip and time controls shared by every screen. Opt-in via Settings > Interface shell (`ST.shell`: 0 Current, 1 Ledger, 2 Dispatch). Default stays Current, byte-for-byte unchanged. No engine, save, spending or mobile change; `SAVE_VER` untouched (`ST` is a browser setting, not saved state).

## Files
- `src/lg-paper.css` (appended block, inside `@media (min-width: 620px)` since Chamber 11): all variant styling, scoped to `body[data-shell="a|b"]`.
- `src/ui.js`: small hooks (`data-key` on rail items, `shellAttrs()`, `shellDecH()`, B's `+1 year` label) and the Settings row, added by wrapping `setH()` after load.
- `index.html` and `src/menu.js` are intentionally not edited: other lanes' evidence tests pin their blobs, and `dev-toolkit-intel` requires every `src` file to be loaded from `index.html`. FB1 may move the block into its own stylesheet.

## Invariants (tested in `tests/shell-1216.test.js`)
1. Rendering never changes `G` or consumes `rnd()` (compared before and after rendering all 15 tabs).
2. All 15 destinations, the digit keys 1-0, `[` `]`, `N`, `Y`, `H`, `M` keep working; the skip link stays first in tab order, then rail, then status.
3. Every chrome text is at least 12 px (the Current shell has 10.5 and 11 px text); chrome contrast at least 4.5:1 (`qa/shell-1216/contrast.json`).
4. Every time control is on screen and hit-testable at 1280x720, 1440x900, 1920x1080, 2560x1440, at interface scale 125 and 150 percent, and for citizen, governor and president.
5. The decision chip equals `officeWork().total` and opens the Office tab. It reads state only.
6. Reduced motion is respected (B's rail expansion has no transition under `prefers-reduced-motion`).

## Shared language
- **Role-aware accent** (`body[data-off]`): state chamber green, Congress blue, governor brick, president gold, citizen/former slate. Accent marks the active destination, meters, the primary button and the decision count. Painted content keeps its own gold.
- **Status metrics are role-aware** (existing logic kept): approval for officeholders, name recognition for citizens; volunteers and allies replace budget and staff out of office.
- **One decision signal** in three places: rail Office badge, command chip, Office desk.
- Numerals tabular and lining. Labels sentence case in B, small caps in A.

## A: Ledger (register)
Labelled 184-200 px rail grouped by Career / Legislature / Government / The Nation / Information, number hints for shortcuts, utilities as a four-icon footer. Status strip 57 px, metric columns with hairline rules and a 3 px meter on the underline. Bottom command bar 49 px. Plate-shaped squared controls, serif numerals.

## B: Dispatch (command strip)
60 px icon rail that opens to 218 px on hover or focus (group labels appear on open). Status strip and time controls share one 52 px line; nothing is fixed to the bottom, so the full height belongs to the work. Pill controls, all-sans type. Under 1600 px the decision chip is count-only (tooltip and aria-label carry the words), the year button reads "+1 year" (aria-label "Advance a year"), and the next-event line shows only from 1700 px.

## Measured result (`qa/shell-1216/matrix-final.json`, content height = window minus chrome)
| Window | Current | A Ledger | B Dispatch |
|---|---|---|---|
| 1280x720 | 544 | 614 | 668 |
| 1440x900 | 735 | 794 | 840 |
| 1920x1080 | 915 | 974 | 1020 |
| 2560x1440 (auto scale 1.33) | 1221 | 1299 | 1361 |
At browser zoom 150 percent (960x600 css) content is 401 / 447 / 504; at 200 percent (720x450) the existing responsive shell applies to all three (235 / 212 / 235, see critique C-6).
Render cost, 40 renders, Office tab, 1440x900 (`perf.json`): median 5.6 / 5.2 / 5.5 ms; tab switch median 8.3 / 7.3 / 6.5 ms. DOM nodes 660 / 663 / 663.

## Reproduce
`node --test tests/shell-1216.test.js`; `node tools/qa/shell-1216/matrix.cjs --tabs=Office,People --roles=governor --variants=0,1,2`; `perf.cjs`; `contrast.cjs`. Play it: open `index.html`, start a career, Settings > Interface shell.

## Chamber 11 amendments (see CH11-HARDENING.md)
- Shells apply from 620 css px (200 percent zoom on a 1280 window), not 760.
- Invariant 7: no two blocks of the Office overlap and every desk control is hit-testable (4 sizes, 5 roles, 200 percent zoom), checked with a negative control.
- Invariant 8: every destination is reachable at 200 percent zoom (the rail scrolls); the active destination and the primary button use the role accent; the chip shows icon + real count.
- Dispatch has a pin to keep the menu open (`ST.rail`); 1700 px and wider open it by default.
