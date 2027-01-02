# Immigration, defense and foreign affairs (M17)

Status: constitutional allocation of powers is well established (read from the Constitution); quantitative baselines are model calibrations, compared with the agencies below.

## Who decides what
- **Immigration and naturalization:** Congress has the power "to establish an uniform Rule of Naturalization" (Art. I, §8, cl. 4). Legal immigration levels are set by federal statute (the Immigration and Nationality Act); states cannot set them. Source: https://constitution.congress.gov . In the game, immigration levels are a **federal law** (`PROV.immig`); a state bill that tries is rejected on the bill desk with the reason.
- **Defense:** Congress raises and supports armies and the Navy and makes the rules for them (Art. I, §8, cl. 11-14); appropriations originate in law; the President is Commander in Chief (Art. II, §2). In the game, defense spending is a federal law (`PROV.defense`, percent change of the defense index `G.F.dfx`) and the annual budget also moves it. Crisis response is a presidential decision; a member of Congress can only read the briefing and (later) hold hearings.
- **Foreign affairs:** the President negotiates and conducts diplomacy; the Senate advises and consents to treaties and ambassadors (Art. II, §2). State officials have no foreign-affairs powers (they only see briefings).

## Baselines used
- Legal immigration: the model's baseline net migration from abroad is about 0.24% of the population a year (`dm.imm`, econ.js), a steady middle value. The Census Bureau counted 1.3 million net arrivals (about 0.4% of the population) in the year to July 2025, after 2.7 million the year before, and expects fewer ([release CB26-20](https://www.census.gov/newsroom/press-releases/2026/population-growth-slows.html), opened 2027-01-02). Further sources: Census Bureau population estimates (https://www.census.gov/programs-surveys/popest.html), DHS Office of Homeland Security Statistics Yearbook, CBO demographic outlook. The lever is a percent change from today's level (smoothed over about four quarters in `G.n.im`).
- Defense: about 3% of GDP (`FSH.def`, fiscal.js); in line with the 3.4% of 2017 and 3.2% of 2018 that https://en.wikipedia.org/wiki/Military_budget_of_the_United_States gives (opened 2027-01-02); the CBO page refused.

## Mechanisms and documented simplifications
- **Immigration** scales net migration into every state. Workers arrive (88% of migrants join the working-age group, 12% the young group), which moves wages, unemployment, housing prices (`gp` term) and tax receipts through the existing model. Simplifications: one national lever (no per-state allocation, no enforcement, asylum, visas by category or unauthorized immigration); no political backlash event beyond legislators' `immig` beliefs voting through `V()`.
- **Defense** spending builds readiness slowly (`G.fr.rd` follows `50 + 55 × (index − 1)`, 8% of the gap per quarter). Readiness lowers crisis severity and the drift of world tension. Simplifications: no named countries or wars; four crisis types (frontier clash, cyberattack, overseas oil disruption, ally's request); no war powers vote, no treaties, no foreign aid.
- **World tension** is a bounded random walk driven by hashed noise of a per-game seed (never the shared random streams), tariffs, readiness and allied confidence. A crisis story opens when tension is high and the player holds office. Responses (deploy, sanction, talks, wait) change federal debt, the national supply shock `G.n.sk`, readiness, allied confidence and tension.

## Verification status
Constitutional allocation: verified. Baseline numbers: listed simplification `foreign.baselines`. Behavior: tests in `tests/m17.test.js`; graphical check of the crisis story on the Stories tab pending a playtest in which the player is President.
