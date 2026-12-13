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
