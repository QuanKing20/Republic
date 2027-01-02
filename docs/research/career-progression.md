# Career progression to governor and president

Branch `claude/career-progression`, based on candidate `966030850394` (PR #145 head). Owner of this note: the career-progression lane.
The owner's matched benchmark improved from 0/6 to 3/6 natural careers holding a higher office in 40 quarters. This note records what a longer
measurement shows (64, 120 and 200 quarters), which causes were confirmed, what changed and what was measured afterwards.

## Sources

| Source | Finding used here |
|---|---|
| Pew Research Center, [Most U.S. presidents have been in their 50s at inauguration](https://www.pewresearch.org/short-reads/2023/10/10/most-us-presidents-have-been-in-their-50s-at-inauguration/) | Median age at first inauguration is 55; the oldest was 78 (2021). The Constitution fixes only the floor (35). |
| CRS, [Membership of the 119th Congress: A Profile (R48535)](https://www.congress.gov/crs_external_products/R/PDF/R48535/R48535.3.pdf) | Mean age 57.9 (House) and 63.9 (Senate); mean service 8.6 years (House) and 11.2 years (Senate); 20 % of senators and 30.6 % of representatives had two years or less. |
| OpenSecrets via Ballotpedia, [Annual Congressional Competitiveness Report, 2022](https://ballotpedia.org/Annual_Congressional_Competitiveness_Report,_2022) | House incumbents win about 94 % of races; Senate incumbents about 88 % since 1990. Used as the NPC turnover baseline (see `npc-electoral-calibration.md`). |
| Cohen, Karol, Noel and Zaller, *The Party Decides* (University of Chicago Press, 2008) | Presidential nominations are shaped by party elites before voters; officeholder stature (governors, senators) predicts who is treated as a serious candidate. Page references were not checked; the finding is used qualitatively only. |
| U.S. Constitution, Art. I §2-3 and Art. II §1 | Minimum ages 25, 30, 35. Eligibility is the only legal lock; the game keeps it (`eligP`). |

## What the model did (measured, candidate `96603085`)

Matched natural-career matrix: climber, networker, statesman and strategist x 12 states/parties/seeds (`tools/career-bench.js run`, no state edits,
players start as State House members in competitive seats), sampled at 64/120/200 quarters. Holding each office at least once:

| Horizon (48 careers) | State Sen. | U.S. House | U.S. Sen. | Governor | President |
|---|---|---|---|---|---|
| 64 quarters (16 y) | 8 | 21 | 11 | 8 | 5 |
| 120 quarters (30 y) | 8 | 30 | 17 | 11 | 14 |
| 200 quarters (50 y) | 8 | 33 | 23 | 16 | 21 |

Confirmed weaknesses:

1. **Age had no effect, and the player never aged out.** Median age at first reaching the presidency was 75 (maximum 101); 12 of 21 presidents
   were over 70 on arrival, against a real median of 55 and a maximum of 78. Voters had no way to weigh it (NPCs retire and die; the player did not).
2. **The readiness checklist was cosmetic.** `ready()`/`viab()` feed only the candidacy screen. The screen says an unready run "will be uphill",
   but nothing in `termsOf`/`pScore` read it. A State House member with 5.5 years, three laws and no higher office (Vermont, seed 161) won the
   presidential nomination from two generic governors and the presidency 23 quarters (six years) into the career, 4 wins and 0 losses.
3. **Institutional leadership counted for nothing.** Committee chairs and chamber leaders (`G.cm[..].chair`, `G.ld[..].lead`) changed nothing
   about recognition, standing with party leaders or fundraising. Real chairs and leaders are marked by exactly those advantages.
4. **Candidate-selection bots, not the game, explain the rest** (documented so nobody fixes the wrong thing): the QA `strategist` never climbs because
   `Brain.climb` returns while any campaign exists, and a sitting State House member always has a re-election campaign (11 of 12 careers never left
   the State House; with the guard corrected they reach the State Senate and U.S. House in 55-63 quarters). Patch: `qa-review/patches/strategist-climb-guard.patch` (not applied here;
   `tools/qa` belongs to the QA lane). The `statesman` bot breaks after the first ready office, so it rarely tries governor.
5. **Not defects** (measured): filing fees block 0-12 % of rung-quarters for one or two fundraising slots; election timing (WINDOW) is
   50-60 % of rung-quarters and follows the real calendars; incumbent legislators win 91 % of re-elections (real: 94 % House); NPC
   turnover per two years is 15 % (U.S. House) and 4 % (U.S. Senate) in idle worlds, within the calibrated band; losses are accurate polls (CA R
   climber lost a U.S. House race polling 43.3 %, result 42.8 %), dominated by partisan lean (+6.3 points in won, -1.6 in lost higher-office races).

## What changed

| Change | Where | Why it is explainable |
|---|---|---|
| **Age and stamina** election term: 0 up to 72, then 0.18 points of share per year to age 80 and 0.5 a year after, capped at 12, applied to both nominees by the same rule (only the difference counts) | `contest.js` `ageDoubt`/`ageGap`, a public term (appears in polls and `why()`) | Age is public information. Biden's 2024 withdrawal and the oldest-inauguration record (78) show it is a live factor. Nobody over 80 has ever won a major-party nomination. |
| **Age in party primaries**: the same doubt at 0.4 weight, for every candidate | `pScore`/`pTerms`, `PTERM.age` ("Age") | Primary electorates and party leaders weigh it before the general electorate does. |
| **Qualifications** in party primaries: `stdTerm`, from the candidacy checklist, capped at the weakest requirement plus one half, weight 5 for U.S. Senate and President, 2.5 for governor, none for U.S. House and State Senate | `contest.js` `pScore`/`pTerms`/`PTERM`, `candidacy.js` `viab()` | Makes the "uphill" promise real, without adding a lock: a qualified candidate gains up to +1, an unqualified one loses up to 4 (a missing national profile alone: -1.75 points of primary score). *The Party Decides* finds elites steering national nominations; House and State Senate primaries are local contests and state legislators routinely step up. Applying the term there cut the owner's 40-quarter metric from 8/18 to 5/18 careers in a higher office, so it was removed there. |
| **Institutional leadership**: chair +3, ranking member +1.5, chamber leader +6 "points"; counted in `fame()`, in standing with party leaders (`standing().par`) and as +2.5 % fundraising per point | `career.js` `instLead` | Chairs and leaders gain recognition, peer respect and donors. Executives hold no chamber post, so it is zero for them. |
| **Race outlook** on the candidacy screen: Favorable / Competitive / Uphill with its reasons (partisan lean of the electorate, who holds the seat, your standing) | `candidacy.js` `outlookOf`, `detailH` | Strategic opportunity became visible: a player can compare an open seat in a friendly state with an entrenched incumbent before declaring. Pure query, no state, no `rnd()`. |

No new random draws, no saved fields: save version unchanged (11). The qualifications term is computed fresh each call (an earlier cached version could only
differ between a loaded and a continuous game; results and run time are identical without it).

## Verification (final tree `22b63b2`; baseline = candidate `96603085`)

Same 48 natural careers (`tools/career-bench.js run --seeds=12 --q=200 --races`, deterministic: the same job gives the same career in any process), holding each office at least once:

| Horizon | | State Sen. | U.S. House | U.S. Sen. | Governor | President |
|---|---|---|---|---|---|---|
| 64 quarters | before | 8 | 21 | 11 | 8 | 5 |
| | after | 7 | 22 | 9 | 6 | 1 |
| 120 quarters | before | 8 | 30 | 17 | 11 | 14 |
| | after | 7 | 31 | 16 | 12 | 10 |
| 200 quarters | before | 8 | 33 | 23 | 16 | 21 |
| | after | 7 | 32 | 21 | 14 | 16 |

Other measures (before → after):

- The owner's matched metric (climber matrix, 6 careers, 40 quarters, three seed bases 1/50/90): holding a higher office 2,3,3 → 2,3,3 (an intermediate version that applied the term to House and State Senate primaries gave 2,2,1 and was corrected).
- Fastest presidency 23 quarters (six years, from the State House, with no higher office) → 55 quarters. Median 103 → 103. Fastest governorship 31 → 31, median 71 → 79 quarters.
- Age on first winning the presidency: median 75, maximum 101, 12 of 21 over 70 → median 68, maximum 82, 5 of 16 over 70 (3 over 78, the real record).
- Win/loss by office over the 48 careers: President 39/49 → 30/44, Governor 56/26 → 41/37, U.S. Senate 49/15 → 40/10, U.S. House 58/25 → 63/41.
- NPC turnover per two years was measured on the candidate (15 % U.S. House, 4 % U.S. Senate in idle worlds, inside the calibrated band). The only change that reaches NPC-only contests is the age term for nominees over 72; the qualifications and leadership terms read the player alone. Not re-measured separately.
- Governor and President remain reachable naturally: 12/48 and 9/48 by 120 quarters, 14/48 and 16/48 by 200, by 64 quarters 6 and 1. They are no longer reachable by a first-term State House member with no record.
- Save/load: `tools/qa/qa.js reload` on successful (NY D 226 at governor level, TX R 122) and unsuccessful (VT D 161, formerly a six-year president, now stalled in the State House) careers: nothing a player can see differs. In a sample of ten networker careers (72 quarters, 8 compared) the candidate shows two non-visible stored-state differences (NE D 135 `G.USH.234.car`, KY R 213 `G.USS.33.acc`) and the tree at `2546aa2` three (the same NE D 135, plus CA R 148 and KY R 213 in `car`); different careers diverge because the careers themselves differ. A career chronicle list held once in the seat and once in `G.me` is the likely cause and is reported to the QA lane; nothing a player can see differed in any of them.

Regression tests: `tests/career-progression.test.js` (12 tests: age doubt, symmetric gap, public term, leadership credit, executives, qualifications in primaries, explained primary terms, natural careers by 64 quarters, the viability label cap, age in primaries, outlook). Mutation-checked: removing the age term, the qualifications term, the leadership credit or setting a House weight fails the matching test.

## Remaining weaknesses (stated, not hidden)

- The player still cannot die or retire by age; only the electoral doubt grows. Median age at 200 quarters is 95. A health and retirement flow needs an ending screen and a save migration; not attempted here.
- NPCs out of office do not age (their age is derived from years served) and in office they age 1.6 years per year, so two NPC nominees over 80 can still meet; the age term compares them by the same rule.
- Presidential general-election polls report a home-state share, not a national or electoral-college figure.
- Presidential primaries draw at most two NPC rivals per party (`hopefuls(k,p,3)` including the player): a thin field for a national nomination.
- The QA `strategist` bot never climbs (`Brain.climb` returns while any campaign exists) and the `statesman` bot breaks after the first ready office; both are QA-lane files (`tools/qa`), so the corrected guard is shipped as `qa-review/patches/strategist-climb-guard.patch`, not applied.
- Governor win rate for candidates is 52 % (real incumbents about 90 %, open seats about 50 %); the bots rarely wait for an open seat in a friendly state, which the new Outlook line is meant to help a human do.
- The partisan lean of the player's home state still dominates statewide results (+6.3 points in won, -1.6 in lost higher-office races): the strongest single barrier, deliberately kept.
