# How often a sitting President wins again

Checked 2026-12-28. Question: well-played sitting Presidents won 31 to 34 of 36 races in the game. Is that right, and what causes it?

## The real record
- Since 1900, 21 sitting Presidents were on the November ballot. 15 won (1900, 1904, 1916, 1924, 1936, 1940, 1944, 1948, 1956, 1964, 1972, 1984, 1996, 2004, 2012) and 6 lost (1912, 1932, 1976, 1980, 1992, 2020): 71%. [Popular vote by election](https://en.wikipedia.org/wiki/List_of_United_States_presidential_elections_by_popular_vote_margin), [Presidents who did not win again](https://en.wikipedia.org/wiki/List_of_presidents_of_the_United_States_who_did_not_win_reelection), both opened through a page reader.
- Their share of the two-party vote since 1948 averaged 53.2%, from 44.7% (1980) to 61.8% (1972). Worked out from the first page.
- Job approval in June of the election year, 1948 to 2012: 32% to 74%, average 51%, standard deviation 13. The last reading before the election, where there is one: 34% to 68%. The two below 40% (1980, 1992) lost. [Gallup](https://news.gallup.com/poll/311825/presidential-job-approval-related-reelection-historically.aspx), opened.
- Statistical forecasts give about 0.11 points of vote for each point of NET approval, so about 0.22 for each point of approval, besides a separate effect of growth, and 2.5 to 5 points for a first-term President (Abramowitz, as quoted in search results; his papers were not opened). The game uses 0.3 (`APPRW`) and 2.5.

## What drove the game's figure (36 careers, average points for the player)
| Part of the vote | Points | Changes between careers |
|---|---|---|
| Holding the office | +2.5 | never |
| Views close to the voters' | +2.2 | 0.7 to 4.0 |
| The economy | +1.1 | -3.5 to 4.5 |
| Job approval | 0.0 | **-0.9 to 0.9** |
| Recognition | 0 | both candidates are known to everyone |

Recognition was not the cause, and the plans add about 3 points over doing nothing. The fault was approval: it stayed between 44% and 56% whatever happened, so nothing could cost a President the race. Answering every card at random gave the same narrow range.

## What changed
**Corrected 2026-12-29.** Until then this note said well-played Presidents won 51 of 72 (71%) and matched life. That was measured on a two-year term: the script made the player President in January 2027, so the voters decided after 7 quarters. Over a full term the news piles up for twice as long, and the same settings swung far too far both ways. The figures below are for full terms.

- Everything that moves approval moves a sitting President's 2 times as far (`PRESW`, office.js; it was 3.5). With no news a President stands at 50%.
- The higher approval already is, the less each gain adds: over 55% gains shrink, and approval never passes 75% (`apprHigh`, office.js). The best real figure in the table Gallup gives for the June or the last reading before a President's own election, 1948 to 2012, is 74% (Johnson, June 1964), then 72% (Eisenhower, June 1956): [Gallup](https://news.gallup.com/poll/311825/presidential-job-approval-related-reelection-historically.aspx), opened 2026-12-29.
- An order struck down in court costs a President a quarter of what it costs a governor (.55 against 2.2, before the multiplier). It cost the player who answers every card about 12 points by election day.
- The goodwill at the start and the lift in a crisis abroad were made larger to stay the same size after the lower multiplier (`presidential-approval.md`).

Measured with `tools/qa/play/second-terms.js`: every career runs 16 quarters, inauguration to the November vote, and a test fails if it runs fewer. New careers each time; all use the campaign plans. Approval is on election day.

| Kind of player | Won again, before | Won again, now | Approval, before: lowest / middle / highest | Approval, now |
|---|---|---|---|---|
| Ignores every card | 28 of 99 (28%) | 37 of 99 (37%) | 21 / 45 / 61 | 26 / 47 / 57 |
| Answers at random | 28 of 99 (28%) | 38 of 99 (38%) | 20 / 40 / 63 | 24 / 45 / 59 |
| Gives the answer voters like best | 22 of 43 (51%) | 52 of 79 (66%) | 21 / 56 / 83 | 26 / 54 / 65 |
| The same, and sends bills on the promised issue, settles the budget, asks Congress about troops | 32 of 37 (86%) | 71 of 73 (97%) | 35 / 81 / 95 | 43 / 67 / 71 |

Both columns were played on the same version of the game (1e317dd90), with and without this change.

In life 15 of 21 won again (71%), and approval in June of the election year averaged 51%. In Gallup's table everyone at 50% or more, in June or at the last reading, won. The game keeps a little more doubt: 167 of 195 at 50% or more won, and all 69 full-effort Presidents at that mark.

**Checked again 2026-12-30**, after the rounds that made laws, departments and shutdowns follow their sources. The player who gives the answer voters like best, 87 of the 100 careers planned (the rest were cut off): 53 won again (61%), with an average approval of 54.6%. The version before (8336f99be) won 55 of the same 87. The difference is chance. In between, one unfinished version won 39 of 77 where the older one won 50: shutdowns came back quarter after quarter and wrecked the departments. That is fixed (`department-performance.md`, "Shutdowns").

## When a President starts (opened 2026-12-30)
- Clinton filed on April 14, 1995, George W. Bush on May 16, 2003, and Obama on April 4, 2011. Trump qualified on his first day in 2017 and held his official launch on June 18, 2019. So all four began between April and June of the year before the vote: https://ca.news.yahoo.com/count-springtime-election-announcement-biden-130000000.html
- The game asked "will you seek a second term?" in January of the election year, with the early states about to vote and the campaign fund empty. It now asks a President in the spring before. Governors and members are still asked when the election year begins; no source for them was opened.

## Simplifications
- 2 and the 55% where gains begin to shrink are chosen to match the spread of real approval and the real rate of second terms. They are not figures from a study.
- The loss for an order struck down in court is our own choice: no source for its size was found. The reason for cutting it is that agency rules are struck down about twice a term here, and few voters follow such cases.
- Approval cannot reach the 86 to 90% that two Presidents touched for a few weeks in wartime (90%, George W. Bush, 21 to 22 September 2001: [Gallup](https://news.gallup.com/poll/271628/highest-gallup-presidential-job-approval-rating.aspx), opened 2026-12-29). The ceiling is set by what lasted until an election.
- The full-effort player reads the exact effect of every answer and never forgets anything, so it does better than a person would.
- A President who ignores every card is refused the nomination in 3 of 99 careers. No sitting President who sought it has been since 1884; in practice the weak ones (1952, 1968) stepped aside.
- No steady decline over the term is built in.
- A floor: under 35% each further loss counts for less, and approval never goes below 20% (`apprLow`, office.js). Gallup's lowest reading for any President is 22%, Truman, 9 to 14 February 1952: [Gallup, "Update on Gallup's Lowest Presidential Job Approval Rating"](https://news.gallup.com/poll/23302/Update-Gallups-Lowest-Presidential-Job-Approval-Rating.aspx), opened 2026-12-28. 35 and the way losses shrink are our own choice. Governors have no such floor; no source for them has been opened.

## A party behind its own President (2027-01-02)
Found in careers played by hand and in the long-run script: Presidents with 54% and 55% approval trailed in the polls.

Opened 2027-01-02:
- Gallup's table: https://news.gallup.com/poll/311825/presidential-job-approval-related-reelection-historically.aspx : "all incumbents with an approval rating of 50% or higher have won reelection". Last reading before the vote: Eisenhower 68, Carter 37, Reagan 58, George H. W. Bush 34, Clinton 54, George W. Bush 48, Obama 52.
- Popular vote in those seven elections: https://en.wikipedia.org/wiki/List_of_United_States_presidential_elections_by_popular_vote_margin . Worked out from the two: a President at 50% approval gets 52.2% of the two-party vote, and each point of approval goes with .42 points of vote.
- The Republican National Committee gave Trump an informal endorsement on January 25, 2019 and voted him "undivided support" the next month: https://en.wikipedia.org/wiki/2020_Republican_Party_presidential_primaries

Cause: when nominations were settled, a party lined up behind the challenger (`partyUnites`, contest.js) but never behind a player who was President. That cost about 1.7 points. Now it does both (`ownPresident`), by the same draw. Only a sitting President gets this; every other player still asks for endorsements by hand.

| Second terms, same 140 or so careers | Before | Now |
|---|---|---|
| Won with 50% approval or more | 35 of 54 | 39 of 54 |

On 137 other careers, with the national vote counted this time:

| | Real, seven elections | Game, party's first term | Game, party's third term or later |
|---|---|---|---|
| Vote at 50% approval | 52.2% | 53.3% | 49.5% |
| Vote for each point of approval | .42 | .50 | .56 |
| Won at 50% or more | 5 of 5 | 45 of 47 | 9 of 15 |

So approval was not made to count for more: it already counts a little more than in life. The losses that remain at 50% or more are mostly Presidents whose party is asking for a third term or later (`time-for-change.md`). Of the seven, only George H. W. Bush stood in that place, at 34%, so there is no real case to compare.

Simplification: a challenger's party and the President's get the same draw, though a party that fought over its nomination may unite less.

