# Courts: bench turnover and nominations

## Sources
- Federal Judicial Center, Biographical Directory of Article III Federal Judges: https://www.fjc.gov/history/judges
- U.S. Senate, Supreme Court nominations: https://www.senate.gov/legislative/nominations/SupremeCtNominations1789present.htm
- Ballotpedia, State supreme court (sizes and selection): https://ballotpedia.org/State_supreme_court

## Findings
- Article III justices hold office during good behavior; the 21st-century pattern is strategic retirement in the late 70s or 80s (Breyer 83, Kennedy 81, Stevens 90, O'Connor 75, Souter 69). Mean tenure of recent retirees is about 26 years.
- State supreme courts have five, seven or nine justices (Ballotpedia; 28 states seven, 16 five, 4 nine, per an older Daily Brew; to verify against the current table). Selection varies (election, appointment, merit plan) and about 31 states set a mandatory retirement age of 70-75.

## Verification of the game (audit, seeds 1-5, 200 quarters)
- Before: federal justices left at a median of 72 (range 67-80), mean tenure 15.7 years. Too early.
- After: mean exit about 77, range 70-93, mean tenure 20 years (the starting bench begins mid-career, which lowers the mean).
- Nomination text showed a random "age N" different from the age the seated justice then held. Fixed: age is set once when candidates are generated.

## State courts of last resort (implemented)
Source: National Center for State Courts and Brennan Center tables as reproduced at https://en.wikipedia.org/wiki/State_supreme_courts_in_the_United_States (secondary; primary NCSC page to verify). The table lives in `SCT` (`src/courts.js`): size 5, 7 or 9 per state, selection method (partisan election, nonpartisan election, Missouri plan, governor plus commission, governor plus Senate, governor plus council, legislature), term and mandatory retirement age.
- Elected and Missouri-plan courts: vacancies are filled by the governor with no Senate vote; at the end of a term the voters decide (`ctVoters`). Outliers relative to the state's own politics lose far more often than mainstream justices (tested). Missouri-plan and commission shortlists are drawn closer to the center.
- Confirmation states (governor plus Senate or council, legislature) keep the confirmation vote.
- A mandatory retirement age forces a justice off the bench; others follow the same late-70s hazard as the federal bench.
- OK and TX also have a criminal-appeals court of last resort; only the main civil court is modelled. Re-appointment of governor-appointed justices at term end is treated as automatic.

## Simplifications (deliberate, still open)
- State laws are reviewed only by the state supreme court; real federal-claim challenges would go to federal courts and the U.S. Supreme Court.
- No recusals, no certiorari discretion beyond the salience rule.
