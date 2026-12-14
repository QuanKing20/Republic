# Independent consolidation and political-quality review, 2026-12-14

Branch `claude/consolidation-review-1214`, from released commit `0bf665e307087016b714d071d05e80fc568e3cee` (the #257 release). Review only: no production file, weight, save shape, asset or Freebuff branch was changed, `PCX` was not activated, no new experiment was run and hosted CI was not awaited. Everything below re-reads existing evidence and cheap static facts (git, file contents, a plan count). Items marked **not verified** were not checked.

Heads reviewed: #250 `759eed2d`, #253 `18b7001`, #254 `abdd31c`, #255 `f23b1ea`, #256 `1acf8d3`, #257 `0bf665e`. #63 and #65 are issues (the engineering and coordination ledgers), not pull requests.

## 1. Integration conflicts (trial merges with `git merge-tree`, nothing written)

| Merge | Result |
|---|---|
| #257 + #255 | clean, no conflict |
| #255 + #256 | clean |
| #257 + #256 | code clean; conflicts only in `DEVELOPMENT.md`, `docs/CHECKPOINT.json`, `docs/CHECKPOINT.md` |
| #257 + #250 | conflicts only in `docs/CHECKPOINT.json`, `docs/CHECKPOINT.md` |

The code of all five open lanes composes. The conflicts are the two ledgers every lane appends to; resolve by keeping both sides' rows in time order and re-running `node tools/checkpoint.js --verify`. #257 (and #254, #253) carry #253 as a whole tree, #256 carries it by file; merge #256 first so its decisions about `ci-simulation-plan.test.js` and `DEVELOPMENT.md` win, then rebase #257 onto it.

## 2. Finding that no test catches: the full-simulation plan is 133 cases, the timing profile covers 109

`plan("full")` in `tools/qa/qa.js` now yields **133** cases (22 strategies: 6 seeds each, the three planners at 2, plus 5 fixed cases). `tools/ci/simulation-times-1214.json` holds **109**. The four new ladder strategies (`ascender`, `ascender-house`, `ascender-gov`, `coaster`) add 24. `profileCovers` compares the exact case list, so the whole profile is **ignored** for the 133-case plan and every case is scheduled with the cold-start weights (100 s, planners 300 s); the only trace is one console line. This is true on #257 and, unchanged, on #256 (its `tools/ci` and `strategies.js` are identical). `tests/ci-simulation-plan.test.js` asserts `ids.length === 109` over the profile's own keys and never builds the real plan, so it passes.

Consequences: the calibrated six-shard schedule (model 987 s to 670 s) is not what runs, and the 670 s figure is no longer a statement about the gate. Acceptance itself is unaffected (the profile never decides a pass).

Correction, using existing evidence only:
1. Add a test that builds the real `plan("full")` inventory (export `plan` from `qa.js` or move it to `distributed-careers.js`) and asserts `profileCovers(profile, digest, ids)`. It fails today, which is correct: it forces the refresh.
2. Refresh the profile from the first complete hosted 133-case run with the existing `tools/ci/ingest-simulation.js`; do not run it locally.
3. Until then say "profile does not cover the plan" in the checkpoint rows instead of quoting 670 s.

## 3. Missing regression test: declining a comeback while holding the nomination

The `office.js` fix (decline sets `setRun("none")` unless the player has a live general-election campaign: `G.camp.ph=="gen"&&inRace(G.camp)`) is covered for one path only: lost seat, `G.run=='seat'`, no campaign yet. Not covered, and the guard exists precisely for it: a player who holds the party nomination (`ph=="gen"`) and declines the prompt must keep the nomination and the campaign. Also uncovered: decline while a primary campaign is live (`ph=="prim"`, which the fix withdraws, correctly but with no assertion about the filing fee already charged at `balFile`), and decline when `G.run` is already `none` (must be a no-op). Add three assertions next to the existing two in `tests/career-coverage.test.js`.

## 4. #255 visual polish

Reviewed by diff (`src/scenes.js`, `ui3.css`, `ui4.css`, workflow) and by the PR's own measurements; I did not render it.
- The change is sound: drawing a painting at its own width, 4:5 portrait frames matching the 640x800 art, and hiding the second plate of the same room. No asset, save or engine change.
- A wide plate pinned right leaves a dark caption panel on screens wider than 830 px plus the column; the mask edge is 56 px. At 1920 and 2560 this has **not been shown** (the record is 1440 only). **Not verified.**
- The `:has(>.scene-paint.is-ready)` rule needs a current browser; on an older one the duplicate plate simply returns. Acceptable, say so in the guide.
- Accessibility evidence is thin: art stays `alt=""` `aria-hidden`, heading contrast was measured, `tests/a11y.test.js` passes. No evidence for 200% zoom or 400% reflow of the new `--scene-w` plates, nor for keyboard focus order (nothing moved). The desktop directive requires zoom reflow; run the existing `tools/playtest-a11y.js` zoom case on Executive and Office before merge.
- Workflow security is good: `permissions: contents read`, actions pinned by SHA, `persist-credentials: false`, `pull_request` (not `pull_request_target`). Minor: `pip install Pillow==12.3.0 numpy==2.2.6` pins versions but not hashes.
- #255 adds `tests/ingame-faults.test.js` which needs Python; it is skipped locally without it. One symlink test is skipped on Windows (stated honestly in the PR).

## 5. #256 readiness

The runtime profile is credible and its rejected optimisations are well argued (flat heap, quarter in single digits, save growth attributed). `tests/runtime-budget.test.js` is a leak-shape guard, not a speed test, which is the right choice. Mutation set 13/13. Gaps: no browser regression gate beyond the profile; one seed (9001) and one strategy (`ascender`) for the 60-year profile; saves grow to 6.9 MB and the 43% pool share is accepted by design (people keep one id), so the open BL-040 storage-capacity item from #63 remains open. Same 133-versus-109 inventory issue as section 2.

## 6. PCX: sources

Checked by fetching or by independent search on 2026-12-14. The Ballotpedia database pages (`ballotpedia.org/...`) return an empty body to automated fetches, so the contested-primary figures **could not be read from the original page**.

| Claim in the pilot note | Status |
|---|---|
| 169 incumbents lost primaries in 2024, 3.5% of incumbents who ran | **verified** on [Ballotpedia news, 2025-01-23](https://news.ballotpedia.org/2025/01/23/303-state-legislative-incumbents-lost-re-election-campaigns-in-2024/) |
| 5.1% of Republicans, 1.5% of Democrats (135 of 2,626; 34 of 2,216) | **verified**, same page. One search summary reversed the parties (93 D / 39 R); do not trust summaries |
| 213 in 2022, 157 in 2020 | **verified**, same page ("less than 2022 (213), more than 2020 (157)") |
| General-election losses about 3-4% | **corrected**: 134 incumbents, **2.9% in 2024**, the lowest since at least 2010, same page. 3.9% (2022) not re-checked |
| 21.4% contested primaries (1,039 of 4,853), 27% in 2022, 20% in 2020 | **not verified at the source**; a search result restated them (21%, 4,853, 1,039, chamber split 21.1% House, 22.8% Senate). Treat as probable |
| Incumbents lose about 16% of contested primaries | arithmetic from the above (169 / 1,039 = 16.3%); a search summary claimed 26.3% for 2024, which contradicts the arithmetic and is unsupported. **Do not use either until read at the source** |
| Retirement about 70% of turnover | **not verified** |
| LSU finding: institutional and district factors dominate, policy responsiveness small | **verified as an abstract**: Hogan, *Journal of Politics* 66(4), 2004, 1283-1303, 14 states, **1996 and 1998 elections**. It is 28 years old and about challenger emergence generally, not about primaries; weight it as direction, not as a calibration |
| Jacobson and Kernell strategic-challenger theory | not checked; it is about U.S. House races |

Needed to close this: read the two Ballotpedia pages in a normal browser (owner machine) and record the three numbers (contested share, losses among contested, retirements share) with the year.

## 7. PCX: fairness, realism, determinism, agency

Read from `src/contest.js` (diff `abdd31c1..0bf665e`), `tests/primary-challenge-pilot.test.js`, the holdout summary and the research note. No new simulation was run.

**Determinism: good.** `pcxTerms` is pure (no `rnd()`, no writes to `G`), the draw is `hn(pcxKey()+7, yr*7+3)`, off by default is byte-identical and tested, two PCX runs matched, save and load tested. Two soft spots: `pcxKey()` hashes the player's district name and numbers, so a **change of district (redistricting, moving chamber) changes every later draw**, which is acceptable but untested; and the key is `mod 99991`, so unrelated careers can share a pattern (collision chance about 1 in 100,000, negligible).

**Fairness: good in structure.** The draw does not depend on the record, so a better record can only remove a challenge a worse record would have drawn (test). Every term is bounded; the chance is 3-55%. The primary stays the unchanged `pScore`.

**Realism: partly.** Rate and years now vary. But:
1. **Conditional loss is too high.** Pooled holdout: contested 17.9%, lost 4.6% of cycles, therefore **25.6% of contested primaries lost**, against about 16% real. The 4.6% headline matches the real 3.5-4.7% only because challengers are strong, while contested share is below target. Raising the contested share to the real 21-27% at this conditional loss gives 5.5-6.9% total loss, above every real year. The two targets cannot both be hit by changing only the base rate; challenger strength must drop as the base rate rises.
2. **Dose response is not monotone in calibration**: highest-chance third lost 0.0%, lowest 1.0% (v2). In the holdout the loss rises (0.0, 5.4, 8.3%), but the thirds are cycles sorted by p, mix strategies, and are confounded with bot style. Say "direction supported", not "calibrated".
3. **Calibration used one bot** (`legislator`, 72 careers) and the holdout three; the note is honest that the holdout was run once. Bots are not players: broken-promise counts of 9-20 in calibration are bot behaviour that no attentive player reaches, so the 0.12 broken-promise cap carries most of the effect for the wrong population.
4. **Term origin.** Only "tenure", "scandal" and (weakly) "out of step with the district" have an obvious real basis. "Long tenure raises challenge" is not documented anywhere in the note and may be backwards (long-serving incumbents deter strong challengers in the House literature: **to verify**). "Votes against the party" and "Party standing" (mean -0.004) are design choices; the latter is almost inert and could be dropped.
5. No district or institutional cause (the LSU finding the note itself quotes), so a careful player is challenged 7-11% against 20%+ in reality. That is the largest realism gap and the one that decides adoption.

**Player agency: mixed.** Good: decisions change the odds in the stated directions; the strategist-versus-legislator gap is about 17 points. Weak points found by reading the code:
- `buildContest` runs when the campaign opens (`career.js:29`), so `p` is a **snapshot of the record at that moment**; quarters of good behaviour after it do nothing, and the player cannot see it (the screen does not show `C.pcx.terms` yet). Without the display, the system is invisible and arbitrary from the seat, which the design philosophy forbids.
- Withdrawing and re-declaring rebuilds the contest, so `p` is recomputed with a later record while `u` stays fixed: a small, bounded exploit, limited by the filing deadline and fee. Decide whether to cache `C.pcx` per election year.
- A challenge cannot be bought off or deterred by a visible action (money, endorsements, caucus support), only by the record, so "deterrence" is passive.
- `cautious` (declines asks, passes little) loses 6.5-8.7% of cycles. That is explainable but the one place where the system punishes passivity twice; it fits "decisions have consequences" and fails "no artificial progression" only if the player cannot see it coming.

## 8. Recommendation on PCX

**Further refinement, not adoption yet. Keep it off.** Adoption order:
1. Read the Ballotpedia sources at the original pages and fix the note (section 6).
2. Decouple challenger strength from the base rate so contested share can reach 20-27% while conditional loss stays near 16%. This is one design decision plus one holdout run of 12 seeds; the harness exists.
3. Add a district/institutional cause (district lean margin, chamber size or professionalism, open-seat pressure) so careful careers face a realistic floor. Use the existing district archetype (`dl`, `ar`); no new data.
4. Show `C.pcx.terms` on the candidacy screen ("A challenger is likely because...") and decide the snapshot-timing rule.
5. Only then set `PCX=1`, re-baseline seed-pinned tests, re-run the macro balance gate and `tests/career-coverage.test.js`.
Reject outright: any version that makes the draw depend on the record, or any hidden term.

## 9. Missing evidence, by area

| Area | What exists | What is missing |
|---|---|---|
| Security | #256 secret scan (859 files, 0 findings); package exclusions test; workflow permissions on #255 | no security check on #257's `pcxKey` string handling (player names enter a hash only, safe); no dependency audit of the added Python stack; not re-run on the combined tree |
| Career | #253 audit: 644 careers, every rung reached, post-defeat fix | the 24 new full-simulation cases have never run on the hosted gate; decline-with-nomination test (section 3); PCX not exercised on ladder bots (`ascender*`) which reach offices where PCX does not apply |
| Accessibility | contrast figures and `a11y.test.js` on #255 | zoom and reflow of new plates, wide-screen (1920/2560) captures, keyboard walk of Executive and Office |
| Simulation acceptance | #256 local full suite 1,662/0/1; #257 1,669/0 (different trees) | no suite on the **combined** tree; hosted full gate for 133 cases; profile refresh |

## 10. Precise next steps (no heavy workload)

1. Merge order #256, then #253's remaining pieces are already in it; rebase #257 and #255 on #256, resolving only the three ledger files.
2. Add the plan-coverage test (section 2) and the three decline tests (section 3) on a corrective branch; both are static or one bot-quarter loops.
3. Read the Ballotpedia pages; amend `docs/research/primary-challenge-pilot.md` with the verified and corrected numbers of section 6.
4. Run one combined-tree `npm test` and the wide-screen and zoom captures once, on the owner's machine, not repeatedly.
5. PCX: items 2-4 of section 8 before any activation.
