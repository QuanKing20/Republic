# Lieutenant governors and succession (governing accuracy audit, December 2026)

Status: **to verify** against each state's constitution; no state source was read in this audit.

- Most states have a lieutenant governor who takes over if the governor dies, resigns or is removed. Oregon and Wyoming pass the office to the Secretary of State; Maine and New Hampshire to the President of the Senate (from general knowledge of the National Lieutenant Governors Association's summaries; **to verify**). Tennessee and West Virginia's Senate leaders also carry the title.
- In about half of the states the governor and lieutenant governor are elected separately and can be of different parties.

## Game (campaign.js: `ltOf`, `ltMake`, `ltEnsure`, `govExit`, `govDies`)

One computer-run person per governor, of the governor's party, titled per state, shown on the Executive hero. A computer-run governor can die in office with the same age hazard as the President (`hn` roll, never `rnd()`), and the first in line takes the oath and serves out the term; the office stays vacant for four quarters. Never fires for the player, in the player's own governor race or before age 50.

## Simplifications

Separate election and party mismatch are not modeled; resignation, impeachment and removal are not modeled (only death); other states' governors do not get a first in line.

## Arizona

Arizona voters approved Proposition 131 on 8 November 2022 (1,299,484 to 1,056,433) creating a lieutenant governor elected on a joint ticket, first elected 3 November 2026 and taking office in January 2027 (Ballotpedia, https://ballotpedia.org/Arizona_Lieutenant_Governor_Amendment_(2022), read through search results). The game starts in 2027, so Arizona has one.
