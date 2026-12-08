# Long-horizon coherence (200, 400 and 800 quarters)

Tool: `node tools/sim-horizon.js [quarters=800] [seeds=6]` advances idle worlds (the player does nothing) with the game's own `tick()` and compares the bands q0-200, q200-400 and q400-800 so that slow drift shows as a difference between bands. It flags: federal debt over 260% of GDP, inflation drift over 2.5 points, unemployment drift over 3 points, House ideology spread collapse or explosion, a growing people pool, unbounded history, slow quarters, a stored save over 4.9 MB and House careers over 70 years.

## Findings and corrections

| # | Finding (before) | Cause | Correction | After |
|---|---|---|---|---|
| 1 | Federal debt 625-1224% of GDP by q800, inflation and rate drift | `ec.prod` (productivity index) was clamped to 3.0, so after about 50 years the economy stopped growing in real terms while the ledger kept growing in nominal terms | Ceiling raised to `PROD_MAX=60` (a safety net, not a growth model). Productivity still grows ~2.1%/yr, the BLS 1948-2024 nonfarm business average | Debt 143-172% of GDP in the last band; inflation and rate drift gone |
| 1b | Mean unemployment 5.4 -> 7.2-8.9 points from quarter 400 on, after fix 1 | The consumer-demand gauge `Cdev` compared consumption (an index clamped at 1.4) with productive capacity (which keeps growing): above about 3x productivity consumers read as 60-87% short of capacity and every consumer-facing industry lost labor demand; firms then left and did not return | `Cdev` uses consumption per unit of productivity (`ec.consR`, not clamped to 1.4) | Last-band unemployment 5.1-7.7 (mean 6.5); first 200 quarters unchanged within 0.3 |
| 2 | House members with 55-76 years of service and displayed ages 130-187 | Retirement lifted the seat but the person went to `G.pool`; the comeback paths (`comebacks`, `nominee`, `challenger`) re-admitted them with no age limit, and nobody died | `campaign.js`: `diesIn` (Gompertz-like hazard from `ageOf`), `retirePr` (pressure past 85), `COMEBACK_AGE=78` in `comebacks`/`eligible`, and a dead person is never a candidate again | Longest House career 33-40 years at q400; oldest displayed age below 125 |

Death is a retirement with `out.how="died"`: the person keeps their id and stays in `G.pool` (the former-officials list already shows "Died in office"). The death roll uses `hn(id, quarter)`, never an extra `rnd()` draw, so the stream is unchanged wherever nobody is old.

## Sources
- BLS, Labor Productivity and Costs (nonfarm business, 1948-2024, about 2.1% per year): https://www.bls.gov/productivity/
- CRS, Membership of the 119th Congress (House average tenure about 8.5 years, longest about 59): https://crsreports.congress.gov/
- SSA period life table (annual mortality about 2.9% at 70, 7% at 80, 17% at 90 for the general population; members of Congress are healthier than that cohort): https://www.ssa.gov/oact/STATS/table4c6.html
- Ballotpedia and OpenSecrets incumbent re-election rates (House about 94%).

## Documented simplifications and open weaknesses
- NPC age is `ageOf` (34 + 1.6 per service year + a fixed 0-16 offset); it is a display and rule proxy, not a stored birth date (no state-shape change, so saves stay compatible). The mortality hazard is deliberately about a third of the general-population rate.
- A death is handled at the next election cycle (open-seat race), not by a special election.
- Mean House tenure in idle worlds is about 12 years against about 8.5 in the real House: incumbents are slightly too safe over very long runs.
- Remaining slow drift: mean unemployment rises by 1-3 points between q0-200 and q400-800 (5.0 -> 6.4 on average). Tried and rejected: removing the wage-cost factor from public-sector demand (no effect), a symmetric monetary effect on the output gap (gap near zero, same drift), firm-entry mean reversion (partial, not adopted). The model's equilibrium keeps labor demand about 5% under supply (`Dn` 0.93-0.96) with asymmetric slopes (55 vs 22) in the unemployment equation; this is the next calibration target, and a real research item (long-run NAIRU). House price/income sits at its floor of 2. The people pool grows linearly (about 1.9 MB stored at q800, bounded under the 4.9 MB limit).

## Elections audit: other states (tools/sim-elections.js)
`node tools/sim-elections.js [quarters=160] [seeds=3]` snapshots every state's governor, legislature party and U.S. House delegation each quarter in idle worlds.

| Measure | Before | After |
|---|---|---|
| Governor changes or re-elections outside the state's election year/quarter (2 worlds x 40 years) | 815 | 0 (resignation vacancies counted separately) |
| Legislatures changing hands in a year with no election | 5 | 0 |
| Governor party vs state lean (Spearman rho) | 0.36-0.41 | 0.35-0.61 |
| Legislature control vs lean / U.S. House delegation vs lean | 0.73-0.77 / 0.78-0.88 | 0.66-0.81 / 0.70-0.89 |

Defects corrected: (1) the other 49 governors ran a fixed 16-quarter clock (`gq`) that ignored `calendar.js`: New Hampshire and Vermont's two-year governors, the presidential-year states and the odd-year states (KY LA MS NJ VA) never voted in their real years. `govDue` in `story.js` now uses `govUpC` in the election quarter (careers created before the calendar keep the old clock). (2) A governor who resigned (`gz`) was sometimes "re-elected" at the next check; the lieutenant governor now takes over (`how:"resigned"`). (3) Other-state legislatures were evaluated every two years regardless of calendar; `alElecState` now evaluates a state when its lower house is on the ballot (every four years in AL LA MD MS ND, odd years in NJ VA).

Real benchmarks (Ballotpedia, NCSL): about 36 governor races per even year plus 3-5 in odd years (the simulation: about 12.7 per year, 4-year average), chambers changing hands 2-8 per cycle (the simulation: 0.7-0.9 per year across 49 single-party legislatures, slightly low).
Open: the abstract other-state legislature is one party with a margin, not two chambers; governors' correlation with state lean is lower than the legislature's (real governors do buck the lean, but rho 0.35 in one seed is at the low edge).

## Performance (measured)
`tools/sim-profile.js` (natural careers) and an idle-world phase profile at quarters 560-800: about 42-52 ms per quarter with no growth beyond the first 200 quarters (50 ms early, 55-75 ms in the last band as the people pool reaches 10,000). Election quarters dominate (`elect` 15-17 ms per quarter averaged, `chamberRace` about 10, `comebacks` about 6-8, `eligible` about 5 from 315,000 calls in 40 quarters). Two candidate optimizations (one pool scan per quarter shared by all `comebacks` keys, and pruning only the invalid head of the cached list) produced the byte-identical saved game (same md5 after 360 quarters) and no measurable change (42-45 ms per quarter before and after, CPU time), so they were not adopted; only the cheap-first ordering of the age test in `eligible` stayed. No hot spot justifies a change that risks the identical-save guarantee.

## Final long careers (post changes)
`tools/sim-long.js` 120 quarters, invariant sweep every 8 quarters, save/reload comparison: president OH D 41, governor TX R 42, statesman CA D 43 (State House to U.S. Senate to President), comeback NY R 44: 0 crashes, 0 errors, 0 findings, reload with 0 differences and no divergence.
