# Public opinion and polling (UI completion pass 2)

Status: practice described from standard survey methodology; the sampling figures are arithmetic.

## Findings
- **Four different measurements.** Pollsters report (1) *name identification* (share who recognize a name), (2) *favorability* (favorable, unfavorable, and "never heard of / no opinion"), (3) *job approval* (asked only about someone who holds an office) and (4) the *ballot test* ("If the election were held today, for whom would you vote?"), which includes undecided voters. They are different questions and move independently. Unknown candidates typically poll with a large "never heard of" group and a large undecided share. Sources: AAPOR standards and glossary, Pew Research Center methodology pages. Wording differs by pollster; the game's wording is its own.
- **Sampling error.** For a simple random sample the 95% margin of error is about 1.96 × √(p(1−p)/n); at p = 0.5, n = 400 gives ±4.9 points, n = 800 gives ±3.5, n = 1,000 gives ±3.1. The margin on the *gap* between two candidates is roughly double. Real polls add design effects and house effects (a pollster's systematic lean).
- **Polling average.** Averages of several polls from different firms are more reliable than any single poll.
- **Race ratings.** Forecasters (Cook Political Report, Sabato's Crystal Ball, Inside Elections) use Solid/Safe, Likely, Lean and Toss-up. Ratings combine fundamentals (district partisanship, incumbency, candidate quality, money, national environment) with polling. Exact cut points are the forecasters' judgment; the game's cut points are a documented simplification (margin under 3: Toss-up; under 8: Lean; under 15: Likely; otherwise Safe).
- **Incumbency.** Incumbents are far better known than challengers and have historically held an advantage of a few points (the size in the game is a tuning choice: first re-election in an even seat is about two in three).

## Game rules and simplifications
- Name ID, favorability and job approval are separate. A private citizen has no job and therefore **no job approval**; the game never shows a default 50%.
- Favorability is measured among those who know you: it follows your reputation, your standing with groups, and the district's partisanship. The remainder are "never heard of".
- Undecided voters rise as name ID falls. Voters who do not know a challenger default to party and to the incumbent's image.
- Every published poll has a fictional pollster, sample size, margin of error and a small house effect. Noise is deterministic (`hn`), uses no random numbers and never leaks the hidden terms of an election: once a campaign exists the ballot test is the engine's own `pollOf`.
- Race ratings use the cut points above and the polling average.
