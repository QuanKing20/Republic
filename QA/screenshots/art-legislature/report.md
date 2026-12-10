# Legislature institutional pilot — evidence

Two independent compositions of the shipped Legislature workspace, measured against the shipped screen.
Gate: `node tools/qa/art-director/legislature-parity.js` · Tests: `node --test tests/art-director-legislature.test.js`

- **M1 — The Division Floor**: a dark chamber. The seating plan is the room; the recorded division is a board of
  four counts; the order of business, committees, caucuses and the division record sit below it; the numbers and
  leadership in a side rail.
- **M2 — The Order Paper**: a legislative paper. Numbered orders of the day, committee notices, members' notices,
  leadership and a whip's margin carrying the arithmetic, a compact division box and an engraved seating plan.

Neither is Executive L's reading column. Both call the game's own `hemi()`, `bCard()`, `convoH()` and `stages()`;
neither adds saved state, consumes a random number or creates a person while rendering.

## Measured

| | Result |
|---|---|
| PR #187 contract, `functionalGate` | **pass** for M1 and M2 at 1440×900 and 1920×1080 (`failed: [], missing: []`) |
| Gameplay handler parity | 0 missing in 14 fixture × candidate rows; 8–9 families each (2 named relocations: chamber tabs, bill row) |
| Clicked interactions | 18/18 act on the model (chamber, filter, open bill, vote, dossier, committee request, caucus join, hearing, end meeting — each candidate) |
| Text contrast | 0 text nodes below AA in 20 measurements |
| Reach | 0 unreachable controls (every control scrolled to centre and hit-tested) |
| Overflow / clipping | 0 px sideways in 20 measurements; 0 clipped text nodes |
| Read-only rendering | `saveText` identical before/after; no person created or removed |
| Saves | byte-identical round trip, 1,274,876 bytes, `SAVE_VER` 11 |
| Distinctness | M1 vs M2 differ over **64.04%** of the 1440 capture (69.18% at 1920); production vs M1 59.72% / 61.42% |
| Render cost (median of 5, same state) | shipped 7.4 ms · M1 11.9 ms · M2 12.4 ms (each includes `render()` + mount) |
| Production diff since `8cb41169` | none (`src/`, `index.html`, `assets/`, the Executive L/L2 prototypes) |

Fixtures: state representative, committee chair, state senator, U.S. House member, U.S. Senator, out of office,
and a live negotiation. The recorded division, majority, projection, seats and schedule slots on the page are read
back from the model and asserted.

## Files

`evidence.json` carries every measurement, receipt, interaction result, model reading, capture hash and source blob.
The 30 captures are the shipped screen and both candidates in the listed fixtures at 1440×900 and 1920×1080.

## Remaining weaknesses

1. **Opt-in QA only.** Nothing is wired into the shipped renderer; there is no settings toggle. Independent
   artistic acceptance is Freebuff 2's, as with Executive L/L2.
2. **One state, one seed per role.** The fixtures are Ohio careers advanced six quarters; the federal fixtures are
   also Ohio-rooted. Different states, parties, margins, budget crises and mid-career transitions are unmeasured.
3. **The meeting fixture is staged** (`talk()` opens a real conversation but the fixture chooses the member and bill).
4. **Caucuses may be fixture-built** when the cadence has not produced one by quarter 6; the shape is the model's own.
5. **Two relocations are named, not literal**: the chamber tabs (`CHV=`) and the per-bill open (`G.foc=`) are
   in-place picks, so opening a bill does not wipe the page. Production's `setPcm` still re-renders the whole page
   when a committee request changes (shipped behaviour; the mounted pilot is lost and remounted by the runner).
6. **Production bill cards are reused** inside both compositions, so their internal typography is the shipped card's,
   re-inked for each surface. A future integration should decide whether the card itself is redesigned.
7. **Contrast inside a live negotiation** was only measured on the M2 surface, where the meeting keeps dark-room
   inks on cream stock.
8. No phone or tablet work (desktop-first directive); no spending; no merges.
