# Legislature M1/M2 — before and after

Measured by `tools/qa/art-director/legislature-polish.js` from two runs of `legislature-parity.js`:

- **before** `1ebde8320d69b0f9a232e5fb174948ad8271f074` — the accepted candidates (PR #189), `LEG_BASELINE=1`
- **after** `1ebde8320d69b0f9a232e5fb174948ad8271f074` — this branch
- candidate source blobs: `93cd98bb0627` → `1f9bd5731281`

| candidate | width | measurement | before | after | goal |
|---|---|---|---|---|---|
| M1 | 1440 | Order of business starts at | 920px | 377px | met |
| M1 | 1440 | Seating plan ends at | 831px | 752px | met |
| M1 | 1440 | Smallest type | 9.5px | 9.5px | met |
| M1 | 1440 | Text nodes below AA | 0 | 0 | met |
| M1 | 1920 | Order of business starts at | 1169px | 381px | met |
| M1 | 1920 | Seating plan ends at | 1080px | 886px | met |
| M1 | 1920 | Smallest type | 9.5px | 9.5px | met |
| M1 | 1920 | Text nodes below AA | 0 | 0 | met |
| M2 | 1440 | Order of business starts at | 244px | 260px | met |
| M2 | 1440 | Seating plan ends at | 856px | 440px | met |
| M2 | 1440 | Smallest type | 8.5px | 9.5px | met |
| M2 | 1440 | Text nodes below AA | 0 | 0 | met |
| M2 | 1920 | Order of business starts at | 248px | 264px | met |
| M2 | 1920 | Seating plan ends at | 871px | 455px | met |
| M2 | 1920 | Smallest type | 8.5px | 9.5px | met |
| M2 | 1920 | Text nodes below AA | 0 | 0 | met |
| M2 | 1440 | Orders column filled | 50.5% | 75.7% | met |
| M2 | 1920 | Orders column filled | 49.7% | 81.4% | met |
| M1 | 1440 | Public gallery is its own composition | no | yes | met |
| M1 | 1920 | Public gallery is its own composition | no | yes | met |
| M1 | 1440 | Live meeting is captioned | (none) | Live meeting in the chamber | met |
| M1 | 1440 | Masthead height in a meeting | 100% of resting | 40% of resting | met |
| M2 | 1440 | Live meeting is captioned | (none) | Record of meeting | met |
| M2 | 1440 | Masthead height in a meeting | 100% of resting | 59.3% of resting | met |
| M1 | both | PR #187 common gates passed | 24/24 | 24/24 | met |
| M2 | both | PR #187 common gates passed | 24/24 | 24/24 | met |
| both | both | Clicked controls that act on the model | 18/18 | 18/18 | met |

## What changed in the picture

Share of each capture that differs between the accepted design and this one (same fixture, same state):

| capture | changed |
|---|---|
| rep-M1@1440 | 37.94% |
| rep-M2@1440 | 18.25% |
| rep-M1@1920 | 41.65% |
| rep-M2@1920 | 17.55% |
| uss-M1@1440 | 36.21% |
| uss-M2@1440 | 18.33% |
| uss-M1@1920 | 41.85% |
| uss-M2@1920 | 17.26% |
| obs-M1@1440 | 41.04% |
| obs-M2@1440 | 17.75% |
| obs-M1@1920 | 39.87% |
| obs-M2@1920 | 17.03% |
| meeting-M1@1440 | 46.06% |
| meeting-M2@1440 | 22.95% |
| chair-M1@1440 | 37.2% |
| chair-M2@1440 | 18.24% |
| sen-M1@1440 | 36.35% |
| sen-M2@1440 | 18.16% |
| ush-M1@1440 | 37.16% |
| ush-M2@1440 | 18.38% |

## Cost

Median render + mount, same state: production 7.1 ms → 8.2 ms; M1 12.1 → 16.9 ms; M2 16.6 → 14.1 ms. The compositions now draw a chamber-business table with the whip's projection, so they cost more than the accepted versions; they remain a QA prototype, not the shipped renderer.

## Result

Every stated goal is met on the measured evidence; 14 of 27 rows moved in the intended direction.
