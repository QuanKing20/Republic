# ADR 14 • Versioned simulation rules for future careers

**Status** Experimental. Keep CH12 and CH13 independent. No default change, migration or acceptance decision. Keep the frozen gate blocked. The priority for independent testing is the explicit schedule for historical comparisons and the isolated lottery for a possible new-game ruleset. Neither is an exact legacy emulator.

[Raw observations](results.json) · [Workers](../../tools/qa/ch14) · [CH12](../ch12/README.md) · [Preregistration](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7785949333)

## What changed in the lab

The [adapter](../../tools/qa/ch14/adapter.cjs) intercepts synchronous script loading only in disposable test workers. It restores the VM loader in finally. The frozen Bot, strategies, career-bench.one, save functions and campaign decisions run unchanged. No game code imports the lab. Do not share these workers with other jobs. Foundry supplied scope and measurement practices from its separate checkout.

|Rule ID|Reporter and staffing decisions|Power arithmetic|
|---|---|---|
|native/1|Original comparator and streams|Host|
|schedule/1|Explicit initial run and binary insertion for small arrays, retaining random draws|Portable|
|weighted/1|Integer lottery and two uniform donors without replacement, separate event keys|Host|
|portable/1|Same event rules as weighted/1|Portable|

**Randomness.** The schedule fixes the call order observed on 22 and retains the historical comparator's bias and sensitivity to input order. Equal comparisons retain prior order. It rejects lists of 64 or more. The lottery canonicalizes unique stable string IDs in code-unit order. Each journalist gets the nearest hundredth of skepticism in integer tickets, zero gets none. A ticket belongs to one half-open cumulative interval. Rejection before modulo avoids bias from incomplete ranges. Empty rosters return no selection. Invalid weights, totals or duplicate IDs fail. Equal weights have equal interval lengths.

The first big-endian 32 bits of SHA-256 over a typed JSON array provide a reproducible word. The tuple contains the lottery version, original seed, subsystem, quarter, event details, pick index and rejection counter. Staffing includes level, item and target IDs. Press assumes one request per quarter. Add a stable event ID if that invariant changes. The same event always repeats its draw. No mutation of main R or story R by these two choices. Other events still share their existing streams, and later consequences can consume different draws. Node crypto is a lab adapter. Any browser implementation must match tuple bytes, ID representation and digest vectors without asynchronous reordering.

**Numbers.** The [kernel](../../tools/qa/ch14/rules.cjs) uses binary64 decomposition, a fixed atanh series for the mantissa logarithm, range reduction and a fixed exponential polynomial. It uses ordinary arithmetic and explicit exponent bits. The VM redirects direct Math.pow calls and seven identified exponent operators in economy, econ, policy and sim. No global rounding or V8 flags. This is a restricted positive-normal-domain experiment with explicit zero cases, bounded output exponents and rejection for unsupported inputs. It does not cover every JS special case or other transcendental functions. The exact source replacements reject changed known sites. Additional sites need an inventory check at every integration.

## Measured outcomes

Base #295 289f388e8ce697a27a31bb7e36d9696362cd54df. Lab checkpoint f8c993e8d93f313b4a4e9270f4ebd7b12e55f7d8. Linux x64 Node 22.24.0 and 26.14.0 with the same binary hashes documented in CH12. Preregistered Q32 careers in order were cautious OH 41317, chaos TX 52709, idle NE 61981, statesman KY 73237 and grassroots VT 84629. Original profiles and party order. All 40 runs retained. Counts show Q32 officeholders and cumulative wins. Digest means SHA-256 over the entire serialized save.

|Rule|Held on 22 / 26|Wins on 22 / 26|Matching final main and story states|Matching final digests|Median ms on 22 / 26|
|---|---:|---:|---:|---:|---:|
|Native|3 / 4|10 / 11|0/5|0/5|3989 / 4292|
|Schedule|3 / 3|10 / 10|5/5|5/5|3851 / 4204|
|Weighted|2 / 2|9 / 9|5/5|0/5|3869 / 3398|
|Portable|2 / 2|9 / 9|5/5|5/5|3913 / 4606|

The weighted arm shows why equal election records and equal PRNG states cannot certify full replay. Schedule reproduced the Node 22 aggregate, yet matched **zero** native Node 22 save digests. In KY the lottery arms registered three wins and no held office against four wins and a held office under schedule. Both the selection law and the stream consumption changed, so this does not isolate their individual contributions. Five careers cannot estimate general political balance.

**Timing check.** The initial paired workers ran concurrently, one per engine. On 26 portable was 35.6% slower than weighted by median. Repeating those arms serially in reverse order yielded 4,121 vs 4,552 ms, with all ten final hashes reproduced. The difference reversed. No stable slowdown or speedup is established. Each worker reuses one process for five jobs. Timing includes real strategy and simulation work. A future performance decision needs randomized order, more repetitions and dedicated hardware.

**Precision.** Python Decimal at precision 80 evaluated 1,667 exact binary input pairs including the CH12 cases and a grid across 13 exponents. The portable output digest matched across engines. Absolute error in units of the nearest reference float's spacing was 0.665 at p95 and 2.103 maximum, versus native maxima 0.860 and 0.503. Worst portable case was 0.03125 raised to 1/0.35. This sample provides no global error bound. Improve reduction or verify a reviewed portable library before adoption. Check close vote and economic boundaries separately.

**Distribution.** Across 20,000 deterministic synthetic events on the seven CH12 weights, observed reporter shares were within 0.56 percentage points of ticket proportions. Six donor counts ranged from 6,576 to 6,814 against 6,667 expected each. This is a sampler diagnostic, without any historical fairness claim.

## Executive finding

[exec.js line 130](../../src/exec.js#L130) consumes random draws inside the agency sort. The separate controlled governor fixture uses OH 41317, real briefItem, inboxAct and the shift option for Education. It never enters the natural career cohort. Native Node 22 selected Health and Transportation. Node 26 selected Health and Labor/Welfare. **Both** moved main R from −1900436625 to −764647679. A test looking at RNG alone would miss the defect.

The schedule consistently selected hlt and inf. The lottery consistently selected hou and com, preserving main R. Each case applied +12 to the target and −8 staffing and −3 morale to each of two distinct donors. Replaying the closed item did nothing. This preserves the original net −4 staffing effect without judging its design. State fixture only. Federal and naturally generated staffing prompts need independent follow-up.

## Compatibility decision

1. Preserve source bytes. [Detached metadata](../../tools/qa/ch14/contract.cjs) binds the exact payload digest, seed, version, base and implementation fingerprint. The host-dependent arms also record Node, V8, platform, architecture and flags. The verifier expects a separately recorded metadata digest. This detects accidental changes and mismatched pairs. It cannot authenticate files when someone can replace both receipts and evidence.
2. Never infer provenance from a seed, save version or passing outcome. Reject unknown, unmarked or stale inputs in this lab. The existing game loader remains available. For future products offer an explicitly identified legacy runtime only where provenance exists. Otherwise retain the original and offer an owner-approved fork into a new slot with a divergence warning. No automatic migration. The prototype does not emulate an absent engine.
3. New careers could pin an immutable registry entry covering rules, data, serialization, key encoding, arithmetic and input order. Dispatch before simulation initialization. Keep old implementations available. Bundle metadata atomically with its payload in any future approved design. The current experiment keeps all metadata outside the game. Rollback consists of discarding the experiment and returning to the untouched source copy.
4. For each host we created separate Q14 fixtures for native, schedule and portable. Both hosts attempted both sources. All ten permitted packed reloads reproduced direct Q15–17 save hashes and RNG states. The two native cross-host attempts refused dispatch, as intended. This tests a **policy**, not a claim that the real loader rejects old saves. The fixture is passive and does not prove browser or long-career compatibility.

## Reproduction and remaining work

From a full reviewed checkout set NODE22 and NODE26 to the two absolute executable paths and PYTHON to Python 3 with math.ulp support. Use a new scratch directory outside the checkout. Run the first command for fast evidence checks. The full replay is optional and sequential.

~~~sh
node --test tools/qa/ch14/check.cjs
node tools/qa/ch14/run.cjs ../ch14-temp "$NODE22" "$NODE26" > ../ch14-report.json
CH14_REPORT=../ch14-report.json node --test tools/qa/ch14/check.cjs
~~~

The published results came from the individual workers and the same JSON aggregation, with the primary arms run concurrently across runtimes. The sequential convenience wrapper was syntax checked, not separately run end to end. Six checks on each host include negative controls for tampering, stale versions, missing observations, duplicate IDs, reordered cases, stream contamination and unsafe numeric inputs. The test code and reports belong outside release packages.

Next require independent CH13 evidence, browser and Windows replay vectors, Q64 and multi-decade continuation, explicit tie fixtures at voting boundaries, migration failure recovery and a larger preregistered paired balance study. Compare the fixed schedule to a keyed schedule and a lottery using shared draws to separate distribution changes from changed draw budgets. Do not relax any frozen test.

Design references include [ECMAScript comparator consistency](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-sortindexedproperties), [exponentiation](https://tc39.es/ecma262/multipage/ecmascript-data-types-and-values.html#sec-numeric-types-number-exponentiate), [counter-based streams](https://random123.com/) and [bounded random integers](https://www.pcg-random.org/posts/bounded-rands.html).
