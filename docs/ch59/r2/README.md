# CH59-R2: two distinct compact layouts for Economy, Energy and History (continues #347 from 000ae8ba)

Internal review package. Default off; no production merge. Choose a layout with `?ch59=on&ch59v=A` or `&ch59v=B`; **Alt+Shift+H** cycles R1, A, B in the running game (re-renders, state untouched). `ch59v` alone, without `ch59=on`, changes nothing (verified). R1 accessibility fixes are unchanged and still apply.

## Why R1 was replaced as the target
Measured, first viewport at 1440×900, 3 seeds (5, 11, 23), dense: the full-width R1 Economy chart ends at y 968 under a footer at y 851 (cut off), R1 Energy fits only in 2 of 3 cases. The dead-zone percentage in R1 was the wrong target. R0's Economy chart did fit (373–681), so R1 regressed that.

| Layout | Economy chart fully above footer (12 captures: 3 seeds × dense/sparse × 4 sizes) | Energy chart fully above footer (12) | @1440×900 Economy / Energy |
|---|---:|---:|---|
| Original | 3 / 12 | 6 / 12 | N N N / N N N |
| R0 | 9 / 12 | 12 / 12 | Y Y Y / Y Y Y |
| R1 | 3 / 12 | 8 / 12 | N N N / N Y Y |
| **A** | **12 / 12** | **12 / 12** | Y Y Y / Y Y Y |
| **B** | **12 / 12** | **12 / 12** | Y Y Y / Y Y Y |

"Complete" means the chart block (axes, dates and legend) lies between the top bar and the quarter bar. Controls clipped by the bottom bar: 0 for every layout. History has no chart; its first-viewport content is listed below.

## The two layouts
| | A | B |
|---|---|---|
| **Economy** | Terminal: headline chart left; right a ladder of the six indicators, each row carrying its own one-year change. The separate "One year of change" table repeated the same four numbers, so its tiles were merged into the ladder rows (the caveat sentence stays as a note). | Briefing desk: the six dated briefing notes lead on the left; chart on the right with the indicators as a compact tape under it. |
| **Energy** | Supply stack: generation chart and power-plant table (capacity, share, running) on the left; status lamps (red edge = flagged) and the project queue on the right. | Reserve board: a status rail on the left, generation chart over plant table in the centre, project queue on the right. |
| **History** | Chronicle grid: service record and career timeline side by side, votes beside laws and allies, all in the first screen at 1440. | Timeline strip: record across the top, a horizontal timeline, then votes beside laws and allies. |

All original values, labels, tabs, search and actions remain. Nothing was invented.

## History: are the two same-quarter events a duplicate?
Checked in source: "Elected: legislative seat, 2028" comes from the milestone log (`G.ms`) and "Won the legislative seat race" from the career log (`me.car`, written in `career.js`). They are two records of one election outcome. They are **kept**; the second line simply omits the repeated quarter label (grouped under one date, still present for screen readers).

## Evidence
- `screens/` (120 JPEGs, seed 5): original, R0, R1, A, B × Economy, Energy, History × dense/sparse × four sizes. `sheet-dense.jpg`, `sheet-sparse.jpg` contact sheets at 1440×900. `r2-measurements.json`: every run (3 seeds).
- `r2verify.json`: axe on the whole page, variants A and B, dense and sparse, three tabs: **0 findings**; G and `rnd()` parity 12/12; 0 controls missing; real clicks on Your state and Policy; vote search typed in; Tab reaches the tab bar; Alt+Shift+H sequence A, B, R1 with state unchanged; default-off check.
- Tests: `tests/chamber-ch59-analytic-layouts.test.js`, 7 pass.

## Limits
Dead zones were not the target here; lower pages of A and B still have unequal card heights. Three seeds, one machine, no real browser zoom, no human visual review: choosing A or B is the owner's call. Courts, Justice, Stories, Laws unchanged from R1.
