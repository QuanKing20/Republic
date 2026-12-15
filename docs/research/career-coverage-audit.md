# Career coverage and win-rate audit (2026-12-14)

Branch `claude/career-coverage-audit-1214`, from frozen #250 (`10baa5e593f5da16b4a75da7f4890693119f44f4`). No production political weight was changed. ELX and REPX stay off. The only change under `src/` is the post-defeat campaign fix transferred from #251 (below).

## Questions and short answers

| Question | Answer |
|---|---|
| Why do automated players never take the State Senate? | Testing-bot limits, not a game defect. Four independent causes (next section). Bots written to use the rung reach it in 75-83% of 72-quarter careers. |
| Can every office be reached by natural play? | Yes. Natural strategies, no state edits: State Senate, U.S. House, U.S. Senate, Governor and President were all held by natural careers (tables below). |
| Are win rates unusually high? | Not overall. A State House incumbent wins 82-84%, a typical figure for real incumbents. Two cells are close to risk-free and are worth a design decision (below). Higher offices are 44-57% in the balanced holdout. |
| Is there a dominant strategy? | One is close: stay in the State House and work the chamber (`legislator`, `strategist`: 91-92% of races won, 46 of 48 careers never held another office). It is not free: it forgoes every other office. Doing nothing is punished (56%). |
| Are poor decisions punished enough? | Partly. Campaign effort is worth 13 points; passivity 35 points; a defeat costs 27 points in the next seat race. Not measured: how long a defeated player stays out of office, and the lasting cost of a bad bill. |

## Why the bots never take the State Senate

Measured over 16-24 careers per strategy, 72 quarters, player aged 45, competitive seat (`tools/qa/career/coverage.js`).

1. `legislator`, `cautious` and `idle` contain no climbing code. They cannot take any rung.
2. `strategist` (and `strategist-citizen`) call `Brain.climb`, which begins `if (s.camp) return null`. A sitting member always has the automatic re-election campaign, so the call never gets past that line while in office. They held a higher office in 0-13% of careers.
3. `climber` and `chaos` ask for `legal(k).ok` without doing the ballot work. A first-time State Senate candidate in Ohio needs 150 petition signatures (no fee alternative); a U.S. House candidate needs only a filing fee that the bot's fundraising covers. State Senate was legal in about 5% of rung-quarters (22 of 480), U.S. House in 90%. `climber` reached the State Senate in 6% of careers and the U.S. House in 69-81%.
4. `statesman` prepares ballot access but requires the game's viability rating to be 0.65 or better. It reached the State Senate in 31-46%.

The rung is also open in only about two thirds of quarters (it depends on the state's senate calendar), which a one-shot check each quarter handles correctly.

**Correction to #251.** That note said the existing bots never take this rung (0 of 144 careers). In this audit `statesman` reached it in 5 of 16, 6 of 16 and 11 of 24 careers in three independent sets. The lab's 60-quarter horizon, mixed start ages and per-bot rotation probably explain the gap; it did not use the strategies in a way that exercised petition work. The claim should be read as "most bots, not all".

## New testing strategies (natural: they call only the interface's own actions)

`tools/qa/play/strategies.js`: `ascender` (State House, State Senate, U.S. Senate, President), `ascender-house` (State House, U.S. House, U.S. Senate, President), `ascender-gov` (State House, State Senate, Governor, President) and `coaster`, the control that does the same work but never spends a slot or dollar on a campaign. They differ from `strategist` in one thing: they stand for the next rung while the automatic re-election campaign is running, collect the signatures or fee the game asks for through `prepare`, and accept any rung the game rates Underdog or better, because only legal eligibility locks a rung.

## Reach (share of careers that held the office, 72 quarters, age 45, balanced design, n = 24 each; 95% Wilson interval)

| Strategy | State Senate | U.S. House | U.S. Senate | Governor | President |
|---|---|---|---|---|---|
| ascender | 83% (64-93) | 29% | 58% (39-76) | 0% | 33% (18-53) |
| ascender-house | 0% | 100% | 67% (47-82) | 0% | 42% (24-61) |
| ascender-gov (legacy design, n = 16 per set) | 69-75% | 0% | 19% | 31% (14-56) | 31% |
| statesman | 46% | 54% | 54% | 4% | 13% |
| climber | 0% | 63% | 17% | 0% | 8% |
| strategist | 0% | 8% | 0% | 8% | 0% |
| legislator, cautious, idle | 0% | 0% | 0% | 0% | 0% |

Natural progression from the State House to the presidency took about 14 years in the example career (State Senate at quarter 39, U.S. Senate at 47, President at 55). Reaching the governorship is slower (31% in 72 quarters) because a governor's election year and the state calendar must line up.

## Win rates

Design. 216 balanced careers (nine strategies, 24 each, states crossed with party), 1,622 races, plus 48 ascender careers on safe and up seats. A first batch of 380 careers (legacy design, calibration and holdout seeds) agreed on every reach figure and every strategy ordering within the intervals, but **the legacy seed rule tied party to state** (even seed: Democrat in OH, CA, GA, NC, VA, NY; odd seed: Republican in the other six). Party and state effects in that batch are meaningless; the balanced design replaces it for any party or state statement. The old rule is kept as `--design=legacy` and is still what other tools use; it is documented here rather than silently changed.

| Cell | Balanced holdout |
|---|---|
| State seat, all | 80% of 1,187 |
| State seat, `legislator` / `strategist` | 91% / 92% |
| Incumbent / not incumbent (all offices) | 82% / 60% |
| State Senate | 49% of 98 (ascender 56%) |
| U.S. House | 56% of 155 |
| U.S. Senate | 57% of 96 (ascender 78% of 18) |
| Governor | 23% of 13 (too few) |
| President | 44% of 73 (ascender 64% of 14) |
| By viability shown: long shot / underdog / competitive / strong | 22% / 63% / 57% / 80% |
| Pre-election poll above 50% / below 50% | 92% / 30% |
| Starting seat safe / competitive / up (ascender) | State seat 99% / 89% / 72%; State Senate 85% / 56% / 33% |

Findings.
- The gradient is monotone where it should be (viability, poll, seat type) and party is not decisive when state is crossed in: the Democratic and Republican State House rates (84% and 76%) differ by 8 points across different state mixes, and the U.S. Senate rates are equal (57%).
- **Safe seat, 99% of 129 State House races won by the ascender.** The seat is labelled "Safe", so this is as described, but a player who picks it never faces a real election until they run for something else. This is a design choice for the owner, not a defect.
- A comeback after losing a seat is not easy: the next seat race is won 63% of the time against 90% after a win (balanced) and 61% against 91% (legacy). About one third of defeated careers (35%) still end the 72 quarters out of office.
- Win rates by incumbency in `coverage.js` data compare a player holding the office with everyone else; "challenger" includes comeback attempts and open seats, so it is not a measure of a pure challenger.
- Age was not varied (45 throughout) and the game has no global difficulty setting; the seat type chosen at the start is the only dial. Qualification effects are measured only through the game's own viability rating.

## Dominant strategies and consequences of poor decisions

| Contrast | Result |
|---|---|
| Campaign effort: `ascender` against `coaster` (same route, no campaigning) | 81% against 68% |
| Do nothing: `idle` against `legislator` | 56% against 91% |
| Passive: `cautious` (declines everything) | 41% of 46 races (balanced) |
| Standing when the game rates the run a long shot | 22% of 54 races (all offices, balanced); 1 of 7 for President |
| Defeat | next seat race 63% against 90% |

No dominant strategy was confirmed. The nearest is the careerist State House incumbent. It is believable (state legislative incumbents do win 90% or more of the time) but gives no reason to leave the seat. The reasons to climb (more power, a national stage) are in the game's other systems; this audit did not measure them. A candidate follow-up is "what does the careerist lose by staying", measured in law reach and legacy rather than elections.

## Confirmed defect, fixed (transferred from #251)

Declining "Supporters urge you to run again" printed "You stayed out of it", but the automatic comeback campaign opened at the defeat kept running. `inboxAct` now calls `setRun("none")` unless the player already holds the nomination (`src/office.js`, one line; the rest of the #251 diff to that file belongs to a different base and was not carried over). The regression in `tests/career-coverage.test.js` uses Ohio, Republican, seed 9100, the `legislator` strategy and an "up" seat, so it does not depend on the rare-state lab. It fails on the unfixed `src/office.js` (verified by stashing the change) and passes with it. A second test shows accepting the prompt still announces the comeback.

## Reproduction

```
node tools/qa/career/coverage.js --strategies=ascender,coaster --seeds=9600:9624 --q=72 --se=comp --out=run.jsonl   # balanced design is the default
node tools/qa/career/summarize.js run.jsonl
```

Raw data: `qa/career-audit-1214/balanced-design.jsonl.gz` (264 careers) and `legacy-design.jsonl.gz` (380 careers), with the generated summaries beside them. One career takes 4-9 seconds; the whole audit about 50 minutes on three cores.

## Limits

Small cells (Governor, President as incumbent) have wide intervals and should not be quoted as rates. The bots are scripted; a human player may pursue other routes. Nothing here changes a production weight, and no experiment from #251 (ELX, REPX, rare-state personas) is switched on.
