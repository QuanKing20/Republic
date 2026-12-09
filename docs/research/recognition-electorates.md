# Recognition is measured in an electorate: denominators and transfer between offices

Issue #169, finding 4 ("denominator/electorate unclear; show scoped real data and attributable change, not fabricated precision").

## Problem found in the model

* `G.me.nid` is one number, "the percentage of voters who can place your name", with no stated electorate. `pollwatch.js` says "of voters in <scope>", but the scope text comes from the player's current state-house district name for every race except governor, U.S. Senate and president (`pwScopeOf` in `src/polling.js`), so a U.S. House or State Senate race is labeled with the wrong electorate.
* When a campaign opens, `ensureCamp` (src/career.js) copies `G.me.nid` straight into the new race (`s.nid=cl(G.me.nid||fame(),4,97)`), whatever its size. A state representative who is known to 45% of a district of about 93,000 adults starts a statewide race known to 45% of 9.2 million adults, which would be about 4.2 million people who know the name. After the race, `G.me.nid = cs(C,me).nid` writes the statewide figure back as the home figure in the same way.
* Changes to recognition (appearances, town halls, press, organizing, scandals) are applied by many functions with no recorded cause, so the player cannot be told what moved the number.

## Sources and findings

Retrieved 2026-12-08.

| Fact | Source | Use |
|---|---|---|
| In 2020 the U.S. population aged 18 and over was 258.3 million, 77.9% of residents. | U.S. Census Bureau, *What We Know About the Quality of 2020 Census Redistricting Data* (census.gov/library/stories/2021/08/what-we-know-about-quality-of-2020-census-redistricting-data.html); state profile at planning.maryland.gov/MSDC/SiteAssets/Census_2020/Data_Profiles/Reports/US_DP_2020_Census.aspx | Voting-age residents (the denominator) = state population x 0.779. Citizenship and registration are not modeled; the label says "voting-age residents". |
| Fewer than 20% of Americans could name their state legislators; about a third could not name their governor. | Johns Hopkins University survey, December 2018 (hub.jhu.edu/2018/12/14/americans-dont-understand-state-government) | State legislators are known to a minority of their own constituents. |
| In North Carolina 22% could name their state representative, 17% their state senator, 82% the governor. | Elon University Poll, February 2018 (ncnewsline.com/2018/02/26/elon-poll-tests-state-political-knowledge/) | Same: legislators are mostly unknown even in their own district; statewide offices are well known statewide. |
| 37% of Americans could name their U.S. representative. | Haven Insights survey summary (medium.com/haven-insights/just-37-of-americans-can-name-their-representative-8d3ca402993b), secondary | Context only; **to verify** against the original poll before any number is quoted in-game. |

These are recall measures, which are stricter than "can place the name", so they give the scale, not a calibration target. The model's own figures were not changed to match them.

## What the model does

1. **Denominators are derived from the world, not stated.** `elcOf` (src/electorate.js) gives the voting-age residents of an electorate: a state-house district = state population x 0.779 / `SIZES[st][0]`; a state-senate district = the same over `SIZES[st][1]`; a U.S. House district = over `G.ap[st]` (this world's apportionment); governor and U.S. Senate = the state; president = the sum of all states. District populations are therefore equal, an acknowledged simplification (real districts differ by up to the legal deviation).
2. **Recognition does not cross electorates for free.** When a race has a larger electorate than the one where the player is known, the starting figure is the larger of (a) the people who already know the player as a share of the new electorate (exact arithmetic: `nid x home voters / target voters`, since the district lies inside the state) and (b) the prominence an officeholder of that rank already has in the model for any candidate (`10 + 16 x highest tier + 1.5 x years in office`, the same terms `csNew` gives every non-incumbent, here without its random draw; five is added for the average of that draw). Same-size or smaller electorates (re-election, a governor seeking the Senate, a former president) are unchanged.
3. **A lost race does not erase the home district.** After a defeat in a larger electorate, home recognition is the higher of the old figure and the race's final figure (anyone who knows you statewide includes your district).
4. **Every change is attributed.** `nidNote(d, why)` records each change of 0.4 points or more in `G.me.nl` (quarter, size, cause), bounded to 60 entries. The poll screen lists the largest causes of the last four quarters. The list is a record of what happened, not a re-computation, and it is optional in saves (`SAVE_VER` stays 11).

## Simplifications (deliberate)

* All districts of a chamber have equal population; voting-age residents, not registered or likely voters.
* The scope where the player is known is taken from the current office, or from the highest tier ever held when out of office (`me.hi`); a former U.S. House member is treated as known at State Senate scale, since the tier does not distinguish the two.
* The prominence terms are the model's existing NPC terms; no new statistic was introduced.
