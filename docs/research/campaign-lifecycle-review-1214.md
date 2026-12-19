# Campaign lifecycle and primary-system review (2026-12-14)

Branch `claude/campaign-edge-review-1214`, from `6856d2a7` (#259 release). Scope: how a campaign ends when the player answers the post-defeat prompt "Supporters urge you to run again", and a read-only review of PCX's contested-primary loss rate. PCX stays off and absent (`src/contest.js` untouched); no production weight changed; no new simulation was run (the PCX numbers re-read the published #257 holdout data).

## 1. Lifecycle findings

`G.run` is the player's declaration ("seat" means running). `elect()` resets it to `"seat"` after every election for anyone but a pure citizen, so a defeated player has an automatic campaign until they say otherwise. The prompt is the way out (#251/#253). The review exercised both answers in each state a campaign can be in. Fixtures are controlled (`G.off=-1`, funds set); everything after goes through `setRun`, `tick` and `inboxAct`. Repros: `qa/campaign-edge-1214/repro-*.js`.

| State when answered | Decline | Accept |
|---|---|---|
| Holding the nomination (`ph=gen`, `inRace`) | Campaign kept (correct), but the record said "You stayed out of it." while the name stays on the ballot. **Fixed: text only.** | **Defect (high).** Handler set `G.run="seat"` directly. For a nominee for another office (repro: U.S. House) the next `tick` replaced the live general-election campaign with a new State House primary campaign, discarding the nomination, not stashed in `G.cst`. **Fixed.** |
| Live primary (`ph=prim`, player in `hop`) | Withdraws, stashes the campaign in `G.cst`, nothing reopens in later quarters. Correct and consistent with `setRun("none")`; the record now says "You withdrew from the race for ...". | Already running: no change (correct). |
| No campaign (`G.run="none"`) | No-op (correct). | **Defect (medium).** Bypassed `setRun`: after the filing deadline (election year, `q%4>=1`) it opened a campaign that the Elections tab refuses, and `campElection` then resolved a primary on election night the player never entered in time. Also skipped `legal()`/`avail()`. **Fixed.** |
| Officeholder (stale prompt) | `setRun("none")` would write `G.me.nr` and sit the player out of their own re-election. Hidden today by `staleInbox`/`screens.js`, but unguarded in `inboxAct`. **Fixed: guard.** | Same guard. |

Fix (`src/office.js`, `runAnswer`): both answers go through `setRun` and the same legality rules as the Elections tab, say what happened (nomination held, withdrew, refused with the reason, announced), and never promise a candidacy that does not exist. A prompt left open past the filing deadline expires with that reason (`staleInbox`). Rejected alternative: not posting the prompt while a campaign is live. After a defeat the automatic campaign is live and the player needs the prompt to leave it, which is exactly the #251 case.

Not changed, by design: after any election `G.run` returns to "seat", so a "no" lasts one cycle. The automatic campaign is also auto-filed at the deadline by `balDeadline` when ballot access can be met. Both are consistent with the declared-by-default model; the decline is the explicit opt-out.

Regression tests: `tests/campaign-lifecycle.test.js` (8 tests). Run against the base `office.js`, 7 of the 8 fail; the eighth (no-campaign decline) is the unchanged baseline. With the fix all 8 pass, plus 194 neighboring tests (career, election, primary, candidacy, calendar, inbox, audit4, alliance, m6, backlog).

## 2. PCX: the contested-primary loss rate

Source: `holdout-12000-12011-*.json.gz` from #257 (12 seeds, three bots, PCX 1, 504 incumbent cycles, 90 contested). Re-analysis: `qa/campaign-edge-1214/pcx-holdout-reanalysis.{js,txt}`.

**The 25.6% is a pooled figure with wide error.** 23 of 90 contested primaries lost, Wilson 95% interval 17.7-35.4%. The legislator arm alone: 9 of 51, 17.6% [9.6-30.3], which contains the real 16.3% (169 of 1,039; the 169 and 3.5% are verified at Ballotpedia, the 21.4% contested share is not). The excess comes from the cautious (8 of 21, 38%) and strategist (6 of 18, 33%) arms, each small and each with an interval that also reaches the real value's neighborhood. "Excessive" is supported for the pool, not for a representative player.

**The consolidation note's remedy is not supported by its own data.** It proposes lowering challenger strength as the contested share rises. In the holdout, loss does not rise with challenger quality `ql`; it falls:

| `ql` of the challenger | contested | lost |
|---|---|---|
| below 0.40 | 40 | 14 (35.0%) |
| 0.40-0.55 | 20 | 5 (25.0%) |
| 0.55 and up | 30 | 4 (13.3%) |

Fisher exact, 14/40 against 4/30, one-sided p = 0.036. This is exploratory (three bins chosen after the fact, bot-confounded cycles), so treat it as a warning, not a finding. The same pattern appears against `p` (36% lost at p below 0.25, 11% above) and approval 45-60% lost 42%. A model that only reduced challenger strength would be tuning the wrong variable. The loss is more likely carried by the incumbent side of `pScore` (`src/contest.js:95`) plus the noise term: both sides get `hn(id, quarter)*.7`, a swing as large as the whole incumbent record term, and the bots do not campaign for primaries, so the incumbent's `nid/fav/ad/gnd` terms are near their floor while the challenger gets `amb*.5 + cash/100 + hi*.2`. Not verified; it is the first thing to test.

**Expected contested share is also already off:** mean `p` is 15.4% but 17.9% were contested, and the bands over-draw (p 0.35+: mean 0.45, 55% contested).

## 3. Recommendations for eventual primary refinement (none applied)

1. **Verify first.** Read the Ballotpedia database pages for the contested share (the 21.4%, and 27%/20% for 2022/2020) and incumbents' contested loss in a normal browser. Until then 16% is arithmetic, not a source.
2. **Diagnose before tuning.** Log, per contested cycle, the incumbent's and the challenger's `pScore` terms (`primScore`, `nid`, `fav`, `ad`, `gnd`, `incHold`, appr term, `hn` noise) and see which term decides. One pass over the existing holdout seeds with a logging patch; no new design.
3. **Give incumbents a primary edge that does not depend on the player campaigning.** Real incumbents win through name recognition, staff and money. The player's `nid` already exists; check why a non-campaigning legislator's `pScore` still loses to a `ql` 0.2 challenger. Fix at the term, not by lowering PCX chances.
4. **Add a district floor.** Use the existing `dl` and `ar`: a careful player in a competitive or out-of-step district should still draw challengers (the 7-11% vs 20%+ gap named in the relay); a safe district should draw fewer.
5. **Make it visible.** Show `C.pcx.terms` on the candidacy screen and decide the snapshot rule (the chance is fixed when the campaign opens, so a quarter of good behavior after that does nothing, and withdrawing and re-declaring recomputes `p` with `u` fixed).
6. **Calibrate on pooled bots with intervals, and on the legislator arm separately.** Report Wilson intervals; do not tune to a point estimate from n=90.
7. Only then `PCX=1`, re-baseline seed-pinned tests, re-run the macro gate and `tests/career-coverage.test.js`. Reject any version in which the draw depends on the record or any term is hidden.

## 4. Not verified

No PCX code was run; the numbers above are re-reads of #257's published data. The lifecycle fixes were verified on seed 41 (Ohio, Democratic) and the repros; the nominee-for-other-office case was exercised with the U.S. House only. No browser playthrough (the change is inbox text and handler logic; `audit-m16` not re-run). Hosted CI not awaited.
