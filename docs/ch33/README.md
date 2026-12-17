# CH33 bounded portable simulation cache

**Keep the cache experimental.** Across all 20 trials, total measured step time fell 35.5% in Node and 34.7% in Chromium. Peak direct resident memory increased by 9.50 and 7.08 MiB respectively. Both pair positions showed lower median and p95 on both hosts. This is simulation timing, not a claim about UI speed.

[Raw receipts](runs.json) SHA-256 `493ef52fb947471a7598044d2716c83bdb40e8a46be7a05737a6ea874f536497`. All 197 distinct direct checkpoints from [CH32](../ch32/careers.json) matched four times on each host (1,576 observations). All 40 cross-host Q16 imports and 120 Q17–19 continuation observations matched. Zero byte, digest, RNG, office or observer discrepancies. The 22 local tests include the CH28 and CH32 controls.

**Exceptions to investigate**

* Arizona medians regressed 5.5% in Node and 1.8% in Chromium. Chromium p95 rose 13.2%. The second Arizona Node pair took 14.21 s cached vs 13.59 s uncached. Timing varied substantially between repetitions. Repeat Arizona on an idle host, isolate sine-only caching and compare smaller tables before choosing a policy.
* The browser sine workload varied even though saves were identical. The analyzer reports all differences and checks that cached miss counts match. The menu uses Date.now in NGD before the seeded career. In an isolated VM, 256 clock inputs produced 20–23 calls (54, 134, 62, 6 cases). Four additional WI Chromium Q0 probes made 74,423 / 74,422 / 74,421 / 74,422 calls with identical Q0 digests. This accounts for a plausible small startup variation only. In the timed Wisconsin run the two cached trials differed by **730 calls**, all hits. The two uncached trials differed by 728. Cause unresolved. Next capture per-quarter counts split by call site and by startup vs tick. Do not claim identical instruction counts. Replay the separate probes with `node docs/ch33/menu.cjs` and `CHROME=/path/to/chromium node docs/ch33/startup.cjs`.

## Direct quarter measurements

384 advanced quarters per cell. Values show median / p95 in ms, then maximum RSS and sampled heap in MiB. Counts include initialization.

|Host|Arm|Step|Save|RSS|Heap|Calls|Hits|Evicted entries|
|---|---|---:|---:|---:|---:|---:|---:|---:|
Node|A|320.82 / 1148.86|35.38 / 115.29|581.21|398.95|14860082|0|0
Node|B|238.91 / 610.67|36.84 / 82.12|590.71|362.92|14860082|10774696|3940352
Chromium|A|188.15 / 603.3|31.5 / 123|341.68|72.2|14785165|0|0
Chromium|B|146.5 / 347.5|31.9 / 82.3|348.76|74.24|14785161|10699775|3940352

Step median / p95 in ms, pooled by pair position and by career.

|Group|Node A|Node B|Chromium A|Chromium B|
|---|---:|---:|---:|---:|
Pair 1|285.35 / 1088.16|226.54 / 586.43|168.75 / 546.7|150.35 / 346.2
Pair 2|355.52 / 1196.3|250.2 / 626.04|208.95 / 799.5|143.25 / 365.8
PA 520219|414.67 / 1148.86|192.87 / 470.96|235.2 / 603.3|97.8 / 248.6
AZ 660239|275.66 / 879.85|290.75 / 708|183 / 555.6|186.3 / 628.7
WI 739391|282.33 / 1010.84|226.85 / 428.26|156.9 / 740|126.4 / 265.7
CO 818341|399.92 / 1226.15|206.95 / 769.79|186 / 563.4|173.65 / 381.1
GA 928621|291.17 / 1239|267.77 / 642.55|186 / 796.5|177.6 / 460.9

Node total step time 168513.69 → 108702.94 ms, 35.5% lower. B faster in 9/10 adjacent pairs by summed step time. Median of RSS peaks 415.57 → 411.13 MiB. Median of sampled heap peaks 245.1 → 230.63 MiB.

Chromium total step time 100914.9 → 65870.6 ms, 34.7% lower. B faster in 10/10 adjacent pairs by summed step time. Median of RSS peaks 301.94 → 310.37 MiB. Median of sampled heap peaks 46.52 → 50.9 MiB.

## Protocol

[Claim and design](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7818522217). Base #316 `f3aa0c1a3298bbd8ee1582f93106906527fd375b`. I authored CH14, CH28 and CH32. This is an author benchmark. Require independent qualification.

Only this directory changes. The unchanged CH28 driver with CH32 enabled runs the natural Bot and real offline Chromium scripts. Rendering is suppressed after initialization. Linux x64 Node 24.24.0, Playwright 1.62.1, Chromium 158.0.8127.0. Both installed Node paths were the same version. The longer Wisconsin career runs 64 quarters, others 32. No new downloads.

* A counts calls and executes the original CH32 math. B also memoizes successful evaluations by exact numeric input. Each of seven functions gets a separate Map, limited to 4,096 entries. On a miss at capacity it drops the whole table. Evictions count entries discarded, excluding teardown. Capacity is at most 28,672 live entries per player, not a byte ceiling. Zero bypasses Map to preserve signs. Errors never populate it. No state carries over to a new player or imported save.
* PA, WI, GA use ABBA. AZ and CO use BAAB. Each four-trial sequence has two adjacent pairs in opposite order. Each trial has its own Node process and browser with fresh contexts. Two lanes run concurrently, PA/AZ/GA and WI/CO. Within a trial Node precedes Chromium. Compare A vs B within host. Timing is descriptive on shared hardware.
* The first Node run for each career writes temporary saves outside Git. Every direct and resumed result must equal those bytes at its quarter and the original CH32 SHA-256, UTF-8 length, two RNG states, office, transition and election list. Both hosts load the other's Q16 bytes and continue Q17–19, also checking the historic directional records. The temporary files are removed at batch end. The published trace hashes cover the ordered observations and save digests. Independent replay is required to verify raw execution.
* Timing uses the driver's strategy and tick measurements, excluding initialization, Q0, serialization, evidence checks, imports and continuation. Save serialization is measured separately. Per-quarter samples in ms are rounded to 0.001, pooled by arm, with conventional median and nearest-rank p95. WI contributes twice the weight of a short career. Do not treat quarters as independent trials.
* Direct RSS is Linux VmHWM through the final direct checkpoint for Node or the sole live Chromium renderer. Heap is the maximum post-step sample including Q0 from process.memoryUsage().heapUsed or CDP Runtime.getHeapUsage. These figures include harness allocations and GC variability and can miss transient heap peaks. Node handles reference buffers, renderer figures exclude browser services. Resume measurements are separate in the raw data. Node resume RSS includes earlier browser transport in the same process. Do not infer cache allocation from RSS deltas.

## Replay

Use a full LF checkout with the existing Playwright dependency and a trusted Linux Chromium executable. Use a new directory for each replay. In a disposable checkout move the published runs.json aside before importing newly generated measurements.

```sh
node --test docs/ch28/check.cjs tools/qa/ch32/check.cjs docs/ch33/check.cjs
node docs/ch33/analyze.cjs
export CHROME=/path/to/chromium
out=$(mktemp -d)
node docs/ch33/run.cjs bench "$out" 0 1 4 & first=$!
node docs/ch33/run.cjs bench "$out" 2 3 && wait "$first"
mv docs/ch33/runs.json "$out/published.json"
node docs/ch33/analyze.cjs "$out"
node --test docs/ch33/check.cjs
```

The verifier checks the runner and cache digests, historical cohort, sample counts, balanced sequence, transcript hashes, counter replay and bounds. Negative controls exercise same-length byte substitution, RNG and observer corruption, missing transfers, forged cache activity and invalid timing or memory receipts.

## Compatibility

This remains `ch32-experiment-1` with the original external seed and rules. Cache contents are disposable and never serialized. A future integration must route unversioned saves to their original legacy rules, retain the version and seed for explicitly opted-in careers, reject unknown versions and test migrations independently. CH32 already departs from historical Node RNG in Arizona. Exact parity here cannot establish legacy continuity or correct rounding on every input. No production or frozen acceptance change.
