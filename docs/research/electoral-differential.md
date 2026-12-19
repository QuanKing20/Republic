# Electoral differential audit: do states and parties actually change a career?

**Status:** measured on `chatgpt/integrated-alpha` `fa3bf1b`. No game behavior changed in this note.
**Question:** two browser careers — a Texas Republican and a California Democrat — progressed through the same arc
(lost 2028, won a county party chair, then the State House in 2030, 2032 and 2034). Was that a systemic flattening
of state and party differences, or a two-sample coincidence?

## Method

`tools/qa/lab/differential.js` runs natural careers through the same entry points the interface uses
(`newGame`, `inboxAct`, `sxDo`, `setRun`, `fund`, `tick`) and a world-only probe with the player idle.

- 50 states × 2 parties × 1 seed × 40 quarters = 100 careers, citizen start, competitive-district setup.
- Each party files **its own** agenda, so the comparison is not one script run twice.
- First general-election share, winner, final office and enacted laws are recorded per career.
- The world probe runs 40 quarters with no player action and records the home state's presidential result.

Reproduce:

```
node tools/qa/lab/differential.js --states=all --parties=D,R --seeds=1 --q=40
```

## Baseline results

| Measure | Result |
|---|---|
| First-race two-party share | 42.3 – 96.6%, mean 59.6, sd 12.1 |
| First race won | Democrats 40/50 (80%), Republicans 35/50 (70%) |
| Correlation of first-race share with state lean | D +0.371, R −0.401 |
| Within-state D−R gap | mean +3.5 points, sd 18.6 (one seed per cell) |
| World-only presidential result follows state lean | 45/50 states |

The five world-probe misses are the states where the lean is within ±3.5 points of zero (Arizona −0.3,
Florida −3.0, Nevada +2.4, North Carolina −1.3, Wisconsin +0.6). That is the intended behavior: a close state
is genuinely close, and the model does not manufacture a winner from a lean it does not have.

Large single-seed gaps show the district draw is doing real work: California's Democratic career won 81.8% of the
first race while the Republican in the same state won 46.4%; Michigan's Democratic draw reached 96.6%. The
single-seed gap standard deviation (18.6) is itself evidence that one career per cell is noisy, which is why the
headline numbers use the state-level spread rather than one pair.

## Finding

The near-identical browser careers are **not** evidence that states and parties are flattened:

1. The browser driver filed the same fixed bill list for both characters, removing the most obvious source of
   divergence before the election.
2. Two careers are two draws from a distribution whose first-race share standard deviation is 12.1 points.
3. The state's lean does reach the race (correlation +0.37/−0.40), and the district setup intentionally mirrors
   safe and competitive seats by party, so a district race in a safe seat should look symmetric.

The remaining realism gap is elsewhere: candidate quality is drawn without regard to how competitive the seat is.
`freshFor()` and `challenger()` give a newcomer random years, cash and ambition, so a safe seat draws the same kind
of opponent as a swing seat. Research on strategic entry says the opposite: experienced challengers run where the
incumbent is vulnerable and sit out hopeless races.

- UC Davis 2010 Congressional Election Study: skilled challengers with resources run in districts where the
  incumbent is vulnerable; very safe incumbents attract amateurs. https://electionstudy.ucdavis.edu/reports-to-respondents/report_to_respondents_phase_II.pdf
- Ban, Llaudet and Snyder, "Challenger Quality and the Incumbency Advantage" (2014): quality-challenger effects of
  roughly 3.5–7.5 vote-share points in state legislative elections. https://jsnyder.scholars.harvard.edu/resource/challengerqualityandtheincumbencyadvantagepmbjmspdf
- Bond, Fleisher and Talbert (1997): the district's normal vote and the party holding the seat are the strongest
  determinants of experienced-candidate entry in open-seat House races. https://journals.sagepub.com/doi/10.1177/106591299705000202

## Documented simplification

The audit measures the player's **first** general election, not an entire career ladder. Statewide and presidential
races use the full state lean, so the district mirror does not apply to them; the world probe measures that channel
separately. A multi-seed career grid is the next measurement, not a claim made here.

## Verification

- `tests/differential-audit.test.js`: aggregation keeps state rows and opposite-signed gaps; determinism; the world
  probe returns a percentage and a winner.
- The audit itself is the evidence: rerunning the command reproduces the table above exactly.
