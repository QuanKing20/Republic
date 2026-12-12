# Legislature polish: independent review at `1926d740ec4ae7658d9b17dcde77bf20ac3af7b5`

PR #193, compared against the accepted candidates at `b8009971be4504b0b65f541a7a1515ab74b67c5a`. This runner is my own: it boots its
own fixtures in Pennsylvania, mounts both directions into the shipped shell, measures the DOM, drives real pointer
and keyboard events, and wraps `whip`, `rnd` and `saveText` for the cost and state probes. The author's
`legislature-polish.js` is not used and its evidence is not read.

## The 27 goals, recomputed

| candidate | width | measurement | before | after | goal |
|---|---|---|---|---|---|
| M1 | 1440 | Order of business starts at | 471px | 457px | met |
| M1 | 1440 | Seating plan ends at | 843px | 776px | met |
| M1 | 1440 | Smallest type | 9.5px | 9.5px | met |
| M1 | 1440 | Text runs below AA | 0 | 0 | met |
| M1 | 1920 | Order of business starts at | 475px | 475px | met |
| M1 | 1920 | Seating plan ends at | 977px | 977px | met |
| M1 | 1920 | Smallest type | 9.5px | 9.5px | met |
| M1 | 1920 | Text runs below AA | 0 | 0 | met |
| M2 | 1440 | Order of business starts at | 354px | 354px | met |
| M2 | 1440 | Seating plan ends at | 531px | 531px | met |
| M2 | 1440 | Smallest type | 9.5px | 9.5px | met |
| M2 | 1440 | Text runs below AA | 0 | 0 | met |
| M2 | 1920 | Order of business starts at | 358px | 358px | met |
| M2 | 1920 | Seating plan ends at | 546px | 546px | met |
| M2 | 1920 | Smallest type | 9.5px | 9.5px | met |
| M2 | 1920 | Text runs below AA | 0 | 0 | met |
| M2 | 1440 | Orders column filled | 81% | 81% | met |
| M2 | 1920 | Orders column filled | 81% | 81% | met |
| M1 | 1440 | Public gallery is its own composition | yes | yes | met |
| M1 | 1920 | Public gallery is its own composition | yes | yes | met |
| M1 | 1440 | Live meeting is captioned | LIVE MEETING IN THE CHAMBER | LIVE MEETING IN THE CHAMBER | met |
| M1 | 1440 | Masthead height in a meeting | 40% of resting | 40% of resting | met |
| M2 | 1440 | Live meeting is captioned | RECORD OF MEETING | RECORD OF MEETING | met |
| M2 | 1440 | Masthead height in a meeting | 59.32% of resting | 59.32% of resting | met |
| M1 | both | Captures with a clipped block or AA failure | 0 | 0 | met |
| M2 | both | Captures with a clipped block or AA failure | 0 | 0 | met |
| both | both | Clicked controls that act on the model | 18/18 | 18/18 | met |

**27/27 goals met**.

## My own before/after screenshots

Share of each frame that changed, threshold 8/255 per channel:

| capture | changed |
|---|---|
| rep-71-M1@1440 | 13.98% |
| rep-71-M1@1920 | 0% |
| rep-71-M2@1440 | 0% |
| rep-71-M2@1920 | 0% |
| sen-92-M1@1440 | 13.29% |
| sen-92-M2@1440 | 0% |
| chair-118-M1@1440 | 14.01% |
| chair-118-M2@1440 | 0% |
| ush-143-M1@1440 | 13.58% |
| ush-143-M2@1440 | 0% |
| uss-166-M1@1440 | 12.92% |
| uss-166-M1@1920 | 0% |
| uss-166-M2@1440 | 0% |
| uss-166-M2@1920 | 0% |
| obs-188-M1@1440 | 0% |
| obs-188-M1@1920 | 0% |
| obs-188-M2@1440 | 0% |
| obs-188-M2@1920 | 1.03% |
| meet-154-M1@1440 | 0% |
| meet-154-M2@1440 | 0% |

Distinctness, same revision: b8009971-M1vM2@1440 62.93% · b8009971-M1vM2@1920 68.14% · 1926d740-M1vM2@1440 62.93% · 1926d740-M1vM2@1920 68.14%.

## Cost and state

| | before | after |
|---|---|---|
| clicked controls that act on the model | 18/18 | 18/18 |
| median render + mount, shipped | 16.8 ms | 17.6 ms |
| median render + mount, M1 | 28.4 ms | 27.4 ms |
| median render + mount, M2 | 30.4 ms | 32.1 ms |
| `whip()` calls per M1 render | 6 | 5 |
| `whip()` calls per M2 render | 6 | 5 |
| `rnd()` draws during a render | 0 / 0 | 0 / 0 |
| read-only render, byte-identical save (M1 / M2) | yes / yes | yes / yes |
| twelve quarters with the page drawn = without it (M1 / M2) | yes / yes | yes / yes |
| page errors | 0 | 0 |

## Role authorization

| role | candidate | member controls | gallery notice | reads as no seat |
|---|---|---|---|---|
| president:M1 | M1 | none | no | yes |
| president:M2 | M2 | none | no | yes |
| governor:M1 | M1 | none | no | yes |
| governor:M2 | M2 | none | no | yes |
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
