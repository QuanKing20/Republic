# CH59-R1: analytical screen visual polish (continues #347 from 192051dc)

Internal review package, default off (`?ch59=on`), no production merge. Source, saves, assets, CH58 overlay untouched.

## Measured finding about R0 (stated plainly)
`tools/qa/ch59/blank.cjs` samples a 24 px grid across the whole main column and counts points not covered by a card, tile, tab bar or heading ("dead zone"). Mean of dense and sparse states over the four desktop sizes:

| Screen | Original (`?ch59=off`) | CH59 R0 (192051dc) | CH59-R1 |
|---|---:|---:|---:|
| Justice | 37.0% | 38.5% | **17.1%** |
| Economy | 23.6% | 36.0% | **21.7%** |
| Energy | 26.6% | 33.6% | **19.3%** |
| History | 28.2% | 57.4% | **30.8%** |
| Stories | 56.7% | 37.3% | 37.3% |
| Laws | 24.4% | 31.0% | 23.3% |

R0's fixed grid rows made Economy, Energy, History and Justice worse than the original (the coordinator's observation is confirmed). R1 beats the original on Justice, Economy, Energy and Laws. **History is still 2.6 points worse than the original** (30.8 vs 28.2): its content is short and the right column ends early; an attempt to split the voting card across columns cut the card border and was reverted. Stories keeps the R0 gain; remaining blank is the page below the last card in a sparse game.

## What changed
- Economy, Energy, History: the report is a flowing two-column layout (CSS columns); header, tabs, tape or lamps, and the headline chart/service record span the page, every other card flows into free space with no fixed rows. The one-year-change table is now a full-width strip above the headline chart.
- Energy: six status lamps across the top, then Briefing, plants, generation chart, pipeline and institutions flow in two balanced columns.
- Justice: a small wrapper (`.ch59-top`, built from existing nodes) holds the measure ledger, the brief and the draft actions; charts and institutions flow below. History: the career timeline is moved to lead the flowing cards.
- Shell (reproduced on V8.4.2 with the overlay off, fixed only with `?ch59=on`): `button.dec` accessible name now starts with its visible text (badge digit drawn by CSS; label "3 decisions waiting, open your desk"); `aside.rail` and the `#bar` region have names; the Designs dialog buttons were 1.37:1 (`#fff4d9` on `#f4cd85`), now dark ink `#1b1204` on the same gold. Whole-document axe for those rules: off 1 + 1 + 2 + contrast 2 findings, on **0**.

## Evidence
- `screens/`: before (R0) and after (R1), 1280×720, 1440×900, 1920×1080, 2560×1600, dense and sparse, six tabs (96 JPEGs) with measurements.
- `verify.json` (rerun on the final build): axe 0 on 12 pages; G and `rnd()` parity on 12; 0 missing controls; keyboard to new buttons; **real keyboard (Enter on a focused decisions button) and real mouse click** both open the desk; emulated 125/150/200% zoom no overflow (emulated, not real zoom).
- Tests: `tests/chamber-ch59-analytic-layouts.test.js` 7 pass.

## Limits
One seed, one machine, no human visual review; zoom emulated. History and sparse pages retain blank space. Courts, Executive, People, State untouched. Does not duplicate FB1's CH61 integration.
