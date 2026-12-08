# NPC chamber elections: incumbent turnover (calibration note)

**Status:** verified against the sources below; simplifications listed.

## Question
Do autonomous incumbents lose, retire and leave at believable rates, so that chambers renew themselves and a player's rivals and successors come from a living pool?

## Sources
- Ballotpedia, [Incumbents defeated in state legislative elections, 2022](https://ballotpedia.org/Incumbents_defeated_in_state_legislative_elections,_2022): 229 incumbents (4.7% of those who filed) lost primaries and 179 (3.9% of those running) lost general elections; 2022 was the lowest general-election rate since 2010.
- OpenSecrets via Ballotpedia, [94% of incumbents won re-election in 2022](https://news.ballotpedia.org/?p=26422): U.S. House incumbents retained 94% of races (primaries included); the rate has never fallen below 85% and peaked at 98% (2004) and 97% (2016).
- Ballotpedia, [Annual Congressional Competitiveness Report, 2022](https://ballotpedia.org/Annual_Congressional_Competitiveness_Report,_2022): 14.3% of members did not file for re-election in 2022 (11.8% in 2018, 9.6% in 2020).
- Congressional Research Service, R47470: average tenure about 8.5 years in the House and 11.2 years in the Senate.

## Findings (baseline before this change, `LOCAL_NZ = 1.6`)
| Measure (120 quarters, 8 states, matched seeds) | Game before | Game after (3.0) | Real |
|---|---|---|---|
| State House incumbents defeated in general elections | 1.8% | 3.3% | 3.9% (2022) |
| U.S. House incumbents defeated in general elections | 1.6% | 3.4% | about 2–4% (6% with primaries) |
| Mean tenure after 30 simulated years: State House / State Senate / U.S. House / U.S. Senate | 8.3 / 10.4 / 10.4 / 9.7 y | 9.0 / 10.0 / 10.4 / 9.5 y | n/a / n/a / 8.5 / 11.2 y |

The local candidate factor in `vs()` (scandal, a strong challenger, a local issue) had a standard deviation of 1.6 points of vote share against a partisan-lean term of up to ±15, so a seated incumbent almost never lost unless the district lean flipped. Tenure was already near the real figures because retirements and promotions (`mind.js`) carry most turnover, so only the defeat rate is recalibrated; tenure stays where it was (differences between the two columns are within the spread between seeds).

## Change
`LOCAL_NZ = 3.0` in `src/politics.js`. It applies only to NPC-versus-NPC chamber races (`campaign.js chamberRace`); the player's contests carry their own hidden term (`contest.js C.hid.nz`) and are unchanged. `gs()` still draws six `rnd()` values, so every other stream is unchanged.

## Documented simplifications
- Primary defeats and retirements are modeled separately (`mind.js`, `contest.js`); this note calibrates general-election losses only. The real combined House loss rate (6%) is still above the simulated total.
- U.S. Senate tenure (9.5 y) is below the real 11.2 y both before (9.7) and after; not changed here.

## Verification
`tests/npc-turnover.test.js` measures the pooled State House and U.S. House incumbent defeat rate over three seeds and 64 quarters and requires 2.5–6.5% (the old setting measures 1.75% and fails).
