# What moves a President's approval: two lifts and smaller losses (2026-12-28)
Used by `HL` in `desktop-preview/src/office.js`, and by the swearing-in and crisis code in `presidency.js`.

How far a President's approval moves in general is set by the campaigns work (`PRESW` in `pub()`, `docs/research/presidential-reelection.md`, PR 1109), not here. The sizes below are written as for any other office, because that work multiplies them by 2 for a sitting President (3.5 until 2026-12-29).

## What really happens
- Poll averages by quarter, from the data sheets linked on the American Presidency Project page, opened 2026-12-28: https://www.presidency.ucsb.edu/statistics/data/presidential-job-approval . First terms of the elected Presidents from Carter to Trump, without Obama (that sheet could not be read here): 71 to 32, 55 to 60, 57 to 42, 54 to 57, 58 to 50, 41 to 43. The average is 56 at the start and 47 at the end.
- Gallup calls the early good months a "honeymoon": https://www.upi.com/Top_News/US/2018/01/22/Poll-Trumps-first-year-job-approval-10-points-lower-than-predecessors/2101516662164/ (read in a search summary only).
- Crises abroad raised approval by 5 to 7 points in earlier research, and not for long; newer work finds a weaker effect: https://en.wikipedia.org/wiki/Rally_%27round_the_flag_effect (read in a search summary only).

- A new law hardly moves it. Gallup, before and after the signing, opened 2026-12-30: Affordable Care Act (March 23, 2010) 48 to 49 (https://www.presidency.ucsb.edu/statistics/data/barack-obama-public-approval ); infrastructure law (November 15, 2021) 42 to 43, Inflation Reduction Act (August 16, 2022) 44 to 42 a month later, after 38 in July (https://www.presidency.ucsb.edu/statistics/data/joseph-r-biden-public-approval ); Reagan's 1981 budget 59 to 58 and tax cut 56 to 60; Clinton's 1993 budget 44 to 47; Bush's 2001 tax cut 55 to 52 (https://brendan-nyhan.com/blog/2009/11/false-hopes-on-obama-approval/ , which finds no lift after any of the last three Presidents' bills).

## Rules in the game
- A President's own law, and the platform promise it keeps, count a quarter of what they do for a governor or a member (`PRESLAW`, congress.js), before the multiplier: about 1.5 points for an ordinary popular law and .6 for the promise. Until 2026-12-30 one modest health law gave 9 points at once. Test: `tests/president-laws-approval-1230.test.js`.
- A new President gets 3 points of goodwill that halve every three quarters. With the multiplier that is 6, so a President with no other record starts at 56, the real average.
- A crisis abroad adds 1.05 for each unit of severity, 2.1 at most, halving every two quarters. With the multiplier that is at most about 4.

- Losses are cut for a President, because the campaigns multiplier makes each one bigger: a stalled federal budget .15 (a governor's is .6), a federal shutdown 1 (a governor's 2.5), waiting in a crisis .4 for each unit of severity (was 1.2), a deployment past 60 days without approval .15 to .5 (was .5 to 1.5), and a bad verdict on a crisis 35% of what it was.

## Measured
The first figures here (53 of 72, 31 of 72, 84 of 144 and 103 of 144) came from a two-year term and are withdrawn. Full terms, before and after the change of 2026-12-29, are in `presidential-reelection.md`.

## Simplifications
- The size of each loss is fitted to that win rate. It does not come from a source.
- The sizes are game figures chosen to land near these averages.
- Every new President gets the same goodwill. A second term gets none.
- A law is still worth a little more than the average of the real cases (about 1 point), so signing something people want is noticed.
- A law that raises taxes on most households keeps its full cost for a President; none of the cases above is one.

## Jobs (added 2027-01-02)
- Reagan, Gallup: 60% on July 17, 1981, 37% on January 14, 1983, 52% to 55% in July 1984. https://www.presidency.ucsb.edu/statistics/data/ronald-reagan-public-approval . Unemployment in those months: 7.2%, 10.4%, 7.5%. https://fred.stlouisfed.org/graph/fredgraph.csv?id=UNRATE&cosd=1977-01-01&coed=2012-12-01 . Both opened 2027-01-02. That is 6 to 7 points for each point of unemployment.
- Obama shows it is not always so: 49% in January 2010 at 9.8%, 45% in July 2012 at 8.2% (same two sites).
- Rule: `PRESJOBS` .8. With the multiplier and the sentiment index a point of unemployment now costs a President about 4 points, was 2.4. A game figure between the two cases.
