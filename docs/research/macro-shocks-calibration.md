# National model: demand shocks, supply shocks and recessions (calibration note)

**Status:** parameters read against the published figures below; the recession share was read at NBER on 2027-01-02; the share of falling quarters comes from a secondary source.

## Questions
1. Does an energy or supply-chain shock produce stagflation (higher inflation with lower output and higher unemployment) of believable size?
2. Do recessions occur about as often as in U.S. history?

## Sources
- Federal Reserve Board, FEDS Notes, [oil price shocks and core inflation in advanced economies](https://www.federalreserve.gov/econres/notes/feds-notes/oil-price-pass-through-into-core-inflation-20171019.htm) and the 2023 note on second-round effects: a 10% rise in the oil price raises headline CPI by about 0.4 percentage points in total; core pass-through is smaller and builds over about eight quarters.
- IMF working paper WP/17/196 (oil price pass-through to inflation, 1970–2015): about 0.4 point per 10% in the year of the shock, more than three times larger in 1970–1992 than in 1993–2015.
- NBER business-cycle dating (recessions about one year in seven since 1945; read 2027-01-02 at https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions: about 130 months of contraction since 1945, 13 to 14%; real GDP fell in roughly 13% of quarters since 1948, a secondary figure).

## Findings before the change (`DEMAND_SD` 0.75, `SUPPLY_PT` 0.55; 16 careers x 120 quarters)
| Measure | Game | History |
|---|---|---|
| Inflation: sd / maximum | 0.47 / 3.4% | modern era sd about 1.0; episodes of 5–9% |
| Quarters with falling real output | 7.7% | about 13% |
| Two-quarter contractions per 40 years | 2.1 | about 4–5 |
| Peak inflation response to a 2.4-unit energy shock (matched worlds) | +0.2 point | +1 to +4 points (a 25–100% oil move) |
| Unemployment sd / maximum | 1.34 / 9.3% | post-1990 about 1.6 / 10% |

The supply term entered the inflation equation as `0.55 * sk`; with the Fed raising rates on the output gap the net effect of an energy spike on inflation was a fifth of a point, so no run ever had stagflation (never above 6%, and 3.4% at most).

## Change (`src/macro.js`)
- `SUPPLY_PT = 2.5` (was 0.55): a 2.4-unit shock now moves inflation about +1.3 points at its peak, a 40% oil spike by the Fed/IMF pass-through. The weaker modern-era pass-through is the lower bound; the 1970s are the upper.
- `DEMAND_SD = 0.95` (was 0.75): the output gap moves with sd 1.65 instead of 1.3 points.

Results (16 careers x 120 quarters, matched seeds): inflation sd 0.77, maximum 4.9%; quarters of falling output 11.2%; 3.2 two-quarter contractions per 40 years; unemployment sd 1.44, maximum 10.2%; policy rate 3.6% on average; end-of-run debt unchanged within the seed spread.

## Documented simplifications
- One national supply shock term for energy and supply chains; no separate food, import-price or expectations channel. The Fed's rule is a Taylor-type response with the chair's lean, not a full expectations model.
- Inflation above 6% still does not occur: the shock sizes (1.2–2.8) and 1.6% a-quarter arrival rate were not changed. A 1970s regime would need an expectations channel and is deferred.
- Recession frequency is below the historical count by about a quarter; accepted until demand shocks are given their own fat tails.

## Verification
`tests/macro-shocks.test.js`: matched worlds with and without a 2.4-unit shock (peak inflation response 0.9–2.5 points; unemployment up; output down) and the share of quarters with falling output over three 28-year careers (9–17%). Both fail on the previous constants (0.47 points and 7.4%).
