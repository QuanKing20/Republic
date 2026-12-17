# CH35 — Independent portable simulation qualification (Windows)

**Recommendation: HOLD production migration; ACCEPT the bounded experimental CH32+CH33 candidate for continued opt-in QA only.**

Independently reproduced on Windows x64 with Node v22.24.0, Node v26.14.0 and real offline Chromium 160.0.8195.19:

* Exact parity held for the five original careers, the three preregistered holdouts, both cache arms and both hosts: exact save bytes, SHA-256, UTF-8 length, both RNG streams, office, office transitions, observed elections, Q16 bidirectional imports and Q17–Q19 continuation. No discrepancy was found in 30,336 exact save-buffer comparisons, 29,952 direct host-checkpoint observations and 384 continuation observations.
* The bounded cache (arm B) reduced pooled step median, mean and p95 on every career, host and Node runtime. Pooled total step time fell 39.4% on Node 26 and 38.1% on Chromium 160 (46.7% and 38.7% on Node 22). Save serialization was approximately neutral.
* The Arizona median regression reported by CH33 on Linux did **not** reproduce in balanced Windows pairs. B was faster for Arizona on Node 26, Node 22 and Chromium; exact saves matched at every quarter. See limitations below: this does not prove the Linux observation was false.
* The unchanged frozen career gate was reproduced under the original game (Node 22 exits 1 with 3 pass / 1 fail at the historic `1 of 5 hold one` assertion; Node 26 exits 0 with 4 pass / 0 fail). A separate QA-only preload of the experimental CH23+CH32 adapter made the same unchanged gate pass 4/4 on both Node versions. That is an experimental assessment, not a production pass; no assertion was weakened and no test was edited.
* Production adoption is held because: (1) the candidate includes the CH23 ancestor transforms that I (FB2) authored, so I cannot independently certify that layer; (2) production legacy-save/ruleset routing and migration remain unresolved; (3) the frozen gate is unchanged and the original Node 22 failure remains; (4) the cache has a real memory cost on Windows (Chromium renderer peak RSS median about +18.1 MiB; Node peak RSS maximum +19.1 MiB on Node 26); and (5) call counts are engine/clock-dependent, so instruction-count equivalence must not be claimed.

## Authorship and independence disclosure

I (FB2, lane `fb2-portable-independent-1217`) authored the **CH23 ancestor** portable-simulation corrections (`tools/qa/ch23/rules.cjs`, `tools/qa/ch23/adapter.cjs`), plus CH26 and CH30. I did **not** author CH14, CH28, CH32 or CH33 (Work). Because the candidate includes the CH23 transforms, I do not certify CH23 arithmetic/selection independently; this report independently reproduces the CH32/CH33 behavior and source/evidence claims on Windows and qualifies only what I reproduced. A reviewer independent of CH23 is still required before production adoption.

CH32/CH33 source and published evidence were verified by canonical LF digests, not by assuming the author summary:

* CH32 gold `docs/ch32/careers.json` LF SHA-256 `2349df59951eead89eacc6aa70b50843a665f2152199d06ae0a051d89f7913a9`; CH33 `docs/ch33/cache.cjs` `1e1ec932dddb2b6ec2a4ce1ef457f674cd1e80f782df2d24ecb2617dd4175baf`; `docs/ch33/run.cjs` `0e0e56f2b333177a17fcf36b7dfd31c1f2009c86985946d73052175a9adbe40c`; `docs/ch28/run.cjs` `054199f68d756fe766f1337349eabcfae6dbda7ac02b1ededdcb2b87aca47785`; CH32 math `32b30697c407067d2239cc1db6134b10a183aef96203d2f92b8326b7e86898cb` and adapter `8c1ebbe829ea7c2a80bdeceb3eaf68a30b66c2b52a4342ff791e57dedc2dc688`; CH33 `docs/ch33/runs.json` LF SHA-256 `493ef52fb947471a7598044d2716c83bdb40e8a46be7a05737a6ea874f536497`. All match.
* This Windows checkout has CRLF working-tree bytes (`core.autocrlf=true`), so raw checkout hashes differ from the LF receipts. The runner records both raw and canonical LF hashes and compares canonical LF receipts. CH33's own `docs/ch33/analyze.cjs` validates `runs.json` in a normalized LF copy; CH28/CH32/CH33 local test suites pass there (22/22; `logs/ch32-ch33-tests.log`). Do not mistake Windows CRLF raw hashes for source edits.
* `tests/career-holdout.test.js` is unchanged: LF `742abca313e10fab4176002765be823a78c455075d105b5d35b8ebe657856550`, raw Windows checkout `923189ea2f7ef4c82c4110e7a7f472b53373a510198b5422745d2e3f19e32a33`; `git diff f65e4313 -- src assets index.html tests tools workflows .github` is empty.

## Preregistration and protocol

Claim and preregistration on #65: https://github.com/QuanKing20/Republic/issues/65#issuecomment-7819348477 (posted before any CH35 result). Branch `freebuff/portable-independent-qualification-1217`, base `f65e43133ddf8468802c5e3e154075a0aef0a68e`.

* Original five unchanged: PA/D cautious 520219 Q32, AZ/R chaos 660239 Q32, WI/D grassroots 739391 Q64, CO/R cautious 818341 Q32, GA/D chaos 928621 Q32.
* Independently preregistered holdouts, not used in CH28/CH32/CH33: **H1** FL/R cautious 314159 Q32; **H2** NY/D chaos 271828 Q32; **H3** OH/R grassroots 161803 Q48 (longer, 49 checkpoints).
* Arm A = CH32 portable math with cache limit 0 (counter only); arm B = unchanged CH33 cache (`docs/ch33/cache.cjs`) with 4,096-entry per-function bounded cache per player. No state is shared across players/imports. All other CH28/CH32/CH33 code was reused unchanged.
* Windows x64, Node v26.14.0 (`C:\Program Files\nodejs\node.exe`) and Node v22.24.0, Playwright 1.65.2, Chromium `160.0.8195.19` (offline `file://` page, fresh context per run). The authored CH33 evidence used Linux Node 24.24.0, Playwright 1.62.1, Chromium 158; this is a different runtime/engine qualification, not a rerun of the author host.
* Node 26: 4 trials per career in balanced ABBA/BAAB order (2 A, 2 B), 32 trials. Node 22: 2 trials per career in balanced AB/BA order (1 A, 1 B), 16 trials. Every trial runs Node direct, Chromium direct, Chromium import of Node Q16 (toBrowser Q17–19) and Node import of Chromium Q16 (toNode Q17–19). Node precedes Chromium within each trial.
* Reference save bytes were written outside Git per job and every direct/imported save in every arm/runtime/host was compared with `Buffer.equals`; original five were additionally checked against CH32 gold for every field. Holdouts were checked for exact equality across arms, runtimes and hosts. Timings are descriptive on the shared Windows desktop; the user's other Chrome processes were running and were not controlled. No downloads, no production source/save/test/workflow edits, no merge.

## Parity results

All 48 trials passed every assertion.

| Career / seed | Q | Kind | Direct checkpoints per host | Result |
|---|---:|---|---:|---|
| PA/D cautious 520219 | 32 | original | 33 | 33/33 exact; CH32 gold match |
| AZ/R chaos 660239 | 32 | original | 33 | 33/33 exact; CH32 gold match |
| WI/D grassroots 739391 | 64 | original | 65 | 65/65 exact; CH32 gold match |
| CO/R cautious 818341 | 32 | original holdout | 33 | 33/33 exact; CH32 gold match |
| GA/D chaos 928621 | 32 | original holdout | 33 | 33/33 exact; CH32 gold match |
| H1 FL/R cautious 314159 | 32 | CH35 holdout | 33 | 33/33 exact across A/B, Node 26/22, Chromium |
| H2 NY/D chaos 271828 | 32 | CH35 holdout | 33 | 33/33 exact across A/B, Node 26/22, Chromium |
| H3 OH/R grassroots 161803 | 48 | CH35 holdout | 49 | 49/49 exact across A/B, Node 26/22, Chromium |

* 312 distinct career-quarters per host across 8 jobs; 48 trials × 2 hosts × 312 = 29,952 direct host-checkpoint observations. Per trial 2 × 312 direct + 8 resumed = 632 exact save-buffer comparisons; 48 × 632 = 30,336.
* Every trial also checked exact Q16 bidirectional import and Q17–Q19 continuation against both uninterrupted hosts and the CH32 directional records (48 × 8 = 384 continuation observations).
* Cache A stats had zero hits/evictions/peak; cache B peak ≤ 4,096 per function, evictions rounded to whole-table clears of 4,096. Node A/B call counts were identical within each runtime; browser counts vary by startup clock/engine (below) while saves stay identical.
* No cache state carried into a fresh imported player; errors/zero were not cached (cache unit tests).

## Performance and memory (Windows, descriptive)

Pooled over all 8 careers; step medians/p95 in ms, total step sum (per arm) in ms; RSS is OS peak working set: for Node the `node.exe` process, for Chromium the largest renderer process after excluding `--top-chrome-webui` (from CDP `SystemInfo.getProcessInfo`); heap is maximum sampled post-checkpoint JS heap. Values include harness allocations and GC variability.

| Runtime | Host | Arm | Quarters | Step median / p95 | Step mean | Step sum | Save median | RSS median / max MiB | Heap median / max MiB |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| Node 26 | Node | A | 608 | 96.57 / 354.82 | 131.66 | 80,050.58 | 13.03 | 331.9 / 400.7 | 168.5 / 217.5 |
| Node 26 | Node | B | 608 | 71.50 / 151.65 | 79.78 | 48,506.24 | 12.81 | 327.5 / 419.8 | 172.1 / 217.9 |
| Node 26 | Chromium 160 | A | 608 | 53.75 / 182.10 | 71.56 | 43,505.70 | 11.65 | 306.6 / 345.5 | 73.9 / 91.5 |
| Node 26 | Chromium 160 | B | 608 | 40.00 / 76.00 | 44.32 | 26,946.40 | 11.50 | 324.7 / 343.3 | 69.9 / 89.4 |
| Node 22 | Node | A | 304 | 174.01 / 674.42 | 244.19 | 74,232.67 | 17.69 | 278.7 / 342.6 | 167.3 / 214.4 |
| Node 22 | Node | B | 304 | 114.52 / 247.66 | 130.21 | 39,582.43 | 17.36 | 285.0 / 349.2 | 163.0 / 211.1 |
| Node 22 | Chromium 160 | A | 304 | 54.35 / 191.40 | 71.66 | 21,784.00 | 11.80 | 304.2 / 342.8 | 70.7 / 91.2 |
| Node 22 | Chromium 160 | B | 304 | 39.80 / 77.40 | 43.94 | 13,358.00 | 11.40 | 322.3 / 343.0 | 71.6 / 86.3 |

Per-career pooled step median / mean reduction (B vs A, negative = faster):

| Career | Node 26 Node | Node 26 Chrome | Node 22 Node | Node 22 Chrome |
|---|---:|---:|---:|---:|
| PA | -58.6% / -55.7% | -59.5% / -56.0% | -68.2% / -62.5% | -57.8% / -54.1% |
| AZ | -16.6% / -26.4% | -15.1% / -23.8% | -24.6% / -34.1% | -25.2% / -30.1% |
| WI | -26.4% / -36.1% | -20.5% / -32.8% | -34.9% / -43.1% | -24.7% / -32.6% |
| CO | -31.1% / -36.8% | -28.7% / -36.8% | -35.6% / -44.3% | -30.5% / -37.0% |
| GA | -21.8% / -33.8% | -21.1% / -33.3% | -26.3% / -41.3% | -22.8% / -36.9% |
| H1 | -20.3% / -31.5% | -19.3% / -32.6% | -22.8% / -36.4% | -15.0% / -30.2% |
| H2 | -34.1% / -43.8% | -32.7% / -42.4% | -42.9% / -52.5% | -31.9% / -44.2% |
| H3 | -28.7% / -41.0% | -31.2% / -39.6% | -37.8% / -48.2% | -28.5% / -39.9% |

Memory is a real tradeoff: pooled Node 26 Chromium RSS median rose 18.1 MiB (306.6→324.7) and max fell 2.2 MiB; Node 26 Node RSS median fell 4.4 MiB but max rose 19.1 MiB (400.7→419.8, Wisconsin arm B); Node 22 Chromium median rose 18.1 MiB. JS heap was near neutral (Node 26 Node median +3.6 MiB; Chromium median -4.0 MiB). Cache stores up to 28,672 live numeric entries per player (not a byte ceiling): total Node 26 calls 23,541,666, hits 17,064,018 (72.5%), evicted entries 6,242,304. Do not infer cache bytes directly from RSS.

## Arizona regression investigation

CH33 reported Linux Arizona medians regressed 5.5% Node / 1.8% Chromium and a second Node pair 14.21 s cached vs 13.59 s uncached. On Windows, in balanced pairs with the same host and exact saves:

* Node 26: A medians 82.54 / 87.34 ms vs B 71.62 / 68.77 ms (pooled step median -16.6%, mean -26.4%); Chromium A 46.40 / 47.15 vs B 39.70 / 40.05 ms (-15.1% median, -23.8% mean).
* Node 22: A median 150.76 ms vs B 113.71 ms (-24.6% median, -34.1% mean); Chromium A 54.35 vs B 39.80 (-25.2% / -30.1%).
* All four Node 26 trials, two Node 22 trials, per-quarter diagnostics and direct/import diagnostics had identical save hashes and streams. Per-quarter diagnostics (`logs/az-career-*.json`) show every Q0–Q32 hash identical across arms.
* Arizona has the lowest aggregate cache hit rate of the eight careers (Node 26: 850,165 calls, 525,558 hits = 61.8%; sin 459,394 / 700,287; 237,568 sin entries evicted = 58 table clears per trial), versus PA 82.5% and WI 69.7%. Even with that pressure, recomputation of fixed-point sine is expensive enough that cache B wins. Candidate explanations for CH33's Linux regression are shared-host timing drift and ordering/variance in that author benchmark (CH33 used Linux Node 24.24 + Chromium 158 and two concurrent lanes), not a Windows-observed regression. We did not rerun Linux Node 24, so this is "not reproduced on Windows", not "disproved".
* Suggested next isolation if pursuing policy: sine-only cache and smaller tables on an idle host, with more repetitions; no production cache policy is chosen here.

## Wisconsin call-count observation and engine/clock sensitivity

The CH33 observation reproduces and is explained as call-count variation without state variation, not an identical-instruction guarantee:

* Timed Wisconsin Chromium cached trials made sin calls 1,872,421 / 1,873,020 / 1,872,422 (range 599); every extra call was a cache hit (misses constant at 494,723). Uncached trial calls were 1,872,422 / 1,872,421 / 1,872,421 (range 1). Node sin calls were constant at 1,870,643 (cached misses 494,723). All direct and continuation save traces were identical.
* Unchanged CH33 startup probes (`docs/ch33/startup.cjs`) on Windows Chromium gave 74,422 / 74,422 / 74,424 / 74,421 sin calls with identical Q0 digests (CH33 reported 74,423 / 74,422 / 74,421 / 74,422); the cache is installed before page scripts in Chromium, so menu rendering is counted there, unlike the Node preload path where installation follows script load.
* Isolated NGD clock diagnostic on Node 22 and 26: 256 `Date.now` inputs produce 20–23 sine calls (54 cases of 20, 134 of 21, 62 of 22, 6 of 23), exactly matching CH33's menu distribution. `menu.js` runs `NGD()` at load with `Date.now`; it affects menu rendering/appearance, not the seeded career.
* Call sites at PA Q23 show another unavoidable source: Node 22 vs Node 26 have identical saved bytes/hashes but Node 22 makes +2,200 log10 calls (`contest.js:95` `pScore`) and +4,400 sine calls (`politics.js:14` `hn` and `art.js:44` `hs`). Counts vary with V8/engine observer/sort paths, not game state. Do not use call/hit totals as a state-equivalence invariant across engines.

## Frozen gate assessment

* Gate files unchanged: LF `742abca3…`, historical Windows raw `923189ea…`; `protectedDiff` empty. No assertion in `tests/career-holdout.test.js` was modified or weakened.
* Original game, unchanged gate: Node 22 exits 1 with 3 pass / 1 fail at the CH23 baseline assertion `passive and noisy play is not ejected from every office (1 of 5 hold one)` (log `logs/gate-original-node22.log`); Node 26 exits 0 with 4 pass / 0 fail (`logs/gate-original-node26.log`).
* Separate experimental candidate assessment (not production): `docs/ch35/gate.cjs` preloads the QA-only CH23+CH32 adapter and runs the same unchanged gate; both Node 22 and Node 26 pass 4/4 (logs `logs/gate-experimental-node22.log`, `...26.log`). Node 22 experimental run took 96.6 s; this is slower, not a production result. The adapter is not wired into production, does not change `tests/`, and CH23 is my own ancestor work; this is only a bounded compatibility observation, not a production gate pass.

## Reproduce

Use a fresh output directory and temporary reference directory; requires the existing repository Playwright dependency (`NODE_PATH=D:/Documents/Republic/Graphics-QA-Dependencies/node_modules`) and Chromium path.

```sh
export NODE_PATH=D:/Documents/Republic/Graphics-QA-Dependencies/node_modules
export CHROME=C:/Users/dquan/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe
node docs/ch35/batch.cjs "C:/Program Files/nodejs/node.exe" <fresh-node26-out> <fresh-ref-dir> 4
node docs/ch35/batch.cjs "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe" <fresh-node22-out> <same-ref-dir> 2
node docs/ch35/analyze.cjs
node docs/ch35/diagnostics.cjs
node docs/ch35/gate.cjs
node --test docs/ch35/check.cjs
```

`analyze.cjs` expects `docs/ch35/raw/node26` and `docs/ch35/raw/node22`; for a fresh replay point it at the output directories or copy them into place. `check.cjs` validates the published raw receipts and negative controls. `diagnostics.cjs` reruns menu, call-site, Wisconsin startup and Arizona per-quarter diagnostics; it assumes the preregistered eight jobs and existing raw trials. On a CRLF Windows checkout, canonical LF receipts are compared; LF copies pass CH33's analyzer and the CH28/CH32/CH33 tests (see `logs/`). Author raw evidence was not altered.

## Raw evidence

* `docs/ch35/results.json` — validated summary, per-career pooled performance/memory/cache metrics, identity, diagnostics and gate references.
* `docs/ch35/raw/node26/` (32 trial JSONs + `_batch.json`), `docs/ch35/raw/node22/` (16 trial JSONs + `_batch.json`) — raw samples, traces, hashes, RNG/observations, cache stats, memory receipts.
* `docs/ch35/diagnostics.json`, `logs/az-career-*.json`, `logs/menu.json`, `logs/call-sites.json`, `logs/ch33-startup.log` — targeted diagnostics.
* `docs/ch35/gate.json`, `logs/gate-*.log` — unchanged frozen gate logs and experimental-adapter runs.
* `docs/ch35/logs/ch33-analyze.log` — CH33 author evidence validated in canonical LF copy.

## Limits

* Independent of CH32/CH33 work but **not** of CH23: FB2 authored CH23 transforms; CH23 arithmetic/selection is not independently certified here. CH32's external high-precision mpmath reference was not rerun in this pass; this qualification is empirical parity/performance/memory on Windows.
* Only eight natural careers (five original + three preregistered), 48 trials, Windows x64, Node 22.24.0 / 26.14.0, Playwright 1.65.2 / Chromium 160.0.8195.19; no interactive UI, storage, mobile, other engines, or multi-year/migration stress. Timings are descriptive, with user desktop Chrome processes active; memory is process peak/heap sample, not allocation attribution.
* Optional native V7/V8 S2 evidence was not measured; this experiment is not a native packaged build comparison. No production migration or frozen-gate acceptance is claimed.
