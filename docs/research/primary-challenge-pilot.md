# Primary challenge pilot (experiment PCX), 2026-12-14

Branch `claude/primary-challenge-pilot-1214`, from `abdd31c1` (release of the #254 election-balance review). **Experimental and off by default.** No production election weight, save shape, package, spending or mobile change. `ELX` and `REPX` stay off. Nothing here switches the experiment on; the owner decides.

## Question

#254 found that a safe-seat player incumbent wins 204 of 204 general elections (realistic) but is never challenged in the party primary (0 of 77 contests; real incumbents face a contested primary 20-27% of the time). The shipped challenge chance is `hn(hd.id, yr+9) < .1 + .3*scandal + .1*|ideo|`. `hn` is a pure hash and the player's id is always 0, so every career is challenged in the same years (re-measured here: **60 of 60 challenges in 554 incumbent cycles fell in 2044**, none in any other year) and the record never enters. Can a record-driven, seed-varied chance reach realistic rates, and do the player's decisions measurably change it?

## Real rates (what the experiment is calibrated against)

| Measure | Value | Source |
|---|---|---|
| State legislative incumbents in a contested primary | 21.4% (1,039 of 4,853) in 2024; 27% in 2022; 26% in 2023; 20% in 2020 | Ballotpedia, [State legislative incumbents in contested primaries, 2024](https://ballotpedia.org/State_legislative_incumbents_in_contested_primaries,_2024), [Competitiveness Report vol. 14](https://ballotpedia.org/Annual_State_Legislative_Competitiveness_Report:_Vol._14,_2024) |
| Incumbents defeated in primaries | 169 in 2024 (3.5% of all incumbents who ran; 5.1% of Republicans, 1.5% of Democrats); 213 in 2022 (as later reported; 229 in the original count, 4.7%); 157 in 2020 | Ballotpedia, [303 state legislative incumbents lost re-election campaigns in 2024](https://news.ballotpedia.org/2025/01/23/303-state-legislative-incumbents-lost-re-election-campaigns-in-2024/) |
| Incumbents who lost the general election | about 3-4% (3.9% in 2022) | #254 review, from Ballotpedia 2022 pages |
| Turnover causes | retirement about 70% of turnover, primary defeat about 10% | Ballotpedia news summary, search result of 2026-12-14 |
| What predicts challenges in states | institutional and district factors strongly affect whether a challenge appears and how strong it is; incumbents' policy responsiveness has a small effect, mostly on the vote | Louisiana State University repository, [Challenger emergence, incumbent success, and electoral accountability in state legislative elections](https://repository.lsu.edu/polisci_pubs/192) (abstract only) |

Figures come from search summaries of the pages, not from reading each in full: **to verify** before quoting in player text. I found no study that tests scandal or party-line voting directly as a predictor of state primary challenges; those terms are design choices (scandal is already in the shipped rule), not calibrated claims. The LSU finding is a **limit on realism**: real challenges depend more on district and institutional conditions than on a legislator's record. PCX keeps a flat base rate for that reason and caps every record term; it is a game-design experiment that makes decisions matter, not an estimate of real causal effects.

Targets used (frozen before the holdout): contested nomination in 15-30% of incumbent cycles over a mixed population of careers; incumbent primary loss 1-5% of cycles (real 3.5%); safe-seat general-election win rate stays above 95%; the player's choices move the chance in the stated direction.

## Design

All code is in `src/contest.js` behind `PCX` (a global read with `typeof`, like `ELX`; not saved; undefined or 0 = shipped behaviour, byte-identical, no extra `rnd()`).

* Scope: the **player as incumbent** in State House and State Senate contests (`k` seat or ss). NPC incumbents, federal and statewide contests keep the shipped rule.
* `pcxTerms(C, hd, yr)` is pure (no `rnd()`, no writes to `G`): a chance `p` bounded to 3-55% built from named terms, each with a label and a number so the candidacy screen could list them: base rate .15; public approval; bills passed or failed (`G.trk`); laws enacted in the decayed record (`recordPts`); laws that backfired or worked (policy snapshots, `lgStory`); promises kept or broken in the last 24 quarters (`credOf`); votes against the party (`me.vu`); standing with co-partisans in the chamber (share hostile minus share friendly); distance from the district's lean; interest-group standing; an ethics scandal; long tenure. Every term has a bound, so no single decision decides the outcome.
* The draw `u = hn(pcxKey()+7, yr*7+3)` depends on the game and the year but **not on the record**. A better record can only remove a challenge that a worse record would have drawn (test), so the same career is never rewarded or punished arbitrarily. `pcxKey()` hashes the player's district (name, lean, number, income), name and state, so careers differ; it needs no new saved field.
* A strategic challenger (Jacobson and Kernell, *Strategy and Choice in Congressional Elections*; to verify for state level): when the chance is high the person who files is better, set from the same `p` (years of experience, prior office, money, ambition). Quality is a challenger attribute; **the primary itself is still decided by the unchanged `pScore`/`incHold`/`primShares`**, so the incumbent keeps name recognition, money and the party's incumbency advantage.
* The result is stored on the contest as `C.pcx` (`p`, `u`, `hit`, `terms`, `ql`): JSON-safe, optional, written only when the switch is on.

## Method

`tools/qa/career/pcx-study.js` plays bot careers (`legislator`, `cautious`, `strategist` from `tools/qa/play`) for 64 quarters (2028-2044) in OH, TX, PA, GA, NC, WI with a safe or a competitive start, with `PCX` 0 or 1, and records every contest in which the player is the incumbent. `pcx-summarize.js` produces the tables. Bounded: one career about 4-6 s of CPU.

* **Calibration** (parameters tuned here): seeds 9900-9917, `legislator`, 72 careers over two rounds (v1 base .13 and a weak challenger, v2 base .15 and a stronger one). Not used for the claims below.
* **Holdout** (parameters frozen, never run before): seeds 12000-12011, three strategies, safe and competitive, both arms: 144 careers, 1,058 incumbent cycles. The arms are not paired: the first drawn challenger consumes `rnd()` and the careers diverge afterwards, so compare rates, not individual careers.
* Wilson 95% intervals are shown for the main rates.

## Results (holdout)

Full tables: `qa/primary-challenge-1214/holdout-summary.md`; raw per-career data `qa/primary-challenge-1214/holdout-*.json.gz`.

| | Shipped rule (PCX 0) | Experiment (PCX 1) | Real |
|---|---|---|---|
| Years in which any challenge occurred | **2044 only** (60 of 60) | 2028 to 2044, 7-15 per year | any |
| Incumbent cycles with a contested nomination, all careers | 10.8% (554 cycles) | **17.9%** (504 cycles) | 20-27% |
| Incumbent primary loss, share of all cycles | 0.0% | **4.6%** | 3.5% (2024), 4.7% (2022) |
| Safe-seat general-election loss, nominated incumbents | 0 of all strategies | 0 of all strategies (0.0%, upper bound 3.4-5.7%) | about 3-4% overall |
| Errors or exceptions in 144 careers | 0 | 0 | |

By strategy, safe and competitive starts, PCX 1: `legislator` (many bills, many broken promises, as in calibration) was contested in **24.5% / 27.1%** of cycles and lost the primary in 4.9% / 4.2%; `cautious` (declines asks, passes little) 17.4% / 29.0% and lost 8.7% / 6.5%; `strategist` (reads the chamber, files what can move, keeps deals) only **10.7% / 6.8%** and lost 3.9% / 1.9%. The shipped rule gives all three the same 11-12% in the same year and no loss at all.

**Do decisions matter?** Yes, in the intended direction. Within PCX 1, sorted into thirds by the chance shown to the player: lowest third p 4.8%, contested 3.6%, primary lost 0.0%; middle third p 13.0%, contested 11.9%, lost 5.4%; highest third p 28.4%, contested 38.1%, lost 8.3% (n=168 each; mean approval 62, 53 and 38; mean promises broken 1.4, 2.9 and 11.7). The strategist-versus-legislator difference (about 17 points of challenge rate between two careers that differ in how bills are worked and promises are kept) is larger than the difference between seat types. Unit tests pin each direction (approval, broken and kept promises, bills passed or failed, laws, scandal) and the coupling rule.

**Preserved advantages.** Nominated safe-seat incumbents lost no general election in any arm. Of the primaries that were contested, the incumbent lost 20.0% (safe) and 15.4% (competitive) for `legislator`, 36.4% and 28.6% for `strategist` (4 of 11 and 2 of 7; the careful careers that were challenged drew the stronger challengers), and 50.0% and 22.2% for `cautious` (6 of 12 and 2 of 9). Real incumbents lose about 16% of contested primaries (169 of 1,039 in 2024). The unchanged `pScore` gives the incumbent name recognition, money and party hold throughout; these are small samples.

## Findings and limits (honest reading)

1. The experiment fixes the structural defect (identical years, no record) and lands close to the real rates: 17.9% contested over a mixed population (below the real 20-27%; the strategist's 7-11% pulls it down), primary loss 4.6% (real 3.5-4.7%).
2. A successful, careful career is challenged **less** than real incumbents are (7-11% against 20%+), because the model has no district or institutional cause for a challenge independent of the record; the LSU abstract says those dominate in real life. Raising the floor would restore realism but weaken the reward for good play; this is a decision for the owner, not a tuning knob I turned.
3. The loss rate of `cautious` (6.5-8.7%) is at the upper edge: a passive career with no laws and low approval is punished twice (a challenger and a weak record). It is explainable but could be read as harsh.
4. In competitive seats the general election, not the primary, still removes most incumbents (4-8% of nominated seats; 41% for `cautious` in a small sample of 31 cycles). PCX does not change that.
5. Sample sizes are small for subgroup claims (the intervals are wide); the claims that matter (years vary, rates near target, direction of effects, no safe-seat general losses) hold in every arm.
6. Not modelled: redistricting, retirement as the main route out (70% of turnover), open-seat primaries, NPC incumbents, federal and statewide incumbents, term limits as a cause of vacancies, and the effect of a challenge on the player's own campaign money and time. PCX does not add any of these.
7. The calibration moved two things (base .13 to .15; stronger challengers). The holdout was then run once; no parameter was changed afterwards.

## Verification

* `tests/primary-challenge-pilot.test.js` (9 tests): default build unchanged (years equal the shipped predicate, no `pcx` field, no extra `rnd()`); scope; named bounded terms that sum to the chance; every decision moves it the right way; fixed draw coupling; games differ and repeat; challenger quality follows weakness; `pcxTerms` is pure and the contest survives a save and load.
* Two identical 2-career runs with `PCX=1` produced byte-identical output; the full-suite result is in the PR.
* Save: no state shape change, `SAVE_VER` untouched. `C.pcx` is an optional contest field written only when the switch is on; a save with it loads with the switch off (ignored).

## To activate (owner decision, not done)

Set `PCX=1` (a one-line default near the other experiment switches), re-baseline the seed-pinned tests that depend on the player's first-contest random stream, and review the candidacy screen to show `C.pcx.terms` ("A challenger is likely because..."). Before that, decide finding 2 (floor for careful careers) and finding 3 (severity for passive careers), and re-run the macro balance gate and `tests/career-coverage.test.js` because who wins office changes which laws reach the economy (the lesson recorded at `pollEx` for ELX).
