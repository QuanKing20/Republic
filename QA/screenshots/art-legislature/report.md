# Legislature institutional pilot — evidence

Two independent compositions of the shipped Legislature workspace, measured against the shipped screen.
Gate: `node tools/qa/art-director/legislature-parity.js` · Before/after: `node tools/qa/art-director/legislature-polish.js`
Tests: `node --test tests/art-director-legislature.test.js`

- **M1 — The Division Floor**: a dark chamber. The recorded division is the public record at the top, with the
  chamber's arithmetic beside it; the member's order of business stands beside the room, not under it; committees,
  caucuses, leadership and the record follow below. Out of office it becomes a visitors' gallery with its own page.
- **M2 — The Order Paper**: a legislative paper. Numbered orders of the day, chamber business with the whip's
  projection, committee notices, members' notices, leadership, and a margin carrying the chamber, the arithmetic and
  a compact division box.

Neither is Executive L's reading column. Both call the game's own `hemi()`, `bCard()`, `convoH()` and `stages()`;
neither adds saved state, consumes a random number or creates a person while rendering.

## The polish pass, measured

`evidence-before.json` is this same runner on the accepted candidates at `1ebde832` (`LEG_BASELINE=1`);
`evidence.json` is the polish run. `polish.json` / `polish.md` recompute every goal from the two files and fail when
one did not move.

| | before | after |
|---|---|---|
| M1 order of business starts at (1440 / 1920) | 920px / 1169px | **377px / 381px** |
| M1 seating plan ends at (1440 / 1920) | 831px / 1080px | **752px / 886px** |
| M2 seating plan ends at (1440 / 1920) | 856px / 871px | **440px / 455px** |
| M2 smallest type | 8.5px | **9.5px** |
| M2 orders column filled (1440 / 1920) | 50.5% / 49.7% | **75.7% / 81.4%** |
| M1 public gallery is its own composition | no | **yes** |
| Live meeting captioned | no | **yes** (both) |
| Masthead height in a meeting (M1 / M2) | 100% / 100% of resting | **40% / 59%** |
| Text nodes below AA | 0 | 0 |
| PR #187 common gates | 24/24 each | 24/24 each |
| Clicked controls acting on the model | 18/18 | 18/18 |

Capture difference between the accepted design and this one, same fixture and state: **37.9%** (M1) and **18.3%**
(M2) at 1440; 41.7% and 17.6% at 1920. The floor changes its composition; the paper keeps its layout and changes its
furniture, its fields and its lower half.

## Preservation

| | Result |
|---|---|
| PR #187 contract, `functionalGate` | **pass** for M1 and M2 at 1440×900 and 1920×1080 (`failed: [], missing: []`) |
| Gameplay handler parity | 0 missing in 14 fixture × candidate rows; 8–9 families each (2 named relocations: chamber tabs, bill row) |
| Clicked interactions | 18/18 act on the model (chamber, filter, open bill, vote, dossier, committee request, caucus join, hearing, end meeting — each candidate) |
| Text contrast | 0 text nodes below AA in 20 measurements |
| Reach | 0 unreachable controls (every control scrolled to centre and hit-tested) |
| Overflow / clipping | 0 px sideways in 20 measurements; 0 clipped text nodes |
| Read-only rendering | `saveText` identical before/after; no person created or removed |
| Saves | byte-identical round trip, `SAVE_VER` 11 |
| Distinctness | M1 vs M2 differ over **63.3%** of the 1440 capture (68.4% at 1920); production vs M1 56.9% / 56.1% |
| Render cost (median of 5, same state) | shipped 8.2 ms · M1 16.9 ms · M2 14.1 ms (each includes `render()` + mount; varies run to run) |
| Production diff since `8cb41169` | none (`src/`, `index.html`, `assets/`, the Executive L/L2 prototypes) |

Fixtures: state representative, committee chair, state senator, U.S. House member, U.S. Senator, out of office,
and a live negotiation. The recorded division, majority, projection, seats and schedule slots on the page are read
back from the model and asserted.

## Files

`evidence.json` carries every measurement, receipt, interaction result, model reading, capture hash and source blob.
`evidence-before.json` is the accepted baseline. `polish.json` / `polish.md` are the comparison. The 30 current
captures and 30 `before-*` captures are the shipped screen and both candidates in the listed fixtures at 1440×900
and 1920×1080.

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
   re-inked for each surface.
7. **The chamber-business projection costs render time** (five `whip()` calls per render). It is the reason M1's
   median rose; a production integration should compute it once per quarter, not once per render.
8. No phone or tablet work (desktop-first directive); no spending; no merges.
