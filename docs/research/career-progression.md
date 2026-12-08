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
| Cohen, Karol, Noel and Zaller, *The Party Decides* (University of Chicago Press, 2008) | Presidential nominations are shaped by party elites before voters; officeholder stature (governors, senators) predicts who is treated as a serious candidate. **To verify:** page references; the finding is used qualitatively. |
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
| **Age and stamina** election term: 0 up to 72, then 0.12 points of share per year, capped at 3, applied to both nominees by the same rule | `contest.js` `ageDoubt`/`ageGap`, a public term (appears in polls and `why()`) | Age is public information. Biden's 2024 withdrawal and the oldest-inauguration record (78) show it is a live factor. The size is deliberately modest. |
| **Qualifications** in party primaries: `stdTerm`, from the candidacy checklist, capped at the weakest requirement plus one half, weight 5 for governor/Senate/President, 2.5 for U.S. House/State Senate | `contest.js` `pScore`/`pTerms`/`PTERM` | Makes the "uphill" promise real, without adding a lock: a qualified candidate gains up to +1, an unqualified one loses up to 4 (a missing national profile alone: -1.75 points of primary score). |
| **Institutional leadership**: chair +3, ranking member +1.5, chamber leader +6 "points"; counted in `fame()`, in standing with party leaders (`standing().par`) and as +2.5 % fundraising per point | `career.js` `instLead` | Chairs and leaders gain recognition, peer respect and donors. Executives hold no chamber post, so it is zero for them. |

No new random draws, no saved fields: save version unchanged (11), seeds that never reach these terms replay identically (verified:
six 64-quarter careers identical before and after for the age and leadership changes alone).

## Verification

See DEVELOPMENT.md and the ledgers for the before/after tables, replays of successful and unsuccessful careers and the regression tests
(`tests/career-progression.test.js`).

## Remaining weaknesses (stated, not hidden)

- The player still cannot die or retire by age; only the electoral doubt grows. A health system would need an ending flow and a save migration.
- Presidential general-election polls report a home-state share, not a national or electoral-college figure.
- Presidential primaries draw at most two NPC rivals per party (`hopefuls(k,p,3)` including the player): a thin field for a national nomination.
- NPCs out of office do not age (their age is derived from years served), so idle pools of former hopefuls stay frozen.
