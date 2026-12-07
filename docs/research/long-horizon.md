# Long-horizon coherence (200, 400 and 800 quarters)

Tool: `node tools/sim-horizon.js [quarters=800] [seeds=6]` advances idle worlds (the player does nothing) with the game's own `tick()` and compares the bands q0-200, q200-400 and q400-800 so that slow drift shows as a difference between bands. It flags: federal debt over 260% of GDP, inflation drift over 2.5 points, unemployment drift over 3 points, House ideology spread collapse or explosion, a growing people pool, unbounded history, slow quarters, a stored save over 4.9 MB and House careers over 70 years.

## Findings and corrections

| # | Finding (before) | Cause | Correction | After |
|---|---|---|---|---|
| 1 | Federal debt 625-1224% of GDP by q800, inflation and rate drift | `ec.prod` (productivity index) was clamped to 3.0, so after about 50 years the economy stopped growing in real terms while the ledger kept growing in nominal terms | Ceiling raised to `PROD_MAX=60` (a safety net, not a growth model). Productivity still grows ~2.1%/yr, the BLS 1948-2024 nonfarm business average | Debt 143-172% of GDP in the last band; inflation and rate drift gone |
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
- Remaining slow drift: mean unemployment rises by up to about 1.2 points between q0-200 and q400-800 in some worlds (state reserve hoarding by NPC states, the federal tax ratchet, the home-state public-sector squeeze). House price/income sits at its floor of 2. The people pool grows linearly (about 1.9 MB stored at q800, bounded under the 4.9 MB limit).
