# What campaigning is worth in a small race (opened 2026-12-28)

## Sources
- **Contact by volunteers, mail and ads.** Kalla and Broockman, American Political Science Review 2018, [full text](https://escholarship.org/content/qt103775sx/qt103775sx.pdf): across field experiments near a general election the average effect on vote choice is 0.58 points per person reached (95% range -0.50 to 1.66), and their best guess is zero. Earlier contact works at first and then fades. The studies include state legislative races.
- **The candidate in person.** Barton, Castillo and Petrie, Economic Journal 2014, [full text](http://www.marcocastillo.org/uploads/8/5/0/1/85015586/candidate_canvassing_ej_final.pdf): voters the candidate met at the door in one local general election were about 20 points likelier to vote for the candidate (29 among voters with no party, 9 and not significant among partisans). The candidate went out two to four hours a day, four to six days a week, and reached a voter at 59% of the doors. Kalla and Broockman (footnote 29) put it at nearly 21 points with large standard errors, and report smaller effects in Britain and Italy.
- **What a vote costs.** Gerber, American Behavioral Scientist 2004, [full text](http://s3.amazonaws.com/fieldexperiments-papers2/papers/00246.pdf): mail cost a mayoral challenger about $30 per vote and a sitting member of Congress about $200 in a general election; mail for state and local incumbents did nothing measurable.
- **Television.** Sides, Vavreck and Warshaw, American Political Science Review 2022, [full text](https://www.cambridge.org/core/product/29ED18D9FB4B7AA52F6404ECF15F4114/core-reader): 100 more airings than the opponent in the last two months add about 0.02 points for President, 0.08 to 0.09 for the U.S. House and 0.34 to 0.35 for state treasurer. Ads matter more in races people know less about.

## What this says about the game
- Small figures for one move are right. Volunteers, press and ads each move a State House race by a few tenths of a point.
- Being little known is not a reason for large swings by itself: party decides most votes. The game's gain from local press (about 0.3 points over a whole campaign) stands.
- Money was in range. $160,000 in the last quarter of an Ohio State House race adds about one and a half points, about 800 votes of 54,000, or $200 a vote.
- One thing was missing: a candidate for a legislature can meet voters in person, and that is the contact with real evidence behind it.

## Rules
- In a State House or State Senate race the volunteer weekend is **Knock on doors**: the candidate goes too and meets about 600 voters (`DOORN`). Each adds 10 points of support (`DOORPTS`), half the American study because of its error and the smaller European results. Half of the effect fades each quarter. At most a quarter of the voters can be met (`DOORMAX`).
- Voters in a district: population divided by seats, times 45% (`VOTESHARE`).
- The cards show what a move adds up to if it is made in every quarter left (`campKeep`), and what the largest ad buy would add if held for the last quarter.

- Since 2026-12-30 the plan cards also give the gain in votes (`inVotes`): points times the voters in the district, rounded to two figures. The sizes of the gains did not change, because the studies above support them.

## Simplifications and judgments
- 600 conversations a quarter for one schedule slot, the 45% turnout and the 10 points are estimates.
- Computer opponents do not get the same bonus. Someone who holds no office yet knocks on doors in the same way.
- In a contested primary only the volunteer organization counts, not the people met.

## Measured (24 State House careers in close districts, same careers with one thing changed)
| What the player does | Gain in share by November (mean) | Before this change | Seats held |
|---|---|---|---|
| Nothing | 0 | 0 | 11 of 24 |
| Knocks on doors every quarter | +0.4 | +0.1 | 14 of 24 |
| Local press every quarter | +0.3 | +0.3 | 15 of 24 |
| $160,000 of ads and organizers in the last quarter | +1.6 | +1.6 | 17 of 24 |
| All of it, debate practice, and donor calls with the time left | +2.2 (median 3.0) | +1.8 | 20 of 24 |

## Forecast verification, 2027-01-01

The existing campaign model introduced in 87455d06c includes diminishing returns from repeated contacts. A volunteer weekend changes field organization, broader reach and the fraction met at doors. Compare the direct effect in differently sized districts by holding field and reach fixed. Forecast repeated weekends on one evolving copy against an idle copy with the same fading. This is a conditional estimate with other decisions held fixed, not a claim about the final outcome.

In three-way general elections the old attack rule always sent independent challengers after the Democratic candidate. Use the leading rival in the existing public estimate, retain the two-party matchup on a tie for party nominees and abstain on exact ties for independents. This is a simulation heuristic. No changes to voter preferences, hidden election terms or campaign costs.

## Three-way campaign decisions, 2027-01-01

Use half the first-place margin above or below 50 for existing two-party strategy thresholds in a plurality contest. A 45–32–23 leader therefore faces the same pressure as a 56.5–43.5 leader. Keep the original raw share in polls and campaign history. Keep majority thresholds for ranked and runoff contests. This is a strategy heuristic. It does not predict transfers. Presidential buyers apply the simulated independent's asymmetric draw to the noisy two-party poll before ranking states. No new random draws or fields are required.

## Electoral forecasts, 2027-01-01

Reuse the election-night district offsets and stEV allocation for Maine and Nebraska in the preview. Use each state's polling error for its districts and count their tossups separately. A three-way margin compares ballot shares only, keeping transfer metadata out of the arithmetic. Each opponent receives their own projected electoral votes.

Twelve seeded Ohio checks (D and R with 311, 414, 9001, 21, 80 and 4) each allocated 538 electoral votes and left the serialized game unchanged. Comparing with the whole-state shortcut on the same polls, seed 80 changed from 336–202 to 337–201. This checks internal consistency. It does not establish real-world forecast calibration.
