# Check of the game's real-world rules, January 2, 2027

Box 6 of the finish line: every real-world rule the game uses is checked against a source, or listed as a deliberate simplification. This note says what was done, what was wrong, and what is still open.

## What was wrong and is fixed

| Rule | The game said | The source says | Where |
|---|---|---|---|
| Passing a bill in a state chamber | A majority of all members elected in 48 states | Seventeen states count those voting or present; Kentucky and Virginia add two rules | [state-votes.md](state-votes.md) |
| Overriding a veto in Massachusetts, Maine, Mississippi, South Carolina | Two thirds of members elected | Two thirds of those voting or present | [state-votes.md](state-votes.md) |
| Electricity price at the start | Invented for 24 states, rounded for 26 | 2024 average of every state | https://www.eia.gov/electricity/state/ |
| Urban share | North Dakota 56%; the table was called "2020" | 59.9%; the table is the 2010 Census. The other 49 are within one point and were left alone, so careers there open as before | https://www2.census.gov/geo/docs/reference/ua/PctUrbanRural_State.txt |
| North Carolina income tax | No limit | 3.5% at most, since the vote of November 3, 2026 | [income-tax-bans.md](income-tax-bans.md) |
| New Mexico legislators' pay | No salary, "to verify" | Median household income from 2029 | [office-pay.md](office-pay.md) |

## What was compared and agrees

Minimum ages for governor and legislators, item vetoes, one-subject rules (all from the 50 constitutions); chamber sizes and the next election for governor in all 50 states; nine state emergency limits; the National Emergencies Act; impeachment and the pardon power; the War Powers Resolution, section 5(c); House staff limits; the fifteen cabinet departments; suspension of the rules in the House and cloture in the Senate; recession frequency (NBER); joint tickets in South Carolina; judges' retirement at seventy in New Hampshire; bills carrying over in Delaware and Pennsylvania; Louisiana's closed primaries for Congress (the 2024 law, search reports only).

## The marks

The notes and the code held 141 places with "to verify", "unverified" or similar words. Each was read and sorted:
- **Checked now**, with the link and date beside it.
- **Out of date**: a later note had already settled it; the line now points there.
- **Not a rule of the game**: background reading, a tuning choice, or a quote that no screen or number uses; the line now says so.
- **A simplification**: listed in `simplifications` in `tests/facts/real-world-facts.json` with the reason.

## Still open

- **Judges' retirement age** in California, Maine and Hawaii: the game says none. Every source seen agrees, but no page states it outright (state-supreme-courts-third-check.md).
- **Filing fees** in Arizona and Arkansas and a few single offices are estimates; the game marks them as such (ballot-access-50-states.md).
- **Campaign spending** of winners for governor rests on one interim Florida total (`money.gov.FL.interim-UNCONFIRMED`).
- **Emergency limits** in Alaska, Utah, Wisconsin and Kentucky rest on a 2022 table or a news summary.
- **Passage rules** marked "Inferred" in state-votes.md: Arkansas, Massachusetts, New Hampshire, West Virginia. Texas rests on a guide. Wisconsin was read in a search result only.
- Supermajorities for tax increases exist in at least eleven states and are left out on purpose, because they would change how hard the game is.
- Chamber sizes, governors' election years and the 2026 ballot results come from Wikipedia, a secondary source.
