# CH26 — Career gameplay behavior diagnosis

Branch `freebuff/career-behavior-1217`, base `e18805c086e50fcbec8b33a98bfa426f17d65900` (CHAMBER 18 / #305).
Owner `fb2-career-behavior-1217`, claim marker `4109c88b3394b982f7570c3e01b859bf62c63c04`, claim comment
[#65 7799213086](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7799213086),
preregistration [#65 7799235685](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7799235685).
Reviewed #63, #65, #295, #299, #307, #310 before running the study.

**Result: diagnosis published; no production correction adopted.** The frozen holdout failure is a
runtime-sensitive election flip, not a new gameplay bug that a small rule fix can safely close. The only
in-tree support-weight candidate (`ELX=1`) is an experimental ruleset, passes the frozen holdout on both
runtimes, but does **not** robustly separate passive/noisy from strategic play across new seeds; it stays
default off and is reported, not silently adopted.

## Reproduction

Run the probe from the worktree. Use the pinned Node 22 binary for the Node 22 column and Node 26 for
Node 26 (Node 26.14.0 here). The probe drives the unmodified game through `tools/qa/play/bot.js`.

```bash
N22="C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe"
N26="C:/Program Files/nodejs/node.exe"
mkdir -p "$TMP/ch26"
"$N22" tools/qa/ch26/probe.cjs --set=holdout --out="$TMP/ch26/holdout22b.json"
"$N26" tools/qa/ch26/probe.cjs --set=holdout --out="$TMP/ch26/holdout26b.json"
"$N22" tools/qa/ch26/probe.cjs --set=new --out="$TMP/ch26/new22.json"
"$N26" tools/qa/ch26/probe.cjs --set=new --out="$TMP/ch26/new26.json"
# Explicit, labelled experimental arm (not default, not adopted):
"$N22" tools/qa/ch26/probe.cjs --set=holdout --elx=1 --out="$TMP/ch26/holdout22elx1.json"
"$N26" tools/qa/ch26/probe.cjs --set=holdout --elx=1 --out="$TMP/ch26/holdout26elx1.json"
"$N22" tools/qa/ch26/probe.cjs --set=new --elx=1 --out="$TMP/ch26/new22elx1.json"
"$N26" tools/qa/ch26/probe.cjs --set=new --elx=1 --out="$TMP/ch26/new26elx1.json"
node tools/qa/ch26/study.cjs "$TMP/ch26" docs/ch26/results.json
node --test tools/qa/ch26-check.cjs
```

Raw probe output includes full trace/actions/public ledger; `docs/ch26/results.json` keeps the compact
per-job outcomes, election shares/polls/pre-election terms and aggregates. Baseline gate logs are copied
at `docs/ch26/logs/baseline22.log` and `baseline26.log`.

## Frozen gate, unmodified

`node --test tests/career-holdout.test.js` with the production rules unchanged:

| Runtime | Exit | Pass/fail | Holding | Failure |
| --- | --- | --- | --- | --- |
| Node 22 | 1 | 3 pass / 1 fail | 1 of 5 | `tests/career-holdout.test.js:43` — `passive and noisy play is not ejected from every office (1 of 5 hold one)` |
| Node 26 | 0 | 4 pass / 0 fail | 4 of 5 | none |

Holdout careers at Q64 (baseline default, `ELX=0`):

| Job | Node 22 held / W-L / approval | Node 26 held / W-L / approval |
| --- | --- | --- |
| cautious OH/D/301 | 0 / 4-1 / 50 | 1 / 8-0 / 46 |
| chaos TX/R/302 | 0 / 4-4 / 35 | 1 / 3-4 / 49 |
| idle NE/D/303 | 0 / 2-6 / 44 | 0 / 1-7 / 48 |
| statesman KY/R/304 | 0 / 6-3 / 5 | 1 / 7-1 / 16 |
| grassroots VT/D/305 | 1 / 5-1 / 32 | 1 / 5-1 / 35 |

Both runtimes have the same **15 elections** on the five careers; the difference is which near-ties
hold at Q64. Node 22 loses the statesman's final State House race by 0.43 points; Node 26 keeps both
cautious and statesman in office.

## Why passive/noisy players retain office

The default vote model gives approval a small, capped channel, while fundamentals dominate:

- `src/office.js`: `Public record = s1*(approval-50)/9` (max ±5 points), plus
  `Incumbent's record = -sg*1.5*mdVuln(incumbent)` (max ±1.5). A controlled same-race swap from
  approval 50 to 5 moved the player's share by **−6.46 points** (D incumbent) / **+6.5** for R:
  support does count, but only about 6.5 points at most.
- `src/contest.js`: incumbency is **+2.5** for the player; partisan lean and national/economic mood
  routinely exceed that. In Node 26 the statesman wins a Kentucky race with approval **14** and
  `Public record` **4.00** against R because `Partisan lean` is **−36.33** (84.9% share in 2040) and
  **−22.55** in 2042 (72.0%). Low approval cannot overcome a safe seat.
- `src/career.js`: `ensureCamp` sets the player's campaign name ID to `G.me.nid` (8–18 in these
  careers), overwriting the `+32` incumbent recognition in `csNew`; the resulting name-recognition
  term in `termsOf` is only `1.8*(d.nid-r.nid)/100`, at most a few tenths of a point. The challenger
  has near-zero name/favorability effect too.
- Passivity leaves approval near neutral, not low. `cautious` ends at approval 46–53 across the
  new-seed matrix; `idle` ends at 44–50; their platform/inactivity penalties are small relative to
  the random press and story events, so they enter races around 50 and win or lose on fundamentals.
- `src/sim.js:25` (`G.run = ... "seat"`) and `docs/research/campaign-lifecycle-review-1214.md`: after
  any election the incumbent is declared by default for the next cycle; `no` is the explicit opt-out.
  `idle` never answers any prompt, so it appears on the ballot **8 times in every one of its 12 new-seed
  jobs** (48 elections total) and wins some without ever choosing to run (e.g. KY/R/404 first win at
  Q7; Node 22 OH/D/401 5W-3L; Node 26 TX/R/402 2W-6L and CA/D/406 3W-5L). Cautious declines the
  comeback prompt after a loss (hence 5 elections in holdout OH/D/301, not 8), but as a sitting member
  gets the automatic re-election campaign.
- A sitting incumbent is never given a primary opponent just to make the race look busy
  (`src/contest.js:52` and `docs/research/electoral-competition.md`); primary accountability cannot
  remove a low-support incumbent. This is documented design, not an accidental omission.

### The frozen failure is a runtime-sensitive near-tie, not passive retention

The clearest controlled comparison is cautious OH/D/301, 2036 State House:

| Runtime | Approval at election | Economic mood | Pre-election D share | Actual D share | Result |
| --- | --- | --- | --- | --- | --- |
| Node 22 | 48 | −2.04 | 49.99 | 49.504 | lost |
| Node 26 | 46 | +2.94 | 54.99 | 50.604 | won |

Node 26 wins with *lower* approval because macro economic mood is ~5 points more favourable; Node 22
loses with higher approval. The 2036 race flips on runtime arithmetic (the root cause area already
qualified in #295/#299/#307/#310), not on a different support rule. Likewise Node 22 statesman KY/R/304
loses the final 2042 race 49.566–50.434 at approval 5, `Public record` 5.00; Node 26 statesman holds
with approval 12 in a −22.55 lean district. The Node 22 gate fails because only grassroots holds, while
**none of the three passive/noisy careers hold** on Node 22; the Node 26 pass includes them because of
near-tie outcomes, not because passivity is rewarded by a new defect.

## Strategic vs passive/noisy on preregistered new seeds

30 careers each runtime: strategies `cautious`, `chaos`, `idle`, `statesman`, `grassroots` × fixed new
jobs `OH/D/401, TX/R/402, NE/D/403, KY/R/404, VT/D/405, CA/D/406`, Q64 (preregistered before runs;
no holdout seed reused).

| Runtime | Cautious | Chaos | Idle | Statesman | Grassroots | Passive/noisy (18) | Strategic (12) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Node 22 | 1/6 | 5/6 | 3/6 | 5/6 | 6/6 | 9/18 | 11/12 |
| Node 26 | 1/6 | 5/6 | 3/6 | 5/6 | 6/6 | 9/18 | 11/12 |

Final held totals are identical, though individual trajectories and vote tallies differ between
runtimes (e.g. Node 22 idle TX/R/402 0W-8L vs Node 26 2W-6L; Node 22 cautious KY/R/404 2W-2L vs Node 26
1W-3L). Across both runtimes, **chaos holds 5/6** and **idle holds 3/6** despite doing nothing; that is
the systematic retention signal. `statesman` is also low-approval but safe-seat-protected; `grassroots`
is the only strategy that reliably builds support and wins 6/6 both runtimes. Passive/noisy retention is
therefore reproducible on new seeds, not a holdout coincidence — and it is explained by the default
approval weight + automatic ballot access + fundamentals above, not by an editable one-line bug.

## Smallest candidate tested: existing `ELX=1` (explicitly not adopted)

`ELX` is the in-tree experiment switch in `src/office.js:620-628`; tests assert it is off by default
(`tests/election-consequence.test.js`, `tests/record-term.test.js`) and `docs/research/political-strategy-audit.md`
records the macro-gate movement if it were always on. The probe enables it only with `--elx=1`.

| Arm | Holdout Node 22 | Holdout Node 26 | New Node 22 held (passive/strategic) | New Node 26 held (passive/strategic) |
| --- | --- | --- | --- | --- |
| Default `ELX=0` | 1/5 fail | 4/5 pass | 20/30 (9/18, 11/12) | 20/30 (9/18, 11/12) |
| `ELX=1` | **2/5 pass** (statesman+grassroots) | **3/5 pass** (chaos+statesman+grassroots) | 17/30 (7/18, 10/12) | 20/30 (9/18, 11/12) |

`ELX=1` would make the frozen gate pass on both runtimes by flipping the statesman's Node 22 2042 race
and changing other paths. It is **not** a sound isolated gameplay correction:

- It is an experimental ruleset, not a default-build correction; enabling it silently is prohibited and
  the strategy audit's macro gate moved to 19.2% when always on (owner review pending).
- On the preregistered new seeds it leaves passive/noisy retention at **9/18 on Node 26** (identical to
  baseline) and reduces Node 22 only from 9 to 7; strategic retention also drops 11→10. Chaos still
  holds 4/6 / 5/6, idle 2/6 / 3/6, cautious 1/6 both. It does not reliably make low-support passive/noisy
  players lose office; it changes near-tie trajectories.
- Its holdout pass is therefore act-of-ruleset, not evidence that passivity is now punished; adopting it
  to turn the gate green would be tuning the test through a ruleset switch.

`docs/ch26/results.json` and `docs/ch26/logs/holdout*elx1.log` contain the full explicit candidate data.

## Decision and precise next action

No production change is made (protected paths checked by `tools/qa/ch26-check.cjs`). The frozen
holdout stays unmodified and red on Node 22.

1. **Keep the frozen gate.** Do not edit `tests/career-holdout.test.js`, seeds, thresholds, or the
   `ELX` default to make CH26 green. The Node 22 failure is a reproducible runtime-sensitive near-tie
   whose arithmetic root cause belongs to the #295/#299/#307/#310 line of work, not a new gameplay bug.
2. **Resolve runtime arithmetic first.** Qualify the Node 22/26 determinism correction (CH23 release
   `470e1b9d7a750372121e936b2ffa46a0167bdaea` / #310, and the earlier power/`story.js:137` findings)
   on a fresh branch, then re-run this frozen gate unmodified and this new-seed matrix. Do not tune
   careers to a seed to compensate for macro mood differences.
3. **If passive/noisy retention is a product defect, make an explicit ruleset decision.** The existing
   options are `ELX=1/2` (stronger approval/record weight; changes macro gate, tests, and docs) or a
   design change to incumbent primary accountability / opt-in after defeat (contradicts documented
   declared-by-default and primary-protection rules; would need test updates and owner review). Either
   is a separate PR after macro-gate qualification, with default-off tests and a spec; neither is a
   silent CH26 fix.
4. **If the goal is only the frozen holdout:** wait for the arithmetic correction and re-run; the
   gameplay evidence shows no seed-independent small correction that both preserves documented design
   and passes both runtimes.

## Files

- `tools/qa/ch26/probe.cjs` — read-only VM probe recording snapshots, pre-election vote terms, elections,
  decisions, actions and public ledger; `--elx=1` is explicit experimental instrumentation.
- `tools/qa/ch26/study.cjs` — compact summarizer producing `docs/ch26/results.json`.
- `tools/qa/ch26-check.cjs` — focused checks: gate evidence, per-job invariants, new-seed matrix,
  key-race terms, explicit-only ELX flag, protected paths unchanged.
- `docs/ch26/results.json` — compact reproducible measurements (baseline + experimental arm).
- `docs/ch26/logs/` — raw baseline and explicit ELX=1 holdout logs.
