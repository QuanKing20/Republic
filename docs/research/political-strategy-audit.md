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

## Independent acceptance on the desktop candidate (Freebuff, 2026-12-13)

Revisions: base `a8b20bd8` (#233), cherry-picks `3dc4c667`, `197b67b6`, `79f09b53`.

- Credibility guard rail (`credOf`, `cosWill`, conversation `ask`): passes every gate; no random numbers, no saved field.
- Legislative-record election term: **not adopted in the default build.** With the term always on, the mandatory macro balance test failed at 19.2% of quarters with falling real output (160 of 832; limit 19%, historical norm about 13%) while the six-career interface gate still returned `accepted:true`. The term changes who wins office, and therefore which laws reach the economy.
- Decision: `ELX 0` is the default and reproduces the shipped rules; the record term and the approval-vs-peers term are available under `ELX 1` (moderate) and `ELX 2` (strong) for owner review. `tests/record-term.test.js` now asserts both the default absence and the switched-on presence.
- Evidence: `docs/desktop-experience-233/README.md`.
