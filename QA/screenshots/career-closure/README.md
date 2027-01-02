# Citizen careers on draft #200

Evidence only for [df36477](https://github.com/QuanKing20/Federalis/commit/df36477be0d03e956f6dda7a55325c5cbac37021). Frozen parent 1c54322ac27be62b3261152ac5b01064e40fa86f (#197). The GitHub test merge c7fd1f74c003f9a8cb3853ef107d796d842ba04e on f933a28c250175a2d8c5ee59f637806b294396a9 and the candidate both have tree 1015042955f04e2d65e1f4ab46d4ee3bbf15416d.

## What happened

The scripted player began as a citizen with no wins. After a seeded new game, every career action used browser controls. No replay, office assignment or forced result was used in these six runs. The party was Democratic in both states. Each layout won a State House seat in Q4 2030. The three layouts gave identical milestones and final summaries within each scenario.

| State · seed | Original | Division Floor | Order Paper | House | Senate | Governor |
|---|---|---|---|---|---|---|
| California · 12 | [Run](CA-12-M0/report.json) | [Run](CA-12-M1/report.json) | [Run](CA-12-M2/report.json) | 67–9 | 35–3 | Q1 2033 |
| Ohio · 8 | [Run](OH-8-M0/report.json) | [Run](OH-8-M1/report.json) | [Run](OH-8-M2/report.json) | 59–37 | 24–8 | Q3 2032 |

The majority strategy for the Learning Fund Act (99) earned four commitments per run. Ohio's Community Education Act (117) needed Republican allies. The player recruited two cross-party co-sponsors, petitioned for floor time, negotiated a Senate chair amendment and took the governor's condition. It protected the promised signature from later amendments. One new vote deal per Ohio run. These are two deterministic political situations, not a population win rate.

[Citizen](OH-8-M2/01-citizen.png) · [Candidate](OH-8-M2/02-candidate.png) · [Office](OH-8-M2/03-office.png) · [Bill](OH-8-M2/04-drafted-bill.png) · [Agreement](OH-8-M2/05-agreement.png) · [Senate](OH-8-M2/chamber-SS.png) · [First law](OH-8-M2/signed-law.png) · [Record](OH-8-M2/06-outcome.png)

Each folder contains selected captures. The report lists the full capture set in the [hosted workflow](https://github.com/QuanKing20/Federalis/actions/runs/49003622054). Local matrix.json uses Chromium 149. hosted.json is the Chromium 160 job summary. Per-case milliseconds include browser actions and captures, with two cases run concurrently. The interface.txt role fixtures and performance fixtures are separate from natural progression.

## Acceptance and limits

Run the following from the candidate root with Node, Playwright and Chromium. Use an adjacent checkout of #197 for comparison.

```sh
node --test tests/career-gate.test.js
node tools/qa/gui/career-interface.js
node tools/qa/gui/legislature-combined.js
node tools/qa/gui/legislature-timing.js ../base197 .
```

The gate recomputes evidence from the same measure and refuses incomplete matrices, errors, political defeats and missing milestones. negative-controls.json records 13 evidence mutations across all six real reports. All 78 were rejected. The 77 targeted tests include 27 gate tests. accessibility.json covers four Chromium cases, keyboard focus, a one-shot rendering fault, the persisted return to Original, bidirectional #197 save comparison and scoped axe-core checks. No manual screen reader certification.

## Rendering costs

Median milliseconds including synchronous layout at 1440×900. Each cell is the pooled median of 45 samples across three runs, three warm-ups per batch; the pooled median hides batch-to-batch variance, so the 435-seat M2 row is repeated per run below. Full samples in timing-*.json. These are browser render costs, not FPS.

| Chamber | Original #197 → #200 | M1 #197 → #200 | M2 #197 → #200 |
|---|---|---|---|
| Ohio House, 99 seats | 12.9 → 12.7 | 16.5 → 16.0 | 16.6 → 16.5 |
| U.S. House, 435 seats | 25.7 → 25.9 | 47.2 → 46.7 | 44.8 → 67.0 |

Per-run medians for U.S. House, 435 seats, M2 (ms): #200 79.9 / 47.9 / 45.6 (one anomalous batch drives the pooled 67.0); #197 43.0 / 47.8 / 44.8 (pooled 44.8). An independent review (Freebuff 1, comment 7657843243) measured the same harness on base and head and found no base-to-head change: 435 seats M2 23.8 / 24.1 ms (base) and 24.1 ms (head), M1 about 24 ms, Original about 14 ms. The absolute cost of a full M2 re-render of 435 seats is therefore about 24 ms (roughly 1.5 frames at 60 Hz), about 10 ms over the Original layout. This is not a regression and not a demonstrated performance risk.

The three #200 batch medians were 79.9, 47.9 and 45.6 ms. Three additional paired tests alternated tabs each sample, reversing page creation order and then matching checkout paths. Median within-pair differences (#200 minus #197) were +8.6, +9.8 and +0.45 ms. See paired*.json for raw values and column order. Timing variance prevents attributing the full difference to a specific source edit. No claim of a speed improvement.
