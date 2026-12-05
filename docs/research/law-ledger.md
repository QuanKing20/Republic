# Law ledger: how Republic judges what a law did (research and design note)

Status: implemented 2026-12-05 (`lawLedger`, `lgVals`, `lgRel`, `lgContext`, `lgStory`, `lgRows`). Sources marked *to verify* were not re-read for this note.

## The problem
After a law passes, many things change at once: the national economy, the state's own earlier trend, other laws, shocks, and slow implementation. A tracker that credits every change to the law would teach players false causal stories. Professional strategy games are open about this problem in different ways: *Victoria 3* shows modifiers and their sources (explicit causation inside its model); *Crusader Kings III* shows named opinion modifiers; *Suzerain* narrates consequences. Republic's world is a simulation too, but the player is meant to *investigate* rather than read a modifier list, so the ledger reports **evidence with uncertainty**, never a causal certificate.

## Method (standard policy-evaluation practice, documented simplifications)
- **Difference-in-differences** (Card and Krueger, 1994, minimum wage in New Jersey and Pennsylvania; Angrist and Pischke, *Mostly Harmless Econometrics*, 2009; *to verify*): the home state's change since enactment is compared with the change in comparison units. Unemployment is measured against the national trend; poverty, housing costs, reserves and the five income fifths against the average of the other states.
- **Pre-trend adjustment:** the state's own drift over the eight quarters before enactment (`trSlope`, from the quarterly record `G.tr`) is subtracted. With fewer than four records the ledger says so and lowers its evidence grade.
- **Placebo bands** (the logic of placebo and permutation tests, Abadie, Diamond and Hainmueller 2010, synthetic control inference; *to verify*): the same relative change is computed for each of the other states, which passed no such law. Twice the spread of those placebo changes is the band (`±`). A change inside the band is displayed dimmed and is never counted.
- **Two signals before a verdict:** "Working" or "Backfiring" needs at least two independent measures outside their bands on the same side. One signal is reported as "one favorable/troubling signal, not yet convincing"; treasury gains alone are never "working".
- **Context that weakens the evidence** (`lgContext`): provisions not yet in force (implementation delay), provisions blocked by a court, other laws taking effect in the same window, a national unemployment swing of 1.2 points or more, missing pre-law history, and early horizons. Evidence is graded low/moderate/fair, never "high": a simulation of fictional states cannot prove causation, and neither can the player.
- Horizons: 2, 6 and 12 quarters. The six-quarter horizon also moves public opinion and group standing, which respond to raw conditions (voters are not statisticians).

## Calibration (regression-tested)
`tests/lawreact.test.js` runs a placebo: an inert law is enacted in ten different worlds and judged 13 quarters later; at most 3 of 10 may receive a decisive verdict and at least 5 must read "no visible effect", while a synthetic three-point rise in unemployment with higher poverty must be detected. Measured before the placebo bands: 14 of 24 null laws read "backfiring"; after the bands and the two-signal rule: 3 of 24 decisive (12 %), 16 of 24 flat.

## Known limits
- Comparison states are not matched to the home state (no synthetic control); large structural differences widen the band rather than being modeled.
- The placebo spread uses the other states' *current* unmodified paths, which include NPC governors' own laws; this makes the band honest but conservative.
- Overlap detection lists laws by enactment window, not by which measures they touch.
- Federal laws are tracked only through their effect on the home state, with no per-state comparison group.
