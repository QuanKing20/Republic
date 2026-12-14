# Political strategy audit (branch claude/political-strategy, on #229 e6448746)

Tool: `node tools/qa/political/strategies.js` (uncontrolled bots from `tools/qa/play/strategies.js`; per strategy: highest office, re-election, laws, promises kept and broken, cash, approval). Seeds 500-502 (first pass, 72 careers), 600-604 (second pass, 60 careers) and 700-702 (before/after, 36 careers each), 80 quarters, OH/TX/CA. Bots are not human players: they show how the rules treat a play style.

## Findings (first and second pass)
| strategy | reaches Congress | re-election | laws | approval |
|---|---|---|---|---|
| legislator | 0% | 93% | 14-19 | 41-45 |
| strategist | 0% | 86-94% | 11-13 | 60-62 |
| statesman | 78-89% | 76-85% | 2 | 13-15 |
| networker | 89-93% | 70-76% | 3-5 | 20 |
| climber | 89% | 48% | 0.3 | 26 |
| cautious / idle | 0% | 47-52% | 0-2 | 46-51 |
1. **Climbing has little cost.** Climbers, networkers and statesmen reach a federal seat in 78-93% of careers while passing 0-5 laws and holding 13-26% approval. A failed run costs the seat but a special election (`STY.spe`) returns them to office within about three quarters. Real ambition theory (Schlesinger; Black 1972) prices a failed bid at the seat; here the price is mostly time. Not changed: any change that blocks progression is excluded by the brief, and the data above do not show how a human climbs. Open item for a human-play comparison.
2. **Legislating and climbing are separate paths, not trade-offs.** The two groups differ by 15 laws, yet laws do not feed the climb (statesman: 2 laws, 87% federal). Candidacy already lists achievements as viability; the weight is small next to name recognition and party standing.
3. **Promise-keeping barely moves outcomes.** The legislator bot breaks 27-28 of about 61 promises it makes (44%), and its re-election stays 93-97%. Across 60 careers broken promises correlate -0.11 with re-election and -0.47 with laws (confounded by strategy). Colleagues remembered individual betrayals (`remember`, `promiseAudience`) but did not weigh the player's overall record when asked for a firm commitment or a co-sponsor.
4. **Cash is not a constraint for climbers.** Statesmen and networkers end with $34k-$132k unspent.

## Change shipped: credibility (src/office.js `credOf`, src/alliance.js `cosWill`)
Share of the promises you made in the last 24 quarters that you kept, Laplace-smoothed (neutral at 0.5 for a new member, one lapse does not end a career, a bad record is repaired by keeping your word). With two or more broken promises and credibility under 0.4 a colleague who is not strongly for the bill declines to give a firm commitment ("I have heard that you do not always follow through"); a co-sponsor ask needs a higher level of support from a member who has heard the same. Basis: Harbridge-Yong, Volden and Wiseman, "The Bipartisan Path to Effective Lawmaking" (J. Politics): reciprocity in cosponsorship; Thomson et al. 2017 (AJPS 61:527-542): governing parties fulfil most pledges, so a record of not delivering is the exception that colleagues notice. No new saved field (reads existing `G.dl`), no random numbers.
Measured on predeclared seeds 700-702 (before to after): laws, re-election and climbing are unchanged for all four strategies (e.g. networker kept promises 31.7 to 31.1, laws 4.67 to 4.67, re-election 73 to 72). The bots keep a neutral record, so the rule does not touch them; it is a guard rail for a player who breaks promises habitually, not a balance change. This is an honest null result for the bots.

## Not done (needs data or an owner decision)
- Cost of a failed ambitious run, and weight of the legislative record in higher-office viability: need a human-play comparison.
- Credit denial: not reintroduced (see political-intelligence-baseline.md, rejected in #221).
- Campaign spending asymmetry (challengers gain more per dollar; Jacobson 1978; Green and Krasno 1988 dispute) is already approximated by the log curve plus separate name-recognition terms.

## Election realism: why record barely moves higher-office races (PR #231 follow-up)

**Cause.** Player races carry "Public record" = (approval − 50) / 9, at most about ±5 points, the same at every office. Approval itself varies little between players (SD 10–19 points; means: House 38, Senate 26, governor 25, president 23, so most players sit near each other), and NPC rivals carry no record term at all. Partisan lean (up to ±20 in a state), national tide and incumbency are far larger. Result: approval and laws explain little of who wins a higher seat.

**Literature.** Presidential and gubernatorial approval is a leading predictor of the incumbent party's vote (Abramowitz, "Forecasting the 2008 presidential election"; Brown, "Political approval and gubernatorial elections"); House incumbents' personal record matters less (Jacobson, *The Politics of Congressional Elections*). Weight should therefore rise with office. Verify exact slopes before adoption ("to verify").

**Experiment (isolated; default build unchanged).** Global `ELX` (not saved): 0 = current, 1 = moderate, 2 = strong. The extra weight is (slope − 1/9) × (approval − office norm), bounded at ±30 approval points, so a player with the typical approval for the office is unchanged (mean-neutral). Slopes per approval point: seat .13/.20, state senate .14/.22, US House .16/.25, governor and Senate .20/.33, president .25/.40 (moderate/strong). The legislative-record term is scaled ×1.5 / ×2.5. Office norms (`APM`) come from the development seeds 900–903.

**Evidence** (predeclared holdout seeds 1100–1103, OH/TX/CA, five strategies, 80 quarters; live runs are unpaired because the world diverges):

| | baseline | moderate | strong |
|---|---|---|---|
| corr(share, approval) | 0.25 | 0.31 | 0.41 |
| corr(share, laws) | 0.36 | 0.41 | 0.48 |
| corr(share, broken promises) | −0.05 | −0.08 | −0.15 |
| US House win % | 61 | 60 | 59 |
| presidency win % | 42 | 19 | 25 (n=16–19, noisy) |
| statesman race win % (approval ≈10, ≈33 broken promises) | 84 | 76 | 73 |
| legislator / strategist win % | 93 / 97 | 91 / 98 | 88 / 98 |
| climber top office reached (strategy audit, 9 careers) | 3.44 | 3.44 | 3.44 |
| networker top office | 4.33 | 4.22 | 4.33 |
| climber federal seat % | 78 | 78 | 78 |

Paired counterfactual on the 523 baseline races: moderate flips 14 (3 of 17 presidential, 3 of 50 House); strong flips 27 (4 of 17 presidential, 5 of 50 House, 14 of 385 seat races).

**Reading.** Career reach is unchanged: nobody is barred, and a defeat is still recovered by a special election. The change bites where it should: low-approval, promise-breaking careers lose more often and strong records gain. Even strong leaves some presidential wins at the approval floor (fundamentals and a hostile tide still dominate, as intended). Not done: a record term for NPC rivals (changes every world), and per-state favorability for presidential runs.

**Recommendation.** Moderate (`ELX=1`) is the best-supported first adoption; strong is kept for owner review. Neither is enabled in the default build pending independent acceptance. Tools: `tools/qa/political/races.js --elx=N`, `strategies.js --elx=N`; `ELX=N node tools/qa/gui/career-interface.js` (six careers accepted with `ELX=1`).

## NPC candidate records (branch claude/npc-records, based on frozen #231 d58e928b)

**Question.** NPC candidates carry no record term (only the player's "Public record", "Legislative record" and "Interest groups"); incumbents have `mdVuln` (≤ ±1.5 pts).

**What the world already records for NPCs.** Laws carried (`G.al.ev`, kind "law", sponsor ids; about 36 laws in 80 quarters across all chambers), a scandal flag `sc` (cleared at the next election), promises kept or broken to colleagues (`kept`, `wb`), and voting tallies (`vs`; not-voting rate: median 0, 90th percentile 5.6%). Only some NPC races use the contest engine at all (home state, federal and governor); other chambers use a lighter model.

**Experiment.** `NPR` switch (not saved): 1 adds a "Candidates’ records" term (laws carried, faded; promises; scandal unless already counted for an incumbent; weighted by office as TWS); 2 flips the sign of each person's record by hash (negative control). `node tools/qa/political/npc-records.js --npr=N`.

**Result (development seeds 900–903, holdout 1200–1203, OH/TX/CA, idle/climber/legislator bots; 214 and 211 NPC races).** Mean absolute record gap between rivals 0.02–0.06 points; only 4 and 1 races had a gap of 0.5 or more. Outcomes were identical for NPR 0, 1 and 2 (same incumbent re-election 93% / 81%, same correlation of share with the gap, 0.09 / 0.07). The term is **inert**, not harmful, and so is **not recommended**: existing NPC data cannot carry a record.

**What would be needed.** A persisted per-official ledger (approval drawn from the real state or national model during tenure, scandals with dates and outcomes, laws carried and vetoes, attendance) so NPC records have variance. That changes saved state (optional field plus migration) and every world seed, so it needs the owner's go-ahead.

**Low-approval victories (pooled 1,021 recorded player races).** Wins at approval ≤ 10: 7 of 11. Players at approval ≤ 15 won 75% of presidential and governor races versus 36% / 26% at 15–30 approval: the sample is small (n=4–8) and the approval reflects the lower office held, not the office sought; fundamentals (lean, tide, ideology fit, name recognition) outweigh it. The moderate `ELX` candidate in #231 is the measured remedy; no further change is recommended without per-official records.

## Macro balance gate and the record term (branch claude/npc-history, on #236)

**Question (#237).** With the legislative-record term always on, the eight-career gate (`tests/macro-shocks.test.js`, 8–19% of quarters with falling real output) read 19.2% on #233.

**Measurement.** `tools/qa/political/macro-share.js` runs the gate's idle careers with the term on or off (`RTM=0`). 96 careers (seeds 611–658 and 2000–2047, 112 quarters each): **term on 14.5%, off 14.6% of quarters with falling output; paired difference −0.16 ± 0.42 points.** A single career has a standard deviation of 5.9 points, so the mean of eight careers has a standard error of 2.1; the 19% limit is about 2σ above the true mean (14.5%). None of 12 disjoint eight-career blocks exceeded 19% with the term on or off. The term changes which seat holders the world draws, which reshuffles which seeds land in the tail; it does not move the economy. The 19.2% reading is a draw from that spread, not an economic effect. The gate stays as is; what could be added without loosening it is a larger confirmation sample (for example 24 careers) for any change that alters who wins elections. That is the owner's call.

## Per-official history (experiment `HXS`, src/world.js)

**Design.** Optional field `hx` on non-player officials in the four chambers, created lazily when `HXS=1` (nothing is stored otherwise; loading never creates it; no random numbers): tenure approval `ap` (economy under the official's party, district fit, laws, probe, attendance, promises), conduct `pf` (laws, probe, attendance, promises, breaking with the party where the district leans the other way, in points; economy, tide and ideology fit are excluded because the election model already prices them), decayed counts of votes, missed votes and party breaks (half-life about 23 quarters), and at most three probe dates. About 60 bytes per official (27 KB for 435 officials after 40 quarters); bounded by decay and the three-entry cap. Readers: `hxRec` (electoral points, ±2, through the "Candidates’ records" term), `hxFav` (starting favorability), `hxLine` (profile text: "Tenure approval about 45%; missed 4% of recent votes, broke with the party on 9%…"). A first version fed `ap` into races and went negative on the holdout (correlation −0.10) because the economy under a party was counted twice, against the economic-mood and tide terms; `pf` fixes the double count.

**Result (development 900–903, holdout 1200–1203; NPC races 214/214; player races 507, five strategies).** Conduct has almost no spread: 10th to 90th percentile −0.2 to 0 points. Races with a record gap of 0.5 or more: 2 and 0. Player win rates by strategy are unchanged (climber 42, networker 71→71, statesman 74→73, legislator 87, strategist 92). **The ledger works and is readable, but it does not change outcomes or strategic diversity**, because existing NPCs do not behave differently from one another (they miss few votes, rarely break promises, one scandal draw in 100). Making histories matter needs NPC behaviour that varies by person (trait-driven attendance, independence, scandal exposure, tenure-linked approval drift), which changes every world seed and the saved officials; it needs independent acceptance and the owner's approval.

## Distinct personal behaviour (experiment `PRS`, branch claude/npc-personality on #238)

**Finding.** Officials already carry ambition, loyalty, integrity, risk and ideology, and these already drive votes (`V()`), scandals (`(1.3 − integrity) × (0.5 + risk)`), co-sponsorship returns and career choices. Conduct that the record keeps was flat: attendance was one rate for everyone (3%, 0.8% on a close vote), Nay-to-Present one rate (1.2%), endorsements zero for NPCs. Only 77 relationship marks exist among 666 officials, so relationships cannot carry endorsements.

**Experiment (`PRS=1`, not saved, no random numbers, mean-preserving).** `prsAbs`: personal habit `hn(id,555)` × ambition, so absence rates spread from about 0 to 7% (10th–90th percentile) with the mean unchanged. `prsPres`: moderates vote Present instead of Nay more often. `prsEnd`: endorsements as points from two sources, the party establishment (loyalty plus leadership or chair role) and independent validators (integrity plus a record of crossing the aisle), so loyal-and-corrupt and independent-and-honest officials can both be endorsed; no one trait decides. Break-with-party rates spread from 2.5% to 25% (10th–90th percentile).

**Evidence.** Larger macro confirmation (192 careers, seeds 3000–3095, 112 quarters): falling-output share 15.2% with the record term off, 15.5% with it on (default), 15.3% with `PRS=1 HXS=1`; every cell stays inside 8–19% and no requirement was changed. NPC races on holdout seeds 1300–1303 (201 and 195 races): incumbent re-election 89% and 89%; trait-gap correlations with winning −0.10 to −0.21 in both arms (no new stereotype: they match the baseline). Player win rates on the same holdout were lower under `PRS=1 HXS=1` for every strategy (climber 52→49, networker 76→70, statesman 83→79, legislator 94→92, strategist 95→91), but the runs are unpaired (the world diverges once any vote changes) and the terms themselves are small: the mean endorsement carried by the player's opponents is +0.11 points or less in seat, House, Senate and governor races (−0.54 for presidential nominees, which favours the player), and their conduct term averages 0. The drop is therefore not explained by a systematic advantage given to NPCs; it is within the divergence noise of a single holdout (standard error about 2 points on the pooled rate) and should be re-measured by an independent party before any conclusion.

**Status.** Diverse conduct now exists, is recorded in the ledger and appears in profile text. It still changes few results because lean, tide and incumbency dominate; it is not recommended for adoption on outcomes, and personalities are not stereotyped by the measured correlations.

**Resolution limit.** The ledger sees only about 17 recorded roll calls per official per 40 quarters, so a personal absence rate of a few percent produces about one absence per official: habit is real in the rule but hard to read from the record (quarter-to-quarter persistence rose only from 0.09 to 0.12). Personal attendance is applied after each roll call with the same hashes as the flat rate, so `congress.js` (pinned by committed evidence) is unchanged.

## Agency and relationships (branch claude/npc-agency on #239)

**The four-point decline did not replicate.** Three arms of 90 careers each (seeds 1400–1405, OH/TX/CA, five strategies, about 805 races per arm): baseline 78.3%, personal-conduct experiment (`PRS=1 HXS=1`) 79.5%, placebo (`PRS=2`: same distributions drawn with different hashes, so the world is perturbed equally with no intended effect) 78.4%. The earlier −4 points on seeds 1300–1303 was divergence noise; nothing in `PRS` lowers player win rates, and nothing in it raises them.

**What the world already produces (80 quarters, six seeds, no player action).** 17–21 distinct feuds, 3–4 caucuses, 53–60 open favors, 20–51 co-sponsorship obligations, 50–93 relationship marks per game. Autonomous rivalries, coalitions and debts exist. `m.al` (ally) is never set without the player looking, so persistent NPC alliances come only from mentorship and caucuses.

**Memory of the player is weak and identical for everyone.** On a player-sponsored bill the relationship term is a flat `0.005 × rel` for every member: a broken promise (−14) changes a vote by −0.07 and flips 3.3% of votes; a favor (+8) flips 1.6%; the spread between members is zero. (Corrected measurement: the first pass reused a stale `rel` after restoring memories.)

**Experiment `AGY`** (not saved; `agyK`, `agyWhy` in `office.js`; the same ledger, read by character): a principled member (high integrity) punishes broken faith harder and is hard to win with favors; a transactional one (low integrity) values what you did for them and shrugs off a broken promise sooner. The vote explanation now says which: "they do not forgive broken faith easily", "they remember what you owe them". Broken-promise flips 3.3% → 5.2% (`AGY=1`) → 10.9% (`AGY=2`); the member-to-member spread rises from 0 to 0.04 / 0.08 points. Player-visible at the conversation: who is worth courting and who must never be betrayed now differs by person.

**Strategic result (holdout seeds 1600–1602, nine careers per strategy).** Null: legislator laws 12.0 / 11.9 / 12.1 for `AGY` 0 / 1 / 2 with about 26 broken promises each; re-election 86% in every arm; strategist 97 / 97 / 90% (nine careers, single seeds); climbers and statesmen reach the same offices. Breaking promises stays nearly free for the bots because a broken promise is remembered by one partner (plus the audience rumour) among hundreds of voters, and a majority party carries the bill regardless. Making betrayal matter strategically would need reputation that travels (the audience of a deal already spreads rumour; its reach and decay are the lever to measure), not a larger per-person coefficient. **Not recommended for adoption.**

**Moderate electoral model on the #237 candidate (`0a272991`).** Falling-output share over 96 idle careers (seeds 3000–3095): `ELX=0` 15.2%, `ELX=1` 15.0%, both inside 8–19%; the requirement is unchanged. (Idle careers rarely exercise the player's election term, so this confirms the economy is untouched, not that the electoral effects are tested.)

## Reputation that travels (experiment `REPX`, branch claude/project-thread-36drf7 on #240)

**Question.** #240 found that a broken promise is remembered by one partner, so betrayal costs the bots almost nothing. Does reputation that spreads through political ties (committee, caucus, state delegation, party in the chamber) make trust and betrayal matter for strategy?

**Design (`rpHeard`, `rpTerm` in `office.js`; switch `REPX`, not saved, no random numbers, no new people, nothing stored).** Only first-hand memories travel (betrayal, kept word, help, switched vote, endorsement; the rumours `promiseAudience` already spreads are not re-counted). Bad news weighs 1.5, good news 0.6. A member hears the summed testimony of the other members of each group they belong to, divided by the square root of the group size, with tie weights committee .6, caucus .8, delegation .8, chamber party .5. Character decides the weight (principled members punish broken faith, transactional ones value favors). The vote explanation names the reason ("colleagues they trust say you do not keep your word"). `REPX` 1 = on, 2 = twice as strong, 3 = **placebo**: same total testimony with each chamber's signals shuffled among members, so the ties are meaningless. Cost: the map is rebuilt at most once per quarter and after a promise changes, about 2 ms for 534 members.

**Mechanism check** (`tests/reputation.test.js`, 5 tests). Betraying every fifth member puts the median colleague at -0.8 before character; one betrayal reaches only the victim's circle (3 to under half of the chamber) and never the victim; the placebo keeps the total and breaks the pattern.

**Natural bots** (unseen seeds 1700-1705, OH/TX/CA, five strategies, 80 quarters, 90 careers and about 805 races per arm; paired by career):

| arm | win % | laws | top office | federal % |
|---|---|---|---|---|
| off | 78.9 | 6.70 | 2.34 | 52 |
| `REPX=1` | 79.4 | 6.62 | 2.27 | 53 |
| `REPX=2` | 78.3 | 6.78 | 2.19 | 50 |
| placebo | 79.1 | 6.61 | 2.26 | 52 |

Paired change in laws: -0.08 ± 0.35 (1), +0.08 ± 0.38 (2), -0.09 ± 0.14 (placebo). **Null.** Reason (`tools/qa/political/reputation.js`): the bots break about 14-28 promises but also keep 14-34, so by the end of a career members have heard roughly nothing net (median heard 0.00 to -0.02, flips 0.2-0.4% of votes). The mechanism is not weak; the bots' records are balanced, which is the intended behaviour of a record-based reputation.

**Controlled habitual betrayer** (`strategies.js --betray=1`: every open commitment is broken at quarter end, about 70 broken and none kept; legislator, strategist, networker; 54 careers per arm). This is a deliberate stress scenario, not natural play.

| arm | win % | laws | legislator laws |
|---|---|---|---|
| off | 61.9 | 3.65 | 3.1 |
| `REPX=1` | 63.4 | 3.43 | 2.9 |
| `REPX=2` | 62.5 | 2.33 | 2.1 |
| placebo | 62.9 | 3.59 | 2.6 |

Existing rules already punish this player hard (legislator laws 13.1 for the natural bot against 3.1; re-election 91% against 52%), through direct memory and the global word term. `REPX=1` adds nothing measurable (laws -0.22 ± 0.33). `REPX=2` cuts laws by 1.31 ± 0.39 (about 3.4 standard errors; placebo -0.06 ± 0.34) with no change in re-election, so it makes a habitual betrayer's bills fail more often but cannot be seen in natural play.

**Decision.** Not adopted. `REPX=1` is rejected (no effect on any measured outcome); `REPX=2` is a candidate only for human-play evaluation, because its single measurable effect (fewer laws for someone who breaks nearly every promise) lies outside what the bots do. Strategic diversity is unchanged: strategy ranking by laws and top office is identical across arms.

## Consolidation of the experiments (#231, #236, #238, #239, #240, this branch)

| experiment | switch | what it measures | result | disposition |
|---|---|---|---|---|
| moderate electoral model (#231) | `ELX=1` | player record weighs more at higher office | corr(share, approval) .25 to .31; economy gate 15.0% vs 15.2%; career reach unchanged | **Only adoption candidate**; frozen for Freebuff 1 acceptance |
| NPC candidate records (#236) | `NPR` | laws, promises, scandal of rivals | inert: NPC records barely differ | **Reject** (superseded by `HXS` if ever needed) |
| per-official history (#238) | `HXS` | ledger of tenure, conduct, votes | works and is readable; changes no outcomes | Keep as data layer only if NPC behaviour is later made to vary; otherwise remove |
| distinct conduct (#239) | `PRS` | attendance, Present votes, endorsements by trait | negligible; the earlier -4 point win-rate drop was noise (placebo 78.4 vs 78.3 baseline) | **Reject** as an outcome change; the placebo method is the lasting contribution |
| character-weighted memory (#240) | `AGY` | member weighs the ledger by integrity | flips 3.3% to 5.2% / 10.9% of votes on a broken promise; no career effect | **Reject** for strategy; explanation text is useful if folded into the base rule later |
| travelling reputation (this) | `REPX` | testimony through ties | null in natural play; laws -1.3 only for a habitual betrayer at 2x | **Reject at 1**; 2 awaits human play |

Common cause of the nulls: lean, tide, incumbency and a sponsor's own party majority decide nearly every vote and race, and the bots' deal record is balanced. Further NPC-intelligence work should test with a human-like or adversarial player (close votes, thin majorities, a real betrayal) rather than add more terms. Removing `HXS`/`PRS`/`NPR` from the tree is proposed to the owner; this branch does not delete them because #231 pins evidence on the current files.
