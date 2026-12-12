# Legislature polish: independent review at `b8009971be4504b0b65f541a7a1515ab74b67c5a`

PR #193, compared against the accepted candidates at `1ebde8320d69b0f9a232e5fb174948ad8271f074`. This runner is my own: it boots its
own fixtures in Pennsylvania, mounts both directions into the shipped shell, measures the DOM, drives real pointer
and keyboard events, and wraps `whip`, `rnd` and `saveText` for the cost and state probes. The author's
`legislature-polish.js` is not used and its evidence is not read.

## The 27 goals, recomputed

| candidate | width | measurement | before | after | goal |
|---|---|---|---|---|---|
| M1 | 1440 | Order of business starts at | 1014px | 471px | met |
| M1 | 1440 | Seating plan ends at | 922px | 843px | **not met** |
| M1 | 1440 | Smallest type | 9.5px | 9.5px | met |
| M1 | 1440 | Text runs below AA | 0 | 0 | met |
| M1 | 1920 | Order of business starts at | 1263px | 475px | met |
| M1 | 1920 | Seating plan ends at | 1171px | 977px | met |
| M1 | 1920 | Smallest type | 9.5px | 9.5px | met |
| M1 | 1920 | Text runs below AA | 0 | 0 | met |
| M2 | 1440 | Order of business starts at | 338px | 354px | met |
| M2 | 1440 | Seating plan ends at | 947px | 531px | met |
| M2 | 1440 | Smallest type | 8.5px | 9.5px | met |
| M2 | 1440 | Text runs below AA | 0 | 0 | met |
| M2 | 1920 | Order of business starts at | 342px | 358px | met |
| M2 | 1920 | Seating plan ends at | 961px | 546px | met |
| M2 | 1920 | Smallest type | 8.5px | 9.5px | met |
| M2 | 1920 | Text runs below AA | 0 | 0 | met |
| M2 | 1440 | Orders column filled | 51% | 81% | met |
| M2 | 1920 | Orders column filled | 50% | 81% | met |
| M1 | 1440 | Public gallery is its own composition | no | yes | met |
| M1 | 1920 | Public gallery is its own composition | no | yes | met |
| M1 | 1440 | Live meeting is captioned | — | LIVE MEETING IN THE CHAMBER | met |
| M1 | 1440 | Masthead height in a meeting | 100% of resting | 40% of resting | met |
| M2 | 1440 | Live meeting is captioned | — | RECORD OF MEETING | met |
| M2 | 1440 | Masthead height in a meeting | 100% of resting | 59.32% of resting | met |
| M1 | both | Captures with a clipped block or AA failure | 0 | 0 | met |
| M2 | both | Captures with a clipped block or AA failure | 0 | 0 | met |
| both | both | Clicked controls that act on the model | 14/18 | 18/18 | met |

**26/27 goals met**; not met: seating-M1@1440.

Goals that were counted as met although the number moved the wrong way:

- `agenda-M2@1440`: 338 → 354.
- `agenda-M2@1920`: 342 → 358.

## My own before/after screenshots

Share of each frame that changed, threshold 8/255 per channel:

| capture | changed |
|---|---|
| rep-71-M1@1440 | 28.58% |
| rep-71-M1@1920 | 32% |
| rep-71-M2@1440 | 17.24% |
| rep-71-M2@1920 | 15.53% |
| sen-92-M1@1440 | 27.72% |
| sen-92-M2@1440 | 16.8% |
| chair-118-M1@1440 | 28.62% |
| chair-118-M2@1440 | 16.88% |
| ush-143-M1@1440 | 28.28% |
| ush-143-M2@1440 | 17.12% |
| uss-166-M1@1440 | 28.54% |
| uss-166-M1@1920 | 33.28% |
| uss-166-M2@1440 | 16.77% |
| uss-166-M2@1920 | 15.36% |
| obs-188-M1@1440 | 33.49% |
| obs-188-M1@1920 | 32.8% |
| obs-188-M2@1440 | 16.45% |
| obs-188-M2@1920 | 15.02% |
| meet-154-M1@1440 | 39.71% |
| meet-154-M2@1440 | 21.87% |

Distinctness, same revision: 1ebde832-M1vM2@1440 63.16% · 1ebde832-M1vM2@1920 68.47% · b8009971-M1vM2@1440 62.93% · b8009971-M1vM2@1920 68.14%.

## Cost and state

| | before | after |
|---|---|---|
| clicked controls that act on the model | 14/18 | 18/18 |
| median render + mount, shipped | 26.4 ms | 18.6 ms |
| median render + mount, M1 | 37.2 ms | 38 ms |
| median render + mount, M2 | 40.3 ms | 34.8 ms |
| `whip()` calls per M1 render | 1 | 6 |
| `whip()` calls per M2 render | 1 | 6 |
| `rnd()` draws during a render | 0 / 0 | 0 / 0 |
| read-only render, byte-identical save (M1 / M2) | yes / yes | yes / yes |
| twelve quarters with the page drawn = without it (M1 / M2) | yes / yes | yes / yes |
| page errors | 0 | 0 |

## Role authorization

| role | candidate | member controls | gallery notice | reads as no seat |
|---|---|---|---|---|
| president:M1 | M1 | **Draft a bill** | no | yes |
| president:M2 | M2 | **Draft a bill** | no | yes |
| governor:M1 | M1 | none | yes | yes |
| governor:M2 | M2 | none | yes | yes |
| state-senator-reading-house:M1 | M1 | **Draft a bill** | no | no |
| state-senator-reading-house:M2 | M2 | **Draft a bill** | no | no |

Fixture validity: rep-71 ✓, sen-92 ✓, chair-118 ✓, ush-143 ✓, uss-166 ✓, obs-188 ✓, meet-154 ✓.

## Page numbers against the model

- Every seat count and schedule slot drawn on the page matches the model in all 16 captures, at both revisions.

## Limits

- One state (Pennsylvania) and one seed per role; different margins, parties and mid-career transitions are unmeasured.
- The meeting fixture calls the game's own talk() but chooses the member and bill.
- The 27 goals are recomputed from my captures with the author's pass conditions; they are not the author's evidence.
- Rendering cost is measured on this Windows machine with a median of seven; it varies run to run.
