# How lopsided an even seat can be (2027-01-02)
Used by `legShare`, `legFlow` and `LEGCAP` in `desktop-preview/src/contest.js`.

- Found in careers played by hand: an even state House seat won 66 to 34, and another 72.8 to 27.2.
- Real races: Minnesota, November 2024, votes for President and for state House in each district, summed from the Secretary of State's precinct file, opened 2027-01-02: https://www.sos.mn.gov/media/yt3llxwd/2024-general-federal-state-results-by-precinct-official.xlsx . The sums are in `data/mn-2024-house-by-district.csv`.
- 127 of 134 districts had both parties. The Democratic candidate's share stood 2.1 points below the vote for President on average, with a standard deviation of 2.5 points and never more than 10.5 points apart.
- In the 22 districts within 8 points of even, the winner had 50.0% to 58.2%.

## Rule in the game
In a race for a state House or state senate, the lead beyond both the district's lean and half the votes counts in full up to 9 points and then bends toward 12. 73% in an even seat becomes 62%, 58% stays 58%. Who wins never changes, so no odds change. The groups of voters behind the share are worked out again, and "Party loyalty and crossover" takes up the difference.

## Simplifications
- One state and one year. Minnesota's races are well contested, so a state with many weak candidates may be more lopsided. That is why the limit is 12 and not the 10.5 seen there.
- The lean in the game does not include the mood of the year, which is part of the 12 points here.
- Congress, governors and the President are not changed.
