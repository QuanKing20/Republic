# Candidate entry and opposition strategy

**Status:** implemented on `chatgpt/integrated-alpha` `fa3bf1b`; measured before and after on the same 100-career grid.
**Question:** the differential audit showed that state lean reaches a district race (correlation about 0.4) but that
candidate quality was drawn at random, so a safe seat could field the same kind of opponent as a swing seat.

## Research

Strategic-entry research is consistent across House, Senate and state legislatures:

- The UC Davis 2010 Congressional Election Study reports that skilled challengers with resources run where the
  incumbent is vulnerable, while very safe incumbents attract amateurs.
  https://electionstudy.ucdavis.edu/reports-to-respondents/report_to_respondents_phase_II.pdf
- Ban, Llaudet and Snyder (2014) estimate quality-challenger effects of roughly 3.5–7.5 vote-share points in state
  legislative elections. https://jsnyder.scholars.harvard.edu/resource/challengerqualityandtheincumbencyadvantagepmbjmspdf
- Bond, Fleisher and Talbert (1997) find that a district's normal vote and the party holding the seat are the
  strongest determinants of whether experienced candidates enter an open-seat House race.
  https://journals.sagepub.com/doi/10.1177/106591299705000202

The game already had the strategic half of this model: `mdUtil`/`mdWants` give sitting politicians a utility with
national mood, incumbency vulnerability, ambition and career horizon, and `mdChallenger` recruits an experienced
member when the seat is weak. The gap was the *unknown* candidate used when nobody on the rung below wants the race
(`freshFor`): all such candidates received `yrs: 0` and random cash.

## Model

`freshFor(ch, dl, p)` now derives quality from **party-seat fit**, where `dl` is the seat's lean (+ = Democratic) and
`p` is the candidate's party:

```
fit  = clamp((p == "D" ? dl : -dl) / DSIG, -1, 1)     // +1 a safe seat for this party, -1 hopeless
qual = clamp(0.32 + 0.48 * fit + rnd() * 0.25, 0, 1)
yrs  = round(qual^2 * 7)
hi   = 1 with probability 0.4 when fit > 0.45
```

A party-favored open seat draws an experienced figure; a hostile seat draws a novice. The same seat is favorable to
one party and hostile to the other, which is what makes a state's lean visible in the caliber of the opposition.

Opposing campaigns also change method as the poll moves (`aiStyle`): a candidate at 56% or better runs as a
front-runner, one at 44% or worse attacks (or goes to the doors without money), a thin ground game is rebuilt, and a
close funded race keeps its existing method. This replaces a fixed style chosen when the candidate was created.

## Measured effect

Same 100-career grid (`tools/qa/lab/differential.js`, 50 states x D/R, seed 1, 40 quarters):

| Measure | Before | After |
|---|---|---|
| First-race share range | 42.3–96.6% | 41.3–90.1% |
| Standard deviation | 12.1 | 11.3 |
| Lean correlation, D | +0.371 | +0.479 |
| Lean correlation, R | −0.401 | −0.590 |
| World-only winner follows lean | 45/50 | 46/50 |

Unrealistic landslides shrink and the state's lean explains more of the first race. The mean moves only 1.3 points,
so this is not a balance shift toward either party.

## Documented simplifications

- Quality is experience (`yrs`) and prior office (`hi`); it does not model local office separately, nor a candidate's
  personal vote beyond what `yrs`/`nid` already produce.
- The poll used by `aiStyle` is the two-party share in that contest, not a separate internal poll with its own error.
- Sitting members keep their stored traits; the model applies only to generated newcomers.

## Verification

- `tests/electoral-quality.test.js`: 240-draw means for favored vs hostile seats, party asymmetry in one seat, and the
  five `aiStyle` branches.
- `npm test` on this branch (result recorded in the PR).
- The before/after table is reproducible by rerunning the audit on each revision.
