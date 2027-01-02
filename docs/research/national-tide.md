# National tide: how the president's party fares in state legislative elections

Read 2026-12-27. Status: sizes checked against the sources below; Ballotpedia's own "Changes in state legislative seats" pages returned no text when fetched, so the presidential-year totals come from Wikipedia's election pages (which cite Ballotpedia and NCSL); verify against Ballotpedia's tables when they can be read.

## Sources opened
- Ballotpedia News, [A look at historical data on midterms and state legislative elections](https://news.ballotpedia.org/2022/03/08/a-look-at-historical-data-on-midterms-and-state-legislative-elections/) (read 2026-12-27): first midterms since 1922, the president's party lost an average of 388 state legislative seats (Democratic presidents) and 345 (Republican presidents); only two first midterms saw a gain (1934, +94; 2002, +129). The page does not cover presidential years.
- Wikipedia, [2018](https://en.wikipedia.org/wiki/2018_United_States_state_legislative_elections), [2020](https://en.wikipedia.org/wiki/2020_United_States_state_legislative_elections) and [2024](https://en.wikipedia.org/wiki/2024_United_States_state_legislative_elections) state legislative elections (read 2026-12-27, totals summed from the results tables by the reader):
  - 2018 (Trump, midterm): Democrats +312, Republicans -304, of 6,064 seats up.
  - 2020 (Trump, presidential year): Republicans +151, Democrats -150, of 5,876 seats up. The sitting president's party gained.
  - 2024 (Biden's party not on the top of the ticket; Trump won): Republicans +55, Democrats -49, of 5,809 seats up.
- NCSL, [A tale of two midterms](https://www.ncsl.org/news/details/a-tale-of-two-midterms) and [2022 midterm elections: 11 takeaways](https://www.ncsl.org/news/details/2022-midterm-elections-11-takeaways): listed by search, not read in full. A search summary says the president's party lost seats in every midterm since 1902 except 1934 and 2002 (search level; the game's tide is tuned on the seat counts above, not on this sentence).

## Findings
- Midterms: a consistent, large loss for the president's party (about 5-6% of the seats up on average, 2018 about 5%).
- Presidential years: net swings are small (2-3% of seats up) and do not consistently run against the sitting president's party (2020 ran toward it; 2024 ran toward the party that won the White House).

## What the game does (`natTide`, `tideNote`, contest.js)
- Midterm year: the party in the White House starts 3.0 behind before the economy (`TIDE_MID`); times the race weight (`TWS`, 0.45 for a legislative seat) this is 1.35 points.
- Presidential year: no standing penalty (it was 1.2, about 0.5 points in a legislative race, against the White House party in every year). Only unhappiness moves it: unemployment above 4.4% and a negative national mood, in every year.
- The player is told: on the party step of setup and on the Elections tab, with the live number (`tideNote`).

## Deliberate simplifications
- One national number moves every race the same way, scaled by the office; real swings vary by state and by the presidential vote there.
- Points of vote share are not seats; the seat-to-vote conversion in real legislatures is not modelled here.
- In a presidential year the real swing can follow the presidential winner (coattails). State legislatures do not follow it; Congress does since 2026-12-30 (`coattails.md`).
