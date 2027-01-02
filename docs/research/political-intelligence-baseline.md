# Political intelligence baseline (measurement only, no behaviour change yet)

Status: investigation, 2026-12-12. Branch `claude/political-intelligence`, base `chatgpt/integrated-alpha` (f933a28). Nothing here changes gameplay; it records what the bot careers in `tools/qa/play` show, so later changes can be judged against numbers.

## Method
24 careers per strategy (4 states OH, TX, CA, NY x 6 seeds, alternating party), 80 quarters each, `playthrough()` from `tools/qa/play/run.js`, seat elections only for the re-election rate. Strategies are the scripted bots in `strategies.js`; they are not human players.

| Strategy | Seat re-election | Bills filed / enacted | Careers reaching a federal seat |
|---|---|---|---|
| legislator (files varied bills, answers decisions) | 217/240 = 90% | 826 / 387 = 47% | 0 of 24 |
| strategist (reads chamber, chair, veto before filing) | 221/240 = 92% | 382 / 313 = 82% | 0 of 24 |
| cautious (declines asks and trades, one bill a year) | 149/240 = 62% | 287 / 76 = 26% | 0 of 24 |
| networker (climber that works relationships) | 102/110 = 93% | 411 / 112 = 27% | 21 of 24 |

Smaller sample (3 seeds, 60 quarters, OH): the "climber" bot that gives up its seat to run for the U.S. House at quarter 7 lost 2 of 3 races and fell to citizen status.

## Corrected findings (supersede the list that used to follow this table)
Method: `node tools/qa/political/benchmark.js --seeds=4` (192 careers: 4 bot strategies x safe/competitive/uphill seat x OH, TX, CA, NY x 4 seeds, 80 quarters). Strategy bots are not human players; they show how the rules treat a play style. Populations are compared by seat type and chamber role, because published rates describe all incumbents.

| group | races | re-elected % | bills resolved | enacted % | majority % | minority % |
|---|---|---|---|---|---|---|
| legislator / safe | 160 | 99.4 | 212 | 65.6 | 79.2 | 47.8 |
| legislator / competitive | 160 | 89.4 | 222 | 59.9 | 69.8 | 46.2 |
| legislator / uphill | 159 | 73.0 | 207 | 48.8 | 71.3 | 34.6 |
| strategist / safe | 160 | 100 | 103 | 98.1 | 100 | 95.7 |
| strategist / competitive | 160 | 93.1 | 116 | 96.6 | 96.8 | 96.3 |
| strategist / uphill | 159 | 74.2 | 92 | 87.0 | 92.3 | 80.0 |
| cautious / safe | 160 | 100 | 115 | 67.0 | 93.3 | 50 |
| cautious / competitive | 160 | 56.3 | 79 | 41.8 | 57.4 | 8 |
| cautious / uphill | 160 | 35.6 | 60 | 10.0 | 13.2 | 4.5 |
| networker / (all seats) | 244 | 73-99 | 182 | 2-10 | 5-11 | 0-10 |

1. The earlier claim that "passivity is punished far more than reality suggests" compared different populations (competitive and uphill seats against all incumbents). Safe seats re-elect 99-100% (Ballotpedia: state legislative incumbents lost 3.9% of general elections in 2022 and 2.9% in 2024). Competitive and uphill seats lose more, as they should. No change indicated.
2. The cautious bot's losses in competitive seats trace to named, earned terms: lower Name recognition, Advertising and Interest groups than the legislator bot. No flat bonus is involved.
3. Committee load is not a binding constraint in the current model: pending bills per committee average 1.2-1.8 per quarter and peak at 3-6 (OH and TX, 60 quarters). A per-quarter hearing cap would therefore be cosmetic at today's volume and was NOT added. Gatekeeping already acts through `chairOK` (chair's own Yea plus a party term), the two-refusal bypass, the discharge petition, and the age-8 stall.
4. Open gap: a bot that reads chamber, chair and veto before filing (strategist) enacts 87-98% of what it files, including 80-96% as a minority sponsor. Real introduced-bill rates are 1-3% in Congress and about 21-26% in state legislatures (vendor figures, for comparison only), but those rates include bills never intended to pass. A fair target is the enactment rate of bills a member actually pursues, which is not published in comparable form. Any friction added here must come from named mechanisms (minority-sponsor bills needing a majority-party co-sponsor or amendment attrition), and was held back until a comparable data source or human-play evidence is available.
5. NPC world: state bills about 27% majority-sponsored and 8% minority-sponsored enactment over 120 quarters, inside the vendor range.

Sources: Ballotpedia "Impact of incumbency in state legislative elections" (2022, 2024); GovTrack and BillTrack50 118th Congress totals; FiscalNote and Quorum state enactment summaries. All secondary, used for comparison only.

## Co-sponsorship obligations (branch claude/political-obligations, on the #223 tree)
Mechanism (src/world.js `obMake/obTick/obBreak/obKept`, optional saved field `G.ob`, no save-version change): co-sponsoring a colleague's bill is a trade. A creditor collects a vote on a bill they sponsor or strongly support after at least two quarters; NPC debtors honor by integrity and bill fit, a refusal breaks their word (relationship damage, `wb`, `int`) and the creditor withdraws from the debtor's live bills; NPC minority sponsors recruit majority co-sponsors with the same mechanic; the player's debts arrive as an inbox request (promise = binding roll-call deal, refusal breaks it, silence lapses with the existing slight).
Verification on the #223 tree: the six mandatory careers are accepted (CA 12 x 3 and OH 8 x 3 reach the legislative slice); `tests/political-intelligence.test.js`, `tests/e2e-legislation-slice.test.js` and `tests/productivity-ceiling.test.js` pass with their assertions and fixtures unchanged.

## What was tried and not shipped (branch claude/political-successor, 7bd5368d)
- Minority-party friction in committee gatekeeping (`creditCost` priced by issue ownership, Petrocik 1996 and Egan 2013; earlier a popularity-scaled cost and a per-quarter agenda bar). Measured effect: strategist minority enactment in competitive seats 93.5% to 60.9% on predeclared seeds 400-402, NPC federal majority enactment 28% to 15-20%.
- The popularity cost and the agenda bar were removed: the popularity cost taxed consensus bills (the opposite of the issue-ownership evidence) and the agenda bar had no source for its federal/state difference. The module cache keyed by bill id was removed with them (hypothetical bills share id -1).
- Why it is not shipped: with the friction on NPC bills the world before the player's first bill changes, and the OH seed 8 career then meets a different committee chair (98 instead of 52) whose view of the bill is -0.32 instead of +0.19. On the unchanged #223 tree only OH seeds 8 and 11 of 8-23 reach the slice (2 of 16); with the friction 0 of 16 do. The mandatory OH 8 contract is therefore coupled to history that any change to NPC legislation perturbs. Resolving that needs an owner decision on the acceptance architecture, not a seed or fixture change.
