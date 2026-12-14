# Election balance review: the 99% safe-seat State House win rate (2026-12-14)

Branch `claude/election-balance-review-1214`, from `18b70015` (#253 head). Findings and proposals only. **No production political weight, save, package, spending or mobile change.** ELX and REPX stay off; nothing in this branch switches an experiment on.

## Short answers

| Question | Answer |
|---|---|
| Is a 99% general-election win rate in a Safe seat unrealistic? | No. The general election is realistic for a seat the player chose to be safe. State legislative incumbents lose 3.9% of general elections overall (2022, including competitive seats), and about 41% of seats had no major-party competition. A seat 10 points above 50% has no real general election in life either. |
| Then why does it feel like no challenge? | Because the **only** realistic threat to a safe-seat incumbent is the party primary, and the player almost never faces one. In 77 incumbent State House contests (12 careers), **0** had a primary challenger. Real incumbents face a contested primary 21-27% of the time. |
| Why is the primary challenge missing? | `buildContest` adds a challenger when `hn(hd.id, yr+9) < .1 + .3*scandal + .1*|ideo|`. `hn` is a pure hash of its arguments and the player's id is always 0, so **every game gets the same challenge years**. For 2026-2072 the player's value is below 0.14 only in 2044, 2048, 2054, 2057, 2059 and 2066. A career from 2028 meets the first one 16 years in. The record (votes, laws, scandal, approval) does not enter the chance at all. |
| Is it a difficulty-setting problem? | There is no difficulty setting. The only dial is the starting seat (`safe`, `comp`, `up`), which picks the district nearest a lean of +20, 0 or -10 toward the player's party. That dial works as labelled. |
| Should the safe-seat weights change? | No. Partisan lean (`dl/2`), incumbency (2.5) and result noise are consistent with the research. The fix belongs in the primary, and in telling the player where the danger is. |

## Evidence used (no new large simulations)

1. `qa/career-audit-1214/*.jsonl.gz` (#253): 264 balanced and 380 legacy-design careers; re-read here for State House races by start seat.
2. Two small probes, both in this branch: `qa/election-balance-1214/general-terms-first-race.json` (18 careers to the first general election, about 11 s) and `primary-challenge-probe.json` (12 careers, 48 quarters, about 45 s; command: `node tools/qa/career/primary-probe.js`).
3. The code: `src/contest.js` (`buildContest`, `termsOf`, `pScore`, `incHold`), `src/politics.js` (`vs`, `hn`, `distBuild`), `src/mind.js` (`mdVuln`), `src/sim.js` (seat choice).

### Safe-seat State House races, existing data (219 races, 40 careers, both designs)

| | Races | Won | Mean share | SD | Lowest |
|---|---|---|---|---|---|
| Player incumbent | 204 | 204 (100%) | 70.0% | 6.5 | 52.1% |
| Not incumbent when the race began | 15 | 14 | 62.7% | 16.1 | (one lost primary, 9.3% recorded) |

The single loss is a **primary** (a non-incumbent in Michigan; the record shows a poll of 0, which this instrument uses for "no general election"). Comparison, same data: competitive seats 85.7% for incumbents (mean share 57.1%, SD 7.5) and 70.9% for others; "up" seats 66.1% for incumbents. By the poll-versus-result gap, the model's election-night noise is small (SD 3.0 points), so a 16-20 point cushion cannot be overturned by it. The safe-seat result is therefore not "99% with luck", it is a margin of five or more standard deviations.

First-race terms in a safe seat (Ohio, Pennsylvania, North Carolina, Democrats; Texas, Georgia, Wisconsin, Republicans, seats near |lean| 20): partisan lean +/-10 points, incumbency +/-2.5, ideology fit up to +4, national tide, economic mood and experience each within about 2, late deciders and local factors within about 1.5. Total player share 66-67% for the Democrats and 57-59% for the Republicans (the probe's default player holds liberal positions, so the Republican bots start with almost no ideology-fit credit and still win by about 15 points; this is a bot artifact, not a party effect).

### Primary challenges

`node tools/qa/career/primary-probe.js` over 12 careers: **safe 0 of 42, competitive 0 of 35** incumbent contests had a primary challenger. A direct call to `buildContest("seat", yr)` for eight consecutive cycles from 2028 returned a one-candidate nomination every time. NPC incumbents have distinct ids, so their chance (10-14% per cycle plus 30 points with a scandal) is spread across years; the player's is not.

What a challenger would face in the model today: `incHold` gives an incumbent 0.05-0.95 in the primary score (0.5 for a neutral record), the incumbent also has the higher recognition (`csNew` adds 32 points of name recognition and 1.3x money for incumbents), and `mdVuln` for the player depends on approval and the ledger of recent laws. So an actual challenger would usually lose; the problem is not strength but that no one ever appears.

### Survivorship in "competitive seats get safer"

Mean incumbent share in competitive seats rises from about 51% (first cycle) to about 60% (seventh). This is partly survivorship (careers that lose a seat leave the incumbent group) and partly incumbency accumulation; the data here cannot separate the two. Not changed; flagged for a follow-up with a fixed cohort.

## Research

| Source | Finding used |
|---|---|
| Ballotpedia, *State legislative elections, 2022*, <https://ballotpedia.org/State_legislative_elections,_2022> | 179 incumbents lost general elections (3.9% of those running), the lowest rate since at least 2010. |
| Ballotpedia, *Incumbents defeated in state legislative elections, 2022*, <https://ballotpedia.org/Incumbents_defeated_in_state_legislative_elections,_2022> | 229 incumbents lost primaries (4.7% of those who filed), more than lost the general election for the first time since at least 2010. |
| Ballotpedia, *State legislative incumbents in contested primaries, 2022*, <https://ballotpedia.org/State_legislative_incumbents_in_contested_primaries,_2022> | 1,299 incumbents (27%) faced contested primaries. |
| Ballotpedia, *State legislative incumbents without general election challengers, 2022*, <https://ballotpedia.org/State_legislative_incumbents_without_general_election_challengers,_2022> | 1,734 incumbents (38% of those on the general ballot) had no challenger. |
| Ballotpedia, *Major party competition in state legislative elections, 2022*, <https://ballotpedia.org/Major_party_competition_in_state_legislative_elections,_2022> | 2,559 of 6,278 seats (40.8%) had no major-party competition. |
| Ballotpedia, *Annual State Legislative Competitiveness Report, vol. 14, 2024*, <https://ballotpedia.org/Annual_State_Legislative_Competitiveness_Report:_Vol._14,_2024> | 16.6% of seats open; 21.4% of incumbents in contested primaries; 61.7% of seats contested by both major parties; index 33.2 against a 14-year average of 34.0. |
| OpenSecrets, *Reelection rates in Congress*, <https://www.opensecrets.org/elections-hub/reelection-rates> (cited by `electoral-competition.md`) | Federal incumbents are a different, more volatile population (85-97%). |

Figures come from search summaries of those pages, not from reading each page in full; **to verify** before quoting in player-facing text. Not researched here: candidate quality effects (the literature on quality challengers and strategic retirement), term-limit and redistricting effects on turnover, and the size of the personal incumbency advantage in state legislatures. Candidate-quality proposals below are therefore design intent, not calibrated claims.

Documented simplifications that matter: districts are fictional and never redrawn (redistricting is a real source of incumbent loss); the seat's partisan base never moves except by the archetype drift in `driftDist`; there is one generic challenger type.

## Proposals (none implemented)

Ordered by value for effort. Every one touches the random stream or seed-pinned results, so each needs a measured before/after and must ship off by default until reviewed.

1. **Make the player's primary challenge depend on the record and the game.** Replace the fixed `hn(hd.id, yr+9)` for the player with a chance built from named terms: base about 0.12, plus mdVuln (approval, backfired laws, tenure), plus district mismatch (the same `mis` test `weak()` uses for NPCs), plus a scandal term, minus recent deals with the party leadership; draw it from `C.hid.sd` (the contest's own seeded stream) so it differs by game and uses no `rnd()` for the decision. Target 20-25% of incumbent cycles, matching the 21-27% contested-primary rate. Show the terms in the candidacy screen ("A challenger is likely because...").
2. **Keep challenger strength modest and explainable.** An incumbent should lose a challenged primary rarely (target 1-5% of all incumbent primaries; real: 4.7% in a peak year) and more often when the same terms that attracted the challenger are bad. Use existing `pScore`/`incHold`; do not add a flat bonus.
3. **Say what Safe means.** Start screen and Elections tab: "Safe seat: your party holds this district by about 20 points. Your general election is a formality; the risk is your own party's primary." No change to weights.
4. **Do not add a difficulty slider.** The project rules forbid flat bonuses and hidden handicaps; the seat choice is already an explicit, labelled dial. If a harder start is wanted, expose a fourth seat type (`swing`, lean about -3) rather than a multiplier.
5. **Measure what is still missing** (add to `coverage.js`, no engine change): per race whether a primary was contested and its result, time out of office after a defeat, and ages other than 45. The present primary-loss count is a heuristic (`poll == 0`).
6. **Optional, later:** redistricting at the census as the real source of incumbent loss and the reason a "safe" seat stops being safe. Large; needs its own research note first.

Acceptance for proposal 1-2 when someone builds it: across at least 24 balanced careers per seat type, 15-30% of incumbent State House cycles contested; incumbent primary loss 1-5%; Safe-seat general win rate stays above 95%; competitive seats unchanged within the existing intervals; `npm test` and the existing seed-pinned tests re-baselined deliberately and listed in the PR.

## Independent review of #250 and #253

Heads reviewed: #253 `18b70015`; #250 `759eed2d` (released, hosted tests passed on `7759153b`). #253 targets `work/desktop-next-1214` and contains #250 only up to `10baa5e5`.

**Integration risks**

1. **The full-simulation case inventory changes (confirmed).** `qa.js full` plans `Object.keys(STRATEGIES)` times 6 seeds (planner 2) plus 5 fixed jobs. #253 adds four strategies (`ascender`, `ascender-house`, `ascender-gov`, `coaster`): 22 strategies give **133 cases** against the **109** in `tools/ci/simulation-times-1214.json`. #250 states a profile that does not cover the inventory is ignored with a notice, so the calibrated six-shard schedule (1,066 s measured) silently falls back to an uncalibrated plan with 24 more, heavier cases. `tests/ci-simulation-plan.test.js` reads the stored profile and passes, so no test catches this. Needed before either merges: either exclude the new strategies from the acceptance plan (they are audit instruments) or regenerate the profile and digest for 133 cases and re-measure.
2. **New simulation cases are untested by the acceptance gate.** The ladder bots reach the Senate, governorship and presidency, systems the old bots rarely exercise, so the `--fail-on=high` gate may surface findings that are real but unrelated to either PR. Run them once on a branch before they join the required gate.
3. **Merge order and shared files.** #250's later commits touch `DEVELOPMENT.md`, `docs/CHECKPOINT.json` and `docs/CHECKPOINT.md`, which #253 also edits. Expect textual conflicts; the CHECKPOINT files are append-only histories, so keep both sides. Nothing else overlaps (`tests/ci-simulation-plan.test.js` is only in #250's delta).
4. **Stacking.** #253's diff against its target includes #250's commits; reviewers must read only `72efef96`, `5b6fc770` and the release. Retarget or rebase after #250 lands.
5. **Seed-pinned regression.** `tests/career-coverage.test.js` pins Ohio, Republican, seed 9100 and two ladder careers. Any later political-weight change (including proposals 1-2 above) will move those seeds; the tests must be re-baselined deliberately, and the first test should assert on the prompt and the campaign rather than on a found situation that depends on the loss happening.

**Missing verification**

- The `src/office.js` fix is checked only for the `G.run != "none"` branch. Not shown: that a player who declines while holding the nomination (`inRace`) keeps the campaign, and that no other `k=="run"` prompt can arrive for a sitting officeholder. Add one test each.
- No test covers the win-rate claims; they are in committed data and summaries only (appropriate), but the "99% Safe seat" cell comes from 129 races by one strategy (`ascender`); here 219 races across 40 careers and two designs give 99.5% (204 of 204 incumbent races), consistent.
- "A defeat costs 27 points in the next seat race" mixes comeback attempts and open seats (the audit notes this). Do not quote it as a pure challenger penalty.
- Hosted CI for #253 was not checked here (the instructions were not to wait on it).

**Not in scope and untouched:** #251's claim marker without a release; no action was taken on that branch.
