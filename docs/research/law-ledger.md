# Law ledger: how Federalis judges what a law did (research and design note)

Status: implemented 2026-12-05 (`lawLedger`, `lgVals`, `lgRel`, `lgContext`, `lgStory`, `lgRows`). Method sources marked *from memory* were not re-read; they shape the method, not a real-world rule.

## The problem
After a law passes, many things change at once: the national economy, the state's own earlier trend, other laws, shocks, and slow implementation. A tracker that credits every change to the law would teach players false causal stories. Professional strategy games are open about this problem in different ways: *Victoria 3* shows modifiers and their sources (explicit causation inside its model); *Crusader Kings III* shows named opinion modifiers; *Suzerain* narrates consequences. Federalis's world is a simulation too, but the player is meant to *investigate* rather than read a modifier list, so the ledger reports **evidence with uncertainty**, never a causal certificate.

## Method (standard policy-evaluation practice, documented simplifications)
- **Difference-in-differences** (Card and Krueger, 1994, minimum wage in New Jersey and Pennsylvania; Angrist and Pischke, *Mostly Harmless Econometrics*, 2009; *from memory*): the home state's change since enactment is compared with the change in comparison units. Unemployment is measured against the national trend; poverty, housing costs, reserves and the five income fifths against the average of the other states.
- **Pre-trend adjustment:** the state's own drift over the eight quarters before enactment (`trSlope`, from the quarterly record `G.tr`) is subtracted. With fewer than four records the ledger says so and lowers its evidence grade.
- **Placebo bands** (the logic of placebo and permutation tests, Abadie, Diamond and Hainmueller 2010, synthetic control inference; *from memory*): the same relative change is computed for each of the other states, which passed no such law. Twice the spread of those placebo changes is the band (`±`). A change inside the band is displayed dimmed and is never counted.
- **Two signals before a verdict:** "Working" or "Backfiring" needs at least two independent measures outside their bands on the same side. One signal is reported as "one favorable/troubling signal, not yet convincing"; treasury gains alone are never "working".
- **Context that weakens the evidence** (`lgContext`): provisions not yet in force (implementation delay), provisions blocked by a court, other state laws taking effect in the same window, a national unemployment swing of 1.2 points or more, missing pre-law history, and early horizons. Evidence is graded low/moderate/fair, never "high": a simulation of fictional states cannot prove causation, and neither can the player.
- **A federal statute is not a competing state law** (corrected 2026-12-14). A federal statute binds the comparison states too, so it sits on both sides of the difference-in-differences and cancels; charging every state law for a national policy was an error in the design, not a conservative choice. Only state laws enacted in the window are counted (`src/office.js` `lgContext`). Non-binding resolutions never enter the state lawbook, so they were never counted.
- **The whole window is counted.** The record names up to four competing laws, but the count (`cx.ovn`) and the evidence grade use all of them, and the ledger now says how small the law is next to the other measures in the same period (share of provisions), because that share, not the count alone, is what makes one law unattributable.
- Horizons: 2, 6 and 12 quarters. The six-quarter horizon also moves public opinion and group standing, which respond to raw conditions (voters are not statisticians).

## Calibration (regression-tested)
`tests/lawreact.test.js` runs a placebo: an inert law is enacted in ten different worlds and judged 13 quarters later; at most 3 of 10 may receive a decisive verdict and at least 5 must read "no visible effect", while a synthetic three-point rise in unemployment with higher poverty must be detected. Measured before the placebo bands: 14 of 24 null laws read "backfiring"; after the bands and the two-signal rule: 3 of 24 decisive (12 %), 16 of 24 flat.

## The second reading at twelve quarters (2026-12-14)

The record promised a second check and made none. `npcLawTwelve` now reads every law with an early verdict once more at
twelve quarters. The design principle: **persistence is read from the figures, the weight of the second consequence
comes from the evidence of the first claim.** Reading the second verdict through the twelve-quarter evidence gate was
tried first and rejected, because the longer window always holds more competing laws: it declared 11 of 12 early
results "not held", which the figures did not support. A crowded window cannot confirm a *cause*, but it can observe
that a measured difference is still there. Four outcomes (held, reversed, faded, unclear) are each written to the
sponsor's timeline, the dossier, the world history, the press and the diary, and only held and reversed move standing,
at half weight. Measured on nine natural careers: 93 second readings, of the 12 decisive early verdicts 10 held, 1
reversed, 0 faded, 1 unclear. A result that fades is never described as a failure.

## Known limits
- Comparison states are not matched to the home state (no synthetic control); large structural differences widen the band rather than being modeled.
- The placebo spread uses the other states' *current* unmodified paths, which include NPC governors' own laws; this makes the band honest but conservative.
- Overlap is counted by enactment window and by the number of provisions, not by which measures each law touches. In a legislature that enacts about one law a quarter, most individual laws therefore cannot be separated from their neighbours: 64 of 99 reviewed NPC laws in the nine-career audit (2026-12-14), where the median law held 11% of the provisions in its window. The record states this instead of hiding it.
- A federal law cancels in the state comparison, but a federal grant the state chooses to spend is still a state decision; the model does not separate the two.
- Federal laws are tracked only through their effect on the home state, with no per-state comparison group.

## Inconclusive is a result (2026-12-14)

**Why 76 of 99 reviewed laws said nothing.** `tools/qa/lab/npc-law-why.js` recorded each six-quarter review. In 96 of 99 windows another four to nine state laws took effect, and the evidence grade lost one point at one other law and two points at three or more (`ev.why`: "4 other laws took effect in the same period"). A busy legislature made the deduction a constant, so the score carried no information: the law was graded thin no matter what was measured, and the review returned before anything could be said. A second, smaller error counted federal statutes as competing state laws, which removed one point from laws whose comparison states were also subject to them.

**What changed.** (a) Federal statutes no longer count as competing state laws. (b) The full window is counted rather than the four laws the record can name, and the ledger reports the law's share of the window. (c) The evidence grade itself is unchanged: a crowded window still means thin evidence, because the measured change belongs to the bundle and the model cannot split it. (d) A review that cannot support a consequence is now written down as one, whether the verdict is thin, one unsettled signal, flat or mixed: the world history names the law, its sponsor and the number of measures it cannot be separated from; the press carries one line; the sponsor's dossier keeps a note; the diary records it; and nobody gains or loses standing, the issue is not blamed, and the player's recorded vote is not judged. "No verdict" is a fact about the record, not a claim that the law failed.

Measured on nine natural careers (legislator, cautious, statesman x seeds 3, 8, 12 x 40 quarters), same seeds, base `e496023aa` against the candidate: decisive six-quarter verdicts 2 -> 14 (6 working, 7 backfiring, 1 mixed), inconclusive 76 -> 64, reviews without a consequence that leave a durable record 0 -> 86 (84 history entries, 82 sponsor notes), sponsors moved 2 -> 15, judgements of the player's vote 0 -> 6, letters naming a law 21 of 31 -> 25 of 33. Tests: `tests/office-law-evidence.test.js` (6; 5 fail on `e496023aa`; the sixth is a seed guard that must pass everywhere).
