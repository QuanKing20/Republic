# CH39 • Casework capacity and electoral accountability

**Reject V2. V1 remains rejected.** Limiting intake removed free case acceptance, but an incumbent could still defer a penalty beyond election day. The number of statesman careers reaching higher office fell from three to one. A separate continuation mismatch also fails the preregistered integrity requirement.

[Preregistration and adoption criteria](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7823669693) · [completion evidence correction](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7823733487) · [summary](summary.json) · [panel](panel.json) · [initial V2 receipts](pilot.json) · [continuation diagnostic](continuation.json)

Based on #319 at `350e3968cad86299a376d34eaae35a57e7299996`. Linux x64 Node 24.24.0. I authored V1 and this experiment. These are local author measurements. No owner adoption, independent grade, hosted acceptance or frozen gate claim. Only docs and separate QA tools changed.

## Test design

Eight new jobs, Q32, identical initial save hashes within matched job and strategy. Competitive WI D 391021, GA R 391039, NV D 391057, OH R 391069. Safe NY D 391081 and TN R 391103. Uphill TX D 391117 and CA R 391139. The original four Bot strategies plus help-only run under stock, V1 and V2. V2 adds pledge-only and selective statesman. The latter takes cases only with spare capacity and recently introduced matching legislation. It retains the statesman legislative and campaign routines. This is a strategy contrast, not a single-action causal estimate.

The final panel comprises 136 careers, 40 stock, 40 V1 and 56 V2. Each row identifies its job and arm (0, 1, 2). The first 56 V2 trials are reported separately and excluded from the final denominator. No seed was replaced. All natural paths use the existing harness, ELX off, without forced office, vote or economic changes. The harness skips rendering. No interactive UI or historic save-format qualification.

## What changed in the experiment

* Ordinary constituent help becomes a legislative referral due in six quarters. Help and public pledges share one intake per quarter and cost one action slot each. The existing commitment ledger enforces capacity across reloads. A blocked action leaves the letter available. Private referral grants no immediate service publicity or mood increase. The native public pledge still carries its announcement effect. No intake itself earns V2 repair credit.
* A kept constituent commitment requires a qualifying player-sponsored bill and a later successful committee report, passage or law by the deadline. This measures legislative follow-through, not proof that a resident's real-world problem disappeared. Separate agency cases require closed, resolved stories with player intervention. Generic publicity, unanswered requests, queued cases and unrelated deals cannot earn repair credit.
* During the last eight quarters count distinct quarters of neglect or broken constituent commitments, less distinct quarters of completed work. Forgive one net quarter. Each further quarter removes 0.625 percentage points from the major-party legislative incumbent's existing 2.5-point edge, capped at that edge. No strategy or seed enters the rule. Both polls and settlement use the same term. Party lean, mood, opponents, candidacy and the three-way formula remain intact.
* Every eligible slate is repriced on both rules without advancing either RNG. In the raw races, a/b are stock and experimental party shares on that same slate. Arm 0 runs stock and its deduction is shadow-only. Compare observed wins across full careers separately because choices, opponents and later paths can diverge.

## Observed results

|Strategy|Q32 held stock|V1|V2|V2 wins / races|V2 higher office reached|
|---|---:|---:|---:|---:|---:|
|Idle|4/8|3/8|3/8|13/32|0/8|
|Chaos|4/8|4/8|4/8|14/24|0/8|
|Cautious|2/8|2/8|2/8|9/17|0/8|
|Statesman|7/8|7/8|7/8|23/32|1/8|
|Help only|3/8|3/8|2/8|11/32|0/8|
|Pledge only|—|—|3/8|13/32|0/8|
|Selective statesman|—|—|8/8|28/32|3/8|

The aggregate statesman retention number hides a loss in Nevada and a gain in Texas. Stock and V1 reached higher office in 3/8 statesman careers. V2 statesman took 94 cases and kept three commitments, with 74 broken and 17 pending. The selective strategy took three, kept one and broke two. This supports testing triage but does not establish a dominant strategy. Idle plus chaos retention fell from 8/16 to 7/16, entirely from idle. In Georgia Q7 the same idle Republican slate went from 50.000204% to 48.750204% after three neglected quarters. No guaranteed defeat was introduced.

|Original four strategies only|Stock held|V1 held|V2 held|
|---|---:|---:|---:|
|Safe starts|8/8|8/8|8/8|
|Competitive starts|8/16|7/16|6/16|
|Uphill starts|1/8|1/8|2/8|
|Democrats|8/16|8/16|8/16|
|Republicans|9/16|8/16|8/16|

The starting party-aligned district leans were approximately +20 in safe seats, −9 to −10 uphill and within 1.5 in competitive starts. The ordering survived. These small state-specific samples cannot establish party neutrality. Controlled D and R tests verify opposite signs and unchanged existing vote terms.

## Why adoption failed

1. **Active progression.** Lower higher-office access and the matched Nevada loss each veto adoption. The intake cost competes with actual governing and campaign slots. Do not infer that the deduction alone caused every lost race.
2. **Delay exploit.** Help-only spent 62 slots across 73 attempts, pledge-only 64 across 74. Neither kept a single commitment. They did worse than statesman overall, yet in WI, GA and OH both avoided all V2 deductions despite zero completions. At Q7 each had just one broken quarter, covered by grace, while other promises matured after voting. Idle was exposed at that same defense. This is a timing loophole even though clicking did not create positive credit.
3. **Continuation.** All 4,352 main quarter checks passed for time, office count, cash, age, finite streams and Bot errors. All 474 race observations reconciled. All 272 Q16/Q32 cross-load hash checks passed (stock to V2, V1/V2 to stock). Same-arm fresh continuation matched **405/408** hashes, including 165/168 in V2. The three failures are selective NV Q17–19. They remain failures in the panel.

The separate Nevada probe reproduced the divergence with the selective strategy on **both stock and V2**. At Q16 identical saved data loaded successfully. Before the Q17 tick the live Bot targeted SH after moving to USH, so introduction failed. Reload had cleared the volatile ICH selection and filed in USH. Resetting only ICH in a separate live control restored exact equality through Q19. This implicates the headless drafting path, not demonstrated save corruption. Check the actual desktop Draft view, which normally reconciles the chamber in vD, before assigning a production bug.

## Defect found during testing

The stock pledgesDue test accepts any history event containing markup. In src/congress.js both a chair refusal and a successful report use that tag. A controlled refusal incorrectly marked the promise kept. The QA-only guard now checks the dated result, issue, sponsor, deadline and majority for markup. At deadline the refusal becomes broken. Both the controlled regression and failure cases are in check.cjs. We repeated **all 56 V2 careers** after disclosing the correction and reused the unaffected stock/V1 runs. All 56 recorded V2 rows were identical to the initial rows, so the synthetic defect was not demonstrated to change this panel.

Limits include history pruning, reliance on legacy message text and date formats, the native issue matcher and the distinction between public pledge publicity and actual performance. The QA referral is a legislative commitment, not a production agency simulation. Capacity messages and the changed obligation would need explicit UI before a player trial.

## Next decision

Keep both versions disabled. Independently address the false markup status with typed committee results. Have the QA player validate the current filing jurisdiction when changing office. For a future experiment separate agency service from policy promises, show deadlines and outstanding workload before acceptance, and test whether aging unresolved files can create pressure without punishing a responsible pending case. Use new preregistered careers and an independent reviewer. No threshold changes based on this panel.

## Replay

Use the draft at its published head. The first pass collected stock, V1 and initial V2. The repeat pass runs only verified V2. Original first-pass runner SHA-256 `2bb385658b48d44038a2d4ccae130b1b4b136c4fd50ce87ae109ad74e93b6c33`, rule `6d13029124464d960d9f7ea40bb5c41f8789c6ab53ed5d562997e1b1b8c769c1`. The final runner exposes the original logic via pilot mode and the corrected paths via repeat mode. Final code hashes are in summary.json. Panel SHA-256 `010de8d7827e43c2193d2e5ac5dc79a837501be5720da925d9831eea065ddefa`.

```sh
node --test tools/qa/ch39/{check,evidence}.cjs tools/qa/ch36/check.cjs tests/{record-term,election-consequence}.test.js
node tools/qa/ch39/report.cjs
node tools/qa/ch39/continuation.cjs 20
```

Regenerate receipts in a disposable full checkout. The collector refuses to overwrite evidence.

```sh
a=$(mktemp -d)
b=$(mktemp -d)
seq 0 55 | xargs -P 4 -n1 sh -c 'node tools/qa/ch39/run.cjs "$0" "$1" pilot' "$a"
seq 0 55 | xargs -P 4 -n1 sh -c 'node tools/qa/ch39/run.cjs "$0" "$1" repeat' "$b"
mv docs/ch39/{panel,pilot,summary}.json "$a/"
node tools/qa/ch39/report.cjs "$a" "$b"
cmp "$a/panel.json" docs/ch39/panel.json
cmp "$a/pilot.json" docs/ch39/pilot.json
```
