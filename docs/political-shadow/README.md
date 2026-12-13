# Political acceptance investigation · 13 December 2026

**Hold #206. Keep the existing release gate.** The fixed Ohio loss is consistent with the recorded veto rules. The paired sample also lost one Ohio House passage. Neither observation resolves whether the political balance is desirable. No new acceptance threshold is proposed.

[Tooling delta](https://github.com/QuanKing20/Republic/compare/8374b033f94a0f30090fe6ebba296facc02d3238...53d2620b74f30faf434df04aa1d1fa345883a5f9) · [Run instructions](https://github.com/QuanKing20/Republic/blob/53d2620b74f30faf434df04aa1d1fa345883a5f9/tools/qa/political/README.md) · [Scored results](report.json) · [Raw browser observations](raw.json) · [58 passing tests](tests.txt)

## Original gate investigation

Every hosted real-interface job below recorded all three California seed 12 successes. Ohio seed 8 accounts for the separation. These are ten different revisions, not independent samples of political difficulty.

| PR | Head prefix | Hosted job | Ohio seed 8 |
|---|---|---|---|
| [#204](https://github.com/QuanKing20/Republic/pull/204) | 7bcdea6c06 | [success](https://github.com/QuanKing20/Republic/actions/runs/49021583683/job/150784247263) | 3 signed |
| [#206](https://github.com/QuanKing20/Republic/pull/206) | 8374b033f9 | [failure](https://github.com/QuanKing20/Republic/actions/runs/49081194040/job/150976387604) | 3 defeats |
| [#208](https://github.com/QuanKing20/Republic/pull/208) | 83dbc2a376 | [failure](https://github.com/QuanKing20/Republic/actions/runs/49073946638/job/150953585788) | 3 defeats |
| [#209](https://github.com/QuanKing20/Republic/pull/209) | 4326c24736 | [failure](https://github.com/QuanKing20/Republic/actions/runs/49073948697/job/150953591800) | 3 defeats |
| [#210](https://github.com/QuanKing20/Republic/pull/210) | d40057d21a | [failure](https://github.com/QuanKing20/Republic/actions/runs/49073951825/job/150953600949) | 3 defeats |
| [#211](https://github.com/QuanKing20/Republic/pull/211) | 06d4aebe42 | [success](https://github.com/QuanKing20/Republic/actions/runs/49074394847/job/150954970447) | 3 signed |
| [#212](https://github.com/QuanKing20/Republic/pull/212) | 98fbb60f07 | [failure](https://github.com/QuanKing20/Republic/actions/runs/49074399215/job/150954982732) | 3 defeats |
| [#213](https://github.com/QuanKing20/Republic/pull/213) | 28bba56f8a | [failure](https://github.com/QuanKing20/Republic/actions/runs/49075245933/job/150957654430) | 3 defeats |
| [#214](https://github.com/QuanKing20/Republic/pull/214) | ad4809af61 | [success](https://github.com/QuanKing20/Republic/actions/runs/49075248407/job/150957661974) | 3 signed |
| [#215](https://github.com/QuanKing20/Republic/pull/215) | c73cde1e2a | [success](https://github.com/QuanKing20/Republic/actions/runs/49081052929/job/150975933631) | 3 signed |

[Full heads, combined revisions and case timings](hosted.json) · [#206 event histories and roll calls](hosted-206.json) · [Hosted Ohio outcome capture](ohio-hosted.png). The capture and event projections came from fictional-career-interface-evidence in run 49081194040, archive SHA-256 27009d337e4b401ce6132d93fa139a6213c804c0ece0f321355af5378b8233cc.

Ohio elected the player at quarter 15. Bill 104 passed 56–42 in the House and 21–11 in the Senate. The conference report passed 55–41 and 20–11. The governor vetoed it. With three fifths of elected members required in each chamber, 22 of 33 met the Senate threshold but 51 of 99 fell nine short of the House threshold. All layouts agree. The simulation recorded defeat and the mandatory signature is absent.

Comparing source trees, #212 differs from #204 only in courts.js under src. Adding the retirement change to #211 yields the red #208 control. Adding selection without retirement to #211 yields red #213. #209 includes the #208 background. #210 includes it too, so its title alone is misleading. The only src difference for each of #208 → #210 and #211 → #214 is justice.js and neither pair changes its respective gate result. #214 and #215 share the same src tree. This supports sensitivity to upstream simulation changes. The experiment cannot isolate an exact random draw or prove the Courts implementation correct.

## Paired benchmark

- [Predeclared matrix](https://github.com/QuanKing20/Republic/blob/e54433cfceda101a2bdd9d5d21c6c01ef348c5de/tools/qa/political/plan.json) committed before sampling. Reference 7bcdea6c06f2eafc04cd1d395e71b2c377547e8b, candidate 8374b033f94a0f30090fe6ebba296facc02d3238.
- Browser driver dd72454d53c0fd4c2e4783b4f7f49e13ab7cea20, Chromium 149.0.7827.0, Node 24.24.0, Linux, 1440 × 900, four workers. Every scheduled observation is retained. Elapsed browser batch 414.863 seconds. The driver uses the same seed setup and UI actions as the existing gate. Shadow runs disable screenshots and tracing.
- Scorer and tests 53d2620b74f30faf434df04aa1d1fa345883a5f9, Git tree 6d26b1547062e9c3f710cdc6fdecf855b8154c9d. Driver, strategy, plan and game inputs unchanged from the browser batch. Replaying raw.json produced identical report.json and exit 1 for review. No hosted run of the new tool is claimed. The hosted jobs above are independent evidence for the original gate.
- Original six per world reproduced the hosted results. For the additional cohort, both builds used seeds 1–6 in each state. Modes cycle 0, 1, 2. The cohorts use a bounded adaptive strategy in both worlds. Direct comparison of adaptive and original strategies on these different seeds would be invalid.

| Additional six per state | #204 California | #206 California | #204 Ohio | #206 Ohio |
|---|---:|---:|---:|---:|
| Filed, seated, introduced | 6 | 6 | 6 | 6 |
| Chair meeting, new vote agreement, coalition and amendment | 6 | 6 | 6 | 6 |
| House passage | 6 | 6 | 2 | 1 |
| Senate passage | 6 | 6 | 0 | 0 |
| Governor signature | 6 | 6 | 0 | 0 |

The candidate used 16 reordered campaign plans after loss and 17 shortfall plans allowing a third contact. Reference counts were 24 and 12. These count plans, not successful deals. The original campaign budget and in-game constraints still apply.

| Ohio seed | Reference | Candidate |
|---|---|---|
| 1 | Senate committee rejection | Senate floor defeat |
| 2 | Sponsor lost office | Sponsor lost office |
| 3 | Chair declined hearing | Sponsor lost office |
| 4 | Sponsor lost office | Chair declined hearing |
| 5 | Senate markup refused | Sponsor lost office before House passage |
| 6 | Chair declined hearing | Chair declined hearing |

The classifier found internally consistent records for 36/36, with zero browser failures. This is not a release pass. Seat loss, repeated refusal and waived-hearing markup refusal checks were developed after those traces appeared. They remain explicitly flagged for independent review. The plan fixed the inputs, budgets and comparison policy before the run. The scoring code was developed during it. Neither the small sample nor repeated layouts justify a win-rate target. No observed cohort career failed to reach office, so election-loss classification still needs independent positive evidence.

## What the controls detect

Direct calls to the real chamber rules tested passage and override immediately below and at the statutory game thresholds for both states and chambers. Pressure expiry was tested independently. Copied observations revealed weaknesses in the existing evidence validator. A 40–39 California House tally with one nonvoter still counted as success in the old judge. The game itself correctly requires 41. Removing the held hearing while keeping the scheduling notice also preserved old success. The shadow checks rejected both. Removing passage or recording two successful overrides on a dead vetoed bill still produced the old defeat label. The shadow checks found contradictions. These are validator defects demonstrated with controlled evidence changes, not claims that gameplay emitted those bad records.

The original policy, six scenarios, tests and workflow files are unchanged. The reusable browser driver has optional instrumentation. No gameplay, save, asset or Courts source was edited. Independent reviewers should reproduce from the linked commits, inspect the Ohio drop and challenge the exploratory classifications on unseen, predeclared worlds before considering any policy change.
