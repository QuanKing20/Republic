# CH12 • Same career, different election histories

**Decision** Keep the frozen holdout blocked. Never select an engine by its win count. The first persistent numerical discrepancy and the first demonstrated political fork have different causes. The QA-only compatibility experiment reproduces the failing result too. No production patch is proposed for transfer in this PR.

[Raw observations and all 95 panel careers](results.json) · [Node 22 gate](gate22.log) · [Node 26 gate](gate26.log) · [Node 22 selector timings](cost22.json) · [Node 26 timings](cost26.json)

## Reproduce

Use a full checkout of this draft, two absolute paths to Linux x64 Node 22.24.0 and 26.14.0, and a new output directory outside the checkout. Nothing installs or writes to regular browser storage. From repository root in Bash run

~~~sh
node --test tools/qa/ch12-check.cjs
node tools/qa/ch12-study.cjs quick ../ch12-first "$NODE22" "$NODE26" > ../first.json
node tools/qa/ch12-study.cjs full ../ch12-all "$NODE22" "$NODE26" > ../study.json
"$NODE22" tools/qa/ch12-cost.cjs
"$NODE26" tools/qa/ch12-cost.cjs
~~~

Choose quick for the causal investigation or full for that investigation plus both real tests and 95 careers. Full is sequential and can take tens of minutes. Recheck existing outputs with `node tools/qa/ch12-study.cjs read ../ch12-all` or `read-quick` for the smaller run. Look in t22 and t26 for quarter hashes, call stacks and local saves, a22 and a26 for every Q15 pair, r22 and r26 for Q31 pools. Never load untrusted code. Local evidence checks detect consistency errors. Verify the published SHA and receipts independently before trusting inputs. The study checks the expected historical failure. Its success cannot turn the real gate green.

**Provenance.** Simulation #293 b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461. Runner checkpoint 505019dbf6dc2303e8ef024a57f706c582c0f357. Measurements were collected incrementally during implementation. The complete quick invocation in a fresh directory reproduced the same JSON bytes (SHA-256 0ef69fe14fd03a0f9743ed6e1d3ba4c36eaa7f46e3cfe8606b743f09330faf52). Panel batches used the same individual worker commands with concurrent processes, followed by read validation. Repeated the five native jobs on each engine and the five alternate-power jobs after adding method metadata. All 15 final save hashes repeated. Full orchestration was not timed end to end. Foundry #276 diagnosis and measurement procedures were consulted in a separate worktree. This reuses the real harness, career-bench.one, Bot and strategies, without importing another lane or changing test thresholds.

|Linux x64 binary|V8|SHA-256|
|---|---|---|
|node-linux-x64 22.24.0|12.4.254.21-node.57|72e21d4997cdf1d1b4046a02d2d8556a5efae6d1d734d077674bc6b1e83a117e|
|node-linux-x64 26.14.0|14.6.202.34-node.58|60d8c15fd5297c82b93afb606a1031a05abff9d2b7d00dc7db1a280198a774bb|

## Earliest observed differences in cautious OH 301

1. **Initialization.** The second recorded power operation at [economy.js:3](../../src/economy.js#L3) computes `0.5 ** 1.25`. Swapping its last bit alone had no effect on the initial save. Of 3,094 power observations, 375 outputs differed, including downstream inputs. The three differing persisted values were Vermont's ec.led.tot, ec.led.res and tot. The [justice.js:22](../../src/justice.js#L22) sentencing scale uses Math.pow(0.6101364522417153, 0.35). Substituting only Node 22's value at zero-based call 2608 in Node 26 restored the *entire* Q0 save. Substituting the same operands at neighboring call 2606 in jmc did nothing. The probe covers Math.pow and the executed economic exponent operators during initialization. Its instrumented save hashes matched the native controls.
2. **Power control.** Node 26 exposes `--no-use-std-math-pow` on this build. Changing only this flag restored all OH quarter-end save hashes through Q14 to Node 22 values. First unequal hash then occurred at Q15. A V8 diagnostic switch is unsuitable as a durable save contract.
3. **Q15.** [intTick](../../src/story.js#L137) sorts seven journalists using two fresh random draws on every comparator invocation. Both runs enter with story state −125957658, identical roster and skepticism, compare J2 against J1 first, then spend the same next pair of draws on J3 against **J2** versus **J1**. Node 22 makes 11 comparisons, selects Boris Underhill (J4) and ends with story state 1513784564. Node 26 makes 12, selects Raul Reyes (J3) and ends with 881948894. The power switch leaves Node 26's full comparison trace unchanged. The observed schedules match binary insertion with initial run detection and binary insertion without it, respectively. The evidence concerns these inputs and builds only.
4. **Why Q31 appeared first.** [sxRng](../../src/story.js#L25) temporarily switches R to the story stream and then restores it. Main R at Q15 is 372065484 on both. By Q30, former speaker Luis Nguyen (50146) has a retired US House history on 22 and a state House history without that retirement on 26. At Q31, main R −1757600245 reaches incumbent 3155 in Massachusetts. [challenger](../../src/campaign.js#L38) has one potential Democratic comeback on 22, so consumes the draw for the comeback check. On 26 the list is empty and the same draw goes to freshFor. End R is 1649110539 vs 434227796. The campaign probe preserved every quarter hash through Q31 on both engines. This identifies the first quarter-end main R divergence and a concrete changed call site. It does not establish the absence of earlier transient differences within ticks.
5. **Mediation controls.** In a diagnostic VM on 26 with alternate power, keep the 12-comparison schedule and return J4 only at Q15. Q31 R stays 434227796. Keep J3 but spend 11 comparisons there and Q31 R becomes −2014021087. Later selections use the same plain schedule in both experiments. Draw consumption alone can move the path. These two synthetic interventions are excluded from the panel. [#285](https://github.com/QuanKing20/Republic/pull/285) separately identified bot actions missing from the UI. Nothing here changes or excuses them.

**Accuracy.** For the justice operation Node 22 returns 0.8412003415549252 and 26 returns 0.8412003415549251. Against an 80-digit decimal reference evaluated on the actual binary64 operands their errors are approximately +0.5028 and −0.4972 units in the last place. For the earlier economic power they are +0.6307 and −0.3693. Compute each with Python Decimal precision 80 using `(Decimal(y)-Decimal(x)**Decimal(e))/Decimal(math.ulp(y))` for float inputs. Reproducing a historical bit pattern is a compatibility choice. These two cases cannot rank overall numerical accuracy.

## Fixed Q64 experiments

The untouched test requires at least two officeholders. Node 22 failed only that assertion (3/4 tests passed). Node 26 passed 4/4. Job order is cautious OH, chaos TX, idle NE, statesman KY and grassroots VT. Independent pairs were [registered before testing](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7784114946) with seeds 12301–12305 and 22301–22305. All five profiles retained their party, start and strategy. Counts are officeholders at Q64 and cumulative election wins.

|Arm|First five held / wins|Additional ten held / wins|Identical final saves vs 22|Median Q64 run ms|
|---|---:|---:|---:|---:|
|p22, native|1 / 21|8 / 48|15/15|14,797|
|p26, native|4 / 24|7 / 49|0/15|10,943|
|pold, 26 alternate power|4 / 24|7 / 49|0/15|9,581|
|pboth, alternate power and explicit initial run|1 / 21|8 / 48|15/15|11,437|
|preverse, 22 plain insertion|4 / 24|untested|0/5|16,187|
|k22, one score each|2 / 20|5 / 45|0/15|14,268|
|k26, one score each|2 / 20|5 / 45|0/15|11,913|

Plain insertion on 22 exactly reproduced pold saves for 5/5. The authentic frozen outcomes are 00001 and 11011. No experimental result counts as acceptance. Power alone changed no observed win/loss office sequences on 26, yet changed Q64 R for 12301, 12302 and 22303. The one-score design matched election records across runtimes, with R still differing for 12304 and 12305 and no final save matching across the two. Office counts alone hide those defects. Ten extra careers cannot establish balance or prevalence.

**Cost and selection bias.** Wall times include differing histories, host load and warmup. They cannot establish speedups. The separate selector probe uses the real seeded rnd, Q15 roster, rotating order, one warm-up and eight timed batches of 10,000 choices reset to the same start. On 22/26 the median microseconds per selection including counting were 7.39/6.54 native, 7.60/6.70 explicit initial run, 2.68/2.54 one-score. The explicit schedules reproduced the corresponding native selection tallies on both engines. J5 was selected 1,912 and 1,837 times natively versus 3,276 with one score per journalist. These are deterministic sample counts, not independent repeats. Faster scoring changes balance and draw budgets.

## Save continuation and next steps

Both runtimes read both Q14 and both Q30 JSON saves, wrote packed slot 1 in an isolated harness, decoded via slotText and reloaded exactly (8/8). Every same-input pair diverged in serialized bytes after one passive tick. Both Q14 inputs selected J4 on 22 and J3 on 26. Q30 passive continuation deliberately omits the scripted player's next actions. It cannot be compared directly to the bot's Q31. The existing tools/qa/play/determinism.js same-engine control reported zero findings on each engine using cautious OH301 at 14 quarters. Browser binaries were unavailable. No Windows, long-term archival or multi-browser claim.

1. Preserve old saves and identify a simulation ruleset at the save boundary in a future reviewed proposal. A save without provenance cannot reliably identify the originating engine. Retain originals and offer explicit legacy continuation. Keep the compatibility adapter in QA until more histories and browsers reproduce it.
2. For new games, evaluate one stored score per journalist with explicit ties or a specified weighted lottery. Test its selection distribution and downstream political balance first. Audit the separate random agency sort at [exec.js:130](../../src/exec.js#L130) independently. It was outside this observed path.
3. Define a portable arithmetic contract across both `**` and Math.pow. Evaluate fixed implementations against high-precision fixtures and published save vectors. Avoid global rounding. For future mechanics, evaluate versioned counter-based draws keyed by subsystem, turn, stable entity, event and draw index. Specify integer overflow, uniqueness and serialization. This can contain stream drift but changes histories and cannot resolve inconsistent branching alone.
4. Keep the original release gate and player frozen. Require full state hashes, story and main R, election logs and packed continuation across supported Node and browser versions. Preserve the negative controls. Repeat on future held-out seeds before approval.

## Research basis

[ECMAScript sorting rules](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-sortindexedproperties) allow implementation-specific ordering for inconsistent comparisons. Stable sorting does not fix a comparator that draws again. [ECMAScript exponentiation](https://tc39.es/ecma262/multipage/ecmascript-data-types-and-values.html#sec-numeric-types-number-exponentiate) permits approximation. [V8 flag definitions](https://chromium.googlesource.com/v8/v8/+/c9369424d7363fd262c9c5e5c230cc0ff9c3b312/src/flags/flag-definitions.h) motivated the isolated toggle, verified using the actual binaries. [StrictMath](https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/lang/StrictMath.html) illustrates specifying reproducible algorithms. [Random123](https://random123.com/papers/random123sc11.pdf) describes counter-based random streams. Neither library was added.
