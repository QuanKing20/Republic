# CH36 • Who earns the incumbency advantage?

**Reject v1 for adoption.** The experiment made repeated neglect consequential in a close election without forcing defeats in safe seats. But a player could avoid the new penalty with free casework. Chaotic careers retained office as often as before. Active players who promised more than they delivered faced the largest average deduction. Keep the controls and require a new holdout for any redesign.

[Preregistration](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7819213114) · [instrument correction](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7819256366) · [supplementary probe](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7819291234)

Tested #314 at `156f6d1efd98c27453448afc173e7e9ff5dcf71f`, Linux x64 Node 24.24.0. [Career receipts](results.json) SHA-256 `a119b33bb66328fe07e2335563205c44fe813ea584202a1a69d0b0cfb858075d`. [Casework probe](probe.json) SHA-256 `f19855e2b0c2a48019878e0ac78aa6070319e40548475dce4657f67c2f474d7f`.

## Design

CH26 (#315) found that ELX approval reweighting alone did not consistently change retention. CH30 (#311) measured 3/6 idle and 5/6 chaos careers holding office at Q64 on a different panel. The frozen holdout includes a **lower** bound on retention. It is unsuitable as a target for tuning difficulty. This experiment keeps ELX off and retains declared-by-default candidacy, actual opponents, primaries, party lean, economic mood and the general election formula.

Only the opt-in harness wraps termsOf. The player's existing 2.5-point incumbency bonus in a legislative defense is at risk when a major party fields that incumbent. Over the last eight quarters, count one unit per quarter with unanswered constituent letters and two per quarter with broken promises. Subtract one per quarter with positive service or a kept promise, plus one per quarter with an enactment. Forgive one net unit and deduct 0.625 two-party percentage points for each of the next four. A career can lose the entire bonus but no more. This is a design hypothesis, not an empirical estimate. Polls and settlement get the same named term before the normal bounds and independent-candidate adjustment. No eligibility change, seed lookup, strategy detection or extra random draw. NPC careers have no comparable constituent ledger and are outside this prototype.

During the initial pilot, the first idle career received two repair credits for ignoring cases because stories use the same service key for successes and failures. I stopped further pilot starts and excluded all nine completed pilot pairs. The regression control reproduces both negative events. Only positive service or kept events now repair an adverse record. All 24 original pairs were rerun from scratch. This is a disclosed correction after partial observation, so the panel cannot serve as independent confirmation.

## Outcomes

Each row compares stock → experiment. Six starts per strategy, four competitive (PA D, NC R, MI R, AZ D) and two safe (MA D, OK R). Each pair starts from identical serialized bytes. The existing statesman starts at age 45 and pursues higher office. Between-strategy contrasts are descriptive. The within-strategy pairs isolate the rule change.

|Strategy|Holding office Q48|Won / races|Defenses with deduction|Mean deduction per defense, points|Changed office paths|
|---|---:|---:|---:|---:|---:|
|Idle|4 → 3|24/36 → 22/36|21/26 → 20/25|0.938 → 0.900|1|
|Chaos|5 → 5|28/35 → 28/35|10/29 → 10/29|0.517 → 0.517|0|
|Cautious|4 → 4|24/26 → 24/26|13/26 → 13/26|0.721 → 0.721|0|
|Statesman|6 → 5|27/32 → 27/34|9/15 → 14/20|1.208 → 1.406|2|
|All|19 → 17|103/129 → 101/131|53/96 → 57/100|0.794 → 0.844|3|

Stock exposure and deductions are shadow calculations only. All eight safe-start careers held some office at Q48 in both arms. This does not imply uninterrupted service in the original seat. Competitive retention went from 11/16 to 9/16. Both arms had 16 distinct office-transition sequences. The predicted ordering of accountability costs failed. The active strategy often accepts commitments, whereas random legal choices sometimes avoid them.

### First changed results

For each defense the observer recomputed both vote shares on the same actual slate after the vote and verified the live result and both RNG cursors. The first changed outcomes below also agree across independent career paths on the original and adjusted shares. Subsequent races can differ in opponents, opportunities and world state.

|Job|Quarter|Record|Player share|Q48 stock → experiment|
|---|---:|---|---:|---|
|AZ D idle 361741|31|5 unanswered quarters, no repairs|51.0834% → 48.5834%|State House → citizen|
|NC R statesman 361717|15|7 broken-promise quarters, 4 repairs|51.9937% → 49.4937%|State Senate → State House|
|MI R statesman 361729|7|2 broken-promise quarters, 1 repair|51.2480% → 49.9980%|US Senate → citizen|

The Michigan loss would be hidden by rounding to one decimal. Use full vote shares and winner identity. Three baseline slates and four experimental slates would change winner under the opposite rule. Those are overlapping counterfactuals, not seven distinct causal losses.

### Strategic weakness

In the separate Q16 candidate probe, an otherwise idle player took only offered constituent help actions. Across six starts, 35 responses consumed zero action capacity and zero cash. The deduction applied in 0/11 eligible defenses versus 6/10 for idle. Help-only won 10/12 races versus 8/12. This comparison includes other game effects of service and changing opponents. It demonstrates costless avoidance of the deduction, not a guaranteed win or an isolated two-win benefit.

## Integrity and limits

* All 48 careers finished Q48. At 2,304 quarter ends the observer checked time, actual seated count against office status, cash, age, finite streams and Bot errors. All 260 campaign results matched the election observer. No gate results inferred.
* 96 Q16/Q48 fresh opposite-arm imports reproduced exact save hashes. Q16 same-rule fresh Bot continuation matched 144/144 Q17–19 hashes against uninterrupted play. Two stock Q16 paths also matched with both wrappers removed. These checks use this base's save format. Historical formats, cross-version deterministic continuation, browser presentation, macro balance and other Node versions remain unqualified.
* The inbox prunes closed items and uses display text for explicit refusal. Public events are capped too. Missing history can erase exposure, and approval already reflects some events. No new save field was added. The rule and observer are external to saves. Reloading under other rules can change future play.
* Next prototype should track typed case outcomes and deadline status independently of inbox pruning. Make accepting a case consume finite staff capacity, give credit on resolution, and let players decline transparently without promising action. Test existing approval overlap and compare promise-selective and indiscriminate active strategies with fresh preregistered starts. Check legacy routing, party symmetry, macro balance and natural recovery before any owner decision. No G1/G3 upgrade or independent certification.

## Reproduce

Use the draft head on Node 24.24.0. The runner writes each complete pair once. The report refuses to overwrite published results, so use a disposable checkout to regenerate the aggregate.

```sh
node --test tools/qa/ch36/{check,evidence}.cjs tests/{record-term,election-consequence}.test.js
node tools/qa/ch36/report.cjs
out=$(mktemp -d)
seq 0 23 | xargs -P 4 -n1 node tools/qa/ch36/run.cjs "$out"
mv docs/ch36/results.json "$out/original.json"
node tools/qa/ch36/report.cjs "$out"
cmp "$out/original.json" docs/ch36/results.json
node tools/qa/ch36/probe.cjs > "$out/probe.json"
cmp "$out/probe.json" docs/ch36/probe.json
```
