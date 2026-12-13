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
4. Open gap: a bot that reads chamber, chair and veto before filing (strategist) enacts 87-98% of what it files, including 80-96% as a minority sponsor. Real introduced-bill rates are 1-3% in Congress and about 21-26% in state legislatures (vendor figures, to verify), but those rates include bills never intended to pass. A fair target is the enactment rate of bills a member actually pursues, which is not published in comparable form. Any friction added here must come from named mechanisms (minority-sponsor bills needing a majority-party co-sponsor or amendment attrition), and was held back until a comparable data source or human-play evidence is available.
5. NPC world: state bills about 27% majority-sponsored and 8% minority-sponsored enactment over 120 quarters, inside the vendor range.

Sources: Ballotpedia "Impact of incumbency in state legislative elections" (2022, 2024); GovTrack and BillTrack50 118th Congress totals; FiscalNote and Quorum state enactment summaries. All secondary, to verify against primaries.

## Implementation candidate: minority-party constraints (branch claude/legislative-intelligence)
Why minority strategists enacted 80-100%: the strategist bot files only bills whose chair, committee and floor counts already say yes (it is an information-complete player), and the old model priced the sponsor's party with one flat -.15 on the chair's vote. Two named mechanisms replace that blind spot (src/congress.js):
- `creditCost(chair,bill,ch)`: a majority chair prices the credit an opposition sponsor would earn. It scales with the chair's own salience for the bill's strongest policy area (beliefs.js), with how much of the chamber would vote for the bill (popular bills earn more credit), and with how thin the majority is. It falls by a third per co-sponsor from the chair's party (maximum three) and is zero when the chair co-sponsors. Shown in the chair's refusal text.
- `agendaBar(chair,bill,ch)`: the competing bills the simulation does not model one by one. A bill must clear a bar before a hearing slot is spent on it: higher in Congress than a state house, much lower for the majority's own bills, lower with attention the bill has won and co-sponsors. Does not apply to a Governor/President's own requests or fast-tracked bills.

Measured (same benchmark, same seeds, before to after):

| scenario | before | after |
|---|---|---|
| NPC federal majority bills enacted (12 states, 100 quarters) | 28.1% | 14.9% |
| NPC federal minority | 16.1% | 10.7% |
| NPC state majority (real vendor band 21-26%) | 23.5% | 24.6% |
| NPC state minority | 16.3% | 10.4% |
| Holdout seeds 300-302, legislator bot, competitive seat, minority sponsor | 51.9% | 15.6% |
| Holdout, legislator, uphill, minority | 9.8% | 0% |
| Holdout, strategist, competitive, minority | 100% | 95.2% |
| Holdout, strategist, uphill, minority | 41.4% | 90.9% (different careers; sample 12 careers, noisy) |

Residual: the strategist still enacts about 95% as a minority sponsor because it recruits majority co-sponsors, which is the intended route (shared credit). The price of that route is a schedule slot and a relationship; a stronger negotiation cost (what the co-sponsor asks in return) is the next mechanism and is not yet built. Re-election of the legislator bot in the holdout dropped (94.2 to 84.2% competitive) and in the original seeds changed 89.4 to 87.5%; with 12 to 16 careers per cell this is within noise but is flagged for re-measurement.
Two fixtures in tests/political-intelligence.test.js changed party (OH D to R) because they asserted that a minority-party player's consensus bill is heard on first filing; assertions are unchanged.

## Negotiation and coalitions (branch claude/negotiation-coalitions, on top of #221)
Mechanism (src/world.js `obMake/obTick/obBreak/obKept`, optional saved field `G.ob`, no save-version change):
- A co-sponsorship is a trade. A member who signs a bill, especially a majority member joining a minority sponsor so the majority shares the credit (`creditCost`), becomes a creditor. After two or more quarters the creditor collects: a vote on a bill they sponsor or strongly support, in the debtor's chamber.
- NPC sponsors use it too: in each quarter, minority NPC sponsors without a majority co-sponsor recruit one (deterministic `hn` gate, willing members only), creating the same obligation. NPC debtors honor it with a probability that rises with their integrity (`int`) and with how close the bill is to their views, committing a vote and signing on when they like it. A refusal is a broken promise: relationship damage (`mdMark`), `wb` and `int` fall, and the creditor withdraws from the debtor's live bills (coalition fragmentation, which can reopen the credit problem).
- The player's debts arrive as an inbox request (`ask`/`trade`). A promise becomes a binding roll-call deal; an explicit refusal breaks the obligation; an unanswered request lapses with the existing slight.
Measured (same benchmark; seeds 400-402 predeclared before running; competitive and uphill seats):

| scenario | #221 | this branch |
|---|---|---|
| strategist, competitive seat, minority enactment | 93.5% | 60.9% |
| strategist, uphill seat, minority (small n, 4-6 bills) | 25% | 77.8% |
| strategist, all bills enacted | 96.8% / 81.3% | 83.6% / 87.7% |
| legislator re-election, competitive | 80.7% | 84.0% |
| legislator re-election, uphill | 60.0% | 59.3% |
| NPC federal majority bills (12 states x 100 q) | 14.9% | 19.9% |
| NPC federal minority | 10.7% | 7.6% |
| NPC state majority (vendor band 21-26%) | 24.6% | 19.2% |
| NPC state minority | 10.4% | 7.4% |
Federal majority enactment is not excessively restrictive: 19.9% of resolved NPC federal majority bills becomes law, above the real 1-3% of all introduced bills (that population includes bills never meant to move), and 2.6 times the minority rate. State majority at 19.2% is slightly under the 21-26% vendor range (sample 130 bills; one standard error is about 3.5 points) and is flagged for re-measurement.
The uphill-seat strategist cell is not evidence of a change: it holds 4-6 resolved bills.
