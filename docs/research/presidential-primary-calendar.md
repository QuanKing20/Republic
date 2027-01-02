# Presidential nomination calendar (opened 2026-12-28)

**Sources opened:**
- Wikipedia, "2024 Republican Party presidential primaries" (https://en.wikipedia.org/wiki/2024_Republican_Party_presidential_primaries): first contest 15 Jan 2024 (Iowa caucuses); Trump became presumptive nominee 12 Mar 2024; last primary 4 Jun 2024; nominated at the convention 15 Jul 2024.
- WBUR, 17 Aug 2026 (https://www.wbur.org/news/2026/08/17/dnc-2028-presidential-primary-election-calendar-south-carolina-new-hampshire): the Democratic National Committee's 2028 calendar starts with South Carolina on 22 Jan 2028 and Nevada on 1 Feb 2028; New Hampshire, New Mexico, Michigan and Virginia follow "throughout February". Exact days for those four were not on the page (a search summary gave 8, 15, 22 and 29 Feb; the game uses only the quarter, so the days are not needed). The Republican 2028 calendar was not found.

**Rule in the game.** A presidential nomination is national and does not depend on the player's home state: the early states vote from January (first quarter) and the last primaries close in early June (second quarter). The game decides it once, when the second quarter of the election year begins (`priQc`, calendar.js); the home state's own primary date still governs state offices and Congress. The first quarter log says the early states are voting, and the quarter before it warns that they vote next quarter.

**Deliberate simplification.** The real contest is state by state and clinching dates vary (12 Mar 2024 for the Republicans; June in many open races). The game runs its three rounds (early states, Super Tuesday, convention) in one step so the player's whole January to June campaign counts as one decision; modelling each state is not attempted.

**Before this change** the engine resolved the nomination in the quarter of the player's home state's primary (Ohio: March; New Hampshire: September, after the general-election window in some years), which put the Ohio governor out of the race in the first quarter and made the date depend on where the player lives. Test: `candidate-qa/primary-date-matches-schedule.cjs`.
