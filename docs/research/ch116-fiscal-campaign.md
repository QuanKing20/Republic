# CH116: fiscal estimator (#523) and campaign outcomes

Base: #533 `07424ac8ab3a23a31e9774aa82c596311ea9bc9c`. No game source changed in this PR; it adds evidence tools only.

## Reproduction
- `hourly-federal-tax-sequence.cjs`: base 40/50, exact #523 `desktop-preview/src/fiscal.js` transplant 50/50.
- Historical strict gate `campaign-depth-calibration.cjs` (unchanged): base PASS; #523 transplant fails ("active campaigning should improve most comparable shares"; OH pres passive 59.7 vs active 54.7, CA ush 56.1 vs 55.0).

## Cause
From ONE shared saved game per fixture (`ch116-divergence.cjs`), the cost estimate `fedNet` is logged with the RNG state at every call.
- 3/6 fixtures (VT gov, OH ush, CA ush): estimates differ in size but never in sign; RNG streams and final outcomes are identical to baseline.
- 3/6 (OH pres, TX pres, TX ush): the first divergence is the Schools Investment Act estimate flipping from about +34 (a net cost) to about −11 (the actual direct net, which the fix gets right). `npcBill` loops `for(i<4 && fedNet(b)>0 && rnd()<fedBrake())`, so a sign flip changes how many random numbers are drawn; the stream shifts and every later draw differs. Different worlds follow (e.g. OH pres passive loses at 42.0 on baseline, wins at 59.7 on #523).
- The historical gate also generates a fresh initial game per variant, so its two arms start from different worlds under #523 before any player action.
Conclusion: no defect in #523. The estimator is more correct; the stream shift is a property of drawing a random number only when the estimate says "net cost". Drawing unconditionally would also move every baseline stream, so it is not proposed.

## Robustness criterion (proposed, supplementary, gate unchanged)
`ch116-robustness.cjs`: 36 predeclared fixtures, one shared baseline save each, natural unsynchronised RNG, active vs passive. Criterion: lower bound of the 95% interval of the mean share difference > 0 with at least 16 comparable fixtures.
- baseline: +4.00 [2.62, 5.38], 19/20 positive, 26 active wins vs 13 passive.
- #523: +3.38 [1.07, 5.69], 18/21 positive, 25 vs 12.
Both pass. Receipts: `candidate-qa/ch116-evidence/`. Purity/replay/save checks: `ch116-fiscal-purity.cjs` (6/6 on baseline and #523; they use one OH game fixture, not an exhaustive state sweep; the 50-state bounds evidence is #523 own hourly script).

## Recommendation
#523 may be integrated on the robustness criterion; the historical strict gate must be re-baselined by the owner (it compares worlds that diverge by construction), and was left unchanged here.
