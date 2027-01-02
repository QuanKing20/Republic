# State leans and apportionment (data pass, Dec 2026)
- Lean = state 2024 presidential margin (Harris minus Trump, vote-share points; Wikipedia, "2024 United States presidential election", results by state) minus the national margin (-1.5; Trump 49.8, Harris 48.3). The nation sits near zero so the game's own national mood/tide terms are not counted twice. Population-weighted lean in the game: about -0.3 (was +3.9 with 2020 margins, which were raw and inconsistent with a neutral tide).
- House seats: Census 2020 apportionment; electoral votes = seats + 2, DC 3, total 538; checked against the 2024 table (all 50 agree). Maine/Nebraska district splits still to do (all states winner-take-all).
- Verification: margins and electoral votes read from the Wikipedia 2024 results page; Census table not read directly (matches the electoral table).

## Maine and Nebraska district votes
Both give 2 electoral votes to the statewide winner and 1 per congressional district (Maine 2 districts, Nebraska 3). District results read from Wikipedia: ME-1 Harris 59.69, Trump 38.09 (+21.60); ME-2 Harris 44.46, Trump 53.50 (Trump +9.04); Maine statewide Harris +6.9; NE-1 Trump +12.97; NE-2 Harris +4.59; NE-3 Trump +53.59; Nebraska statewide Trump +20.46 (district margins computed from the listed percentages). The game adds each district's offset from its state to the state's lean in the same election model, so 2024's 3 to 1 (Maine) and 4 to 1 (Nebraska) results are reproduced at 2024 leans.

## A lean is counted once (2027-01-02)
Found in a career played by hand: a lead of 8.4 points gave 316 electoral votes and one of 12.2 only 328, with Florida lost by 3.1. Measured over the 50 states, the leans were stretched: Florida stood 15 points from the nation (11.6 in the table), California 28 (21.6). Cause: "Ideology fit" was measured from each state's own middle, and a 2024 margin already holds what the state thinks of a liberal and a conservative. For President it is now measured from the middle of the country (`mid: 0`, `termsOf`).

| National lead, Democratic | Electoral votes before | Now | The same swing in every state |
|---|---|---|---|
| 3 to 6 points | 310 | 315 | 318 |
| 6 to 9 | 319 | 319 | 319 |
| 9 to 12 | (not seen) | 384 | 353 |
| 12 to 15 | (not seen) | 387 | 417 |

So 8 points still give about 319. That is the real map of 2024, in which the next Republican state after Arizona (4.0 from the nation) is Ohio (9.7); the map of 2008, when 7 points gave 365, had more close states. Test: `tests/second-round-0102.test.js`.
