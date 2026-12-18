# CH44 — Portable simulation cost reduction and evidence-pin diagnosis

**Recommendation: keep production on hold and reject candidate O for adoption.** The bounded pilot shows the opt-in portable runtime P is still much slower and heavier than legacy L (mean step +72% to +111% across the six pilot cells). The bounded candidate O preserved exact parity and continuation, improved the cache hit rate, and reduced exact-math work per miss, but it was **slower than P in every pilot cell** (+3.2% to +15.9% step mean; +1.2% to +12.8% median) and did not reduce memory. Do not enable or merge it. Keep the CH38/CH32/CH33 opt-in reference only; use the diagnosis below to choose the next experiment.

Separately, the two inherited executive evidence test failures were reproduced, diagnosed as a stale `src/menu.js` pin after the CHAMBER 09 menu change, and fixed by genuinely rerunning both existing evidence generators unchanged in a separate isolated commit (`d2e7c9a08`): 22/22 tests now pass without changing expected hashes or tests.

## Scope and integrity

- Branch `freebuff/portable-cost-and-provenance-1217`, base `5a273e2bc0b168b17258a77786e16acdca7f90d5` (#323 released head); owner `fb2-portable-cost-and-provenance-1217`.
- All CH44 work is new files under `docs/ch44/`. No production, save, test, workflow, package, ZIP, or prior CH32/CH33/CH35/CH38 evidence edits.
- Separate isolated commit `d2e7c9a0848ca09e53bb5f05eb7073d93b277342` refreshed `QA/screenshots/art-executive-optin/evidence.json`, `resilience.json` and `matrix-pres-TX.png` only by rerunning the two existing generators; no test or expected hash was edited.
- Preregistration/claim: https://github.com/QuanKing20/Republic/issues/65#issuecomment-7825221313

## Bounded pruning of the cost (profiling, PA+AZ Node only)

Instrumented P pass (`docs/ch44/probe.cjs`, raw `probe.json`), one career per state, Node v26.14.0. Per-call timing overhead is included in component times, so the game remainder is approximate.

|Career Q32|Step total|CH23 power|CH32 math (hit + miss)|Choice|Router save (33 saves)|SaveText+router|
|---|---:|---:|---:|---:|---:|---:|
|PA|4,036.1 ms|175.7 ms / 176,193 calls|1,171.7 ms (74.2 + 1,097.5)|0.8 ms / 2 calls|424.2 ms|888.9 ms|
|AZ|3,320.8 ms|243.2 ms / 257,740 calls|984.8 ms (22.1 + 962.7)|0.3 ms / 2 calls|389.3 ms|807.8 ms|

- **BigInt math misses dominate the portable surcharge.** PA sin: 1,950,810 calls, 1,650,229 hits, 300,581 misses, 73 whole-table clears; misses cost 831.9 ms vs 72.5 ms for hits. Exp/log/log10/tanh/sqrt misses add ~265 ms. Cache hits are cheap; nearly all math time is exact 224-bit recomputation on misses.
- **CH23 power** costs ~0.18–0.24 s per career; **choice/SHA-256 is negligible** (2 calls, <1 ms).
- **Router saves are not negligible in the save path.** Median `router.save` is 10.2 ms (PA P Node) vs 0.015 ms for legacy pass-through, and median full serialization is 22.6 ms P vs 12.8 ms L. On a real Q16 save (PA 2,200,787 B → envelope 2,461,520 B, +11.8%), microbench medians: `router.open` 13.16 ms, `router.save` 13.58 ms, `JSON.parse(payload)` 5.09 ms, `JSON.parse(envelope)` 5.58 ms, `JSON.stringify(envelope)` 4.63 ms. `router.open` parses payload once for validation and the game loader parses it again; `router.save` parses payload for validation and then re-encodes/escapes the whole payload into the envelope.
- **Game remainder** (step minus instrumented components): PA ~2.69 s, AZ ~2.09 s, including instrumentation overhead and native math/game work. The portable surcharge is mainly exact arithmetic, the per-call cache wrapper, and envelope serialization — not the seeded choice logic.

## Candidate experiments

All candidate code lives in `docs/ch44/`, never in production. Controls (`controls.cjs` → `controls.json`): 28,207 CH32-vs-candidate math differential comparisons, 0 failures; 30,000 cache samples matched; 45,000 CH23 power comparisons incl. `-0`/throws matched; 119 router differential comparisons matched on valid and adversarial payloads.

1. **`math-opt.cjs` (kept in O):** same 224-bit constants, guards, series truncation, rounding and return values as `tools/qa/ch32/math.cjs`; precomputes exact BigInt divisors/powers of two and uses Number-indexed series loops. Microbench: sin ~5–20% faster, exp ~10–20%, tanh ~10–20%, log mixed, sqrt neutral. No precision change.
2. **`cache-opt.cjs` (kept in O):** same 4096-entry bound and values; single `Map.get` hit check and FIFO delete-oldest instead of whole-table clear. Across pooled pilot receipts, sin hit rate rose 77.5% → 79.9% (Node and Chromium) and sin evictions fell 13.4%; total hits rose ~162k per host.
3. **`power-opt.cjs` (kept in O):** bounded 4096-entry nested-Map memoization of the unchanged CH23 `power()`; fast-path/exceptions bypass/cache correctly. Pooled pilot: 338,420 hits of 837,648 cache-eligible calls (40.4%; 27.2% of all calls), bounded size 4096.
4. **`router-opt.cjs` (rejected, not used by O):** manual quote/backslash escaping that reproduces exact envelope bytes was much slower than V8 `JSON.stringify` on multi-MB payloads (median 53.25 ms vs 11.30 ms for the original router save; `JSON.stringify` alone 5.59 ms). O therefore uses the unchanged CH38 router; envelope bytes and all fail-closed/legacy controls remain identical.

### Pilot results (bounded, descriptive)

36 balanced trials: PA D cautious 520219 Q32 and AZ R chaos 660239 Q32 (existing CH32/CH35/CH38 oracles) plus fresh holdout **H44 TX D statesman 440417 Q24** (not in prior panels). Per career/host sequence `L,P,O,O,P,L` (ABBA for P vs O, bracketing L), Node v26.14.0 then offline Chromium 160.0.8195.19, 2 runs per arm/cell. Detailed data: `results.json`, raw receipts `raw/node/` + `raw/chrome/`, batch log `batch.log`.

|Host/Job|Arm|Step median / p95 / mean (ms)|Serialize median|Router save median|Heap median MiB|RSS median MiB|
|---|---|---:|---:|---:|---:|---:|
|Node PA|L|46.8 / 105.9 / 52.7|12.80|0.015|160.8|311.8|
|Node PA|P|80.9 / 163.4 / 90.8|22.65|10.23|213.4|369.8|
|Node PA|O|91.2 / 182.1 / 101.2|24.88|10.88|206.1|379.0|
|Node AZ|L|39.4 / 73.1 / 41.9|11.97|0.014|185.6|340.1|
|Node AZ|P|72.8 / 118.5 / 79.6|22.18|9.96|205.5|369.7|
|Node AZ|O|78.7 / 131.4 / 86.9|23.37|10.36|203.9|373.8|
|Node H44|L|43.0 / 86.6 / 47.8|9.37|0.012|144.4|291.4|
|Node H44|P|83.5 / 155.7 / 90.7|19.44|9.11|196.7|355.2|
|Node H44|O|84.5 / 159.5 / 95.9|18.28|8.55|203.8|360.2|
|Chromium PA|L|20.7 / 47.5 / 24.8|10.60|0|43.0|304.1|
|Chromium PA|P|40.5 / 84.1 / 48.0|19.90|9.20|68.2|337.4|
|Chromium PA|O|45.4 / 104.1 / 55.6|19.90|9.30|86.3|341.3|
|Chromium AZ|L|22.2 / 34.0 / 22.1|10.30|0|45.4|315.0|
|Chromium AZ|P|40.4 / 67.0 / 44.0|19.00|8.60|72.7|345.7|
|Chromium AZ|O|43.9 / 71.1 / 48.8|19.70|8.90|78.0|361.7|
|Chromium H44|L|21.0 / 48.6 / 24.8|7.70|0|33.6|277.1|
|Chromium H44|P|45.3 / 99.2 / 52.4|16.10|8.30|75.8|336.0|
|Chromium H44|O|46.1 / 87.9 / 54.1|15.10|7.40|67.7|340.3|

|Host/Job|O vs P step median / mean|O vs P heap / RSS|P vs L step mean|O vs L step mean|
|---|---:|---:|---:|---:|
|Node PA|+12.8% / +11.4%|−3.4% / +2.5%|+72.3%|+92.0%|
|Node AZ|+8.2% / +9.2%|−0.8% / +1.1%|+90.0%|+107.5%|
|Node H44|+1.2% / +5.7%|+3.6% / +1.4%|+89.8%|+100.7%|
|Chromium PA|+12.1% / +15.9%|+26.4% / +1.2%|+93.7%|+124.5%|
|Chromium AZ|+8.7% / +11.0%|+7.3% / +4.6%|+98.7%|+120.5%|
|Chromium H44|+1.8% / +3.2%|−10.7% / +1.3%|+111.2%|+118.0%|

**Outcome:** O is slower than P in every cell (+3.2% to +15.9% mean step) and has slightly higher or mixed memory despite more cache hits and bit-identical math. The likely cause is FIFO eviction doing a Map iterator and delete on every miss (hundreds of thousands of events), which outweighs the extra hit savings and math micro-optimizations; the power cache adds lookup overhead and memory. O is rejected for adoption. A future bounded experiment can test single-`Map.get` + batch/half eviction (or CH33 clear with single get) and drop/guard the power cache; do not repeat the full 48-trial matrix until such a pilot shows a real gain over P.

### Exactness evidence

- 36/36 trials passed; every receipt was validated against its declared oracle:
  - L: published CH38 Node 26 legacy traces for PA/AZ (direct and same-host continuation) and fresh per-host baselines for H44; Q0 default saves are plain v11 `{app:"republic",v:11,G,R}`.
  - P and O: CH32 gold rows + CH35 arm-B traces for PA/AZ (direct + Q16→Q19 continuation), exact cross-host reference for H44, both hosts equal; all 1,092 direct checkpoints and 144 continuation observations matched by exact byte length, SHA-256, both RNG streams, office, change and election observations.
  - Every receipt has 14 CH23-transformed sources; receipt continuations equal direct Q16–Q19 slices; protected diff empty.
- `node --test docs/ch44/check.cjs`: 5/5 pass (including 5 negative receipt mutations rejected).

## Inherited executive evidence pin failures (separate diagnosis)

**Baseline reproduced on `5a273e2b`:** `node --test tests/executive-optin.test.js tests/executive-optin-resilience.test.js` → 22 tests, 20 pass, **2 fail**. Both failures are the same pin:

- `tests/executive-optin.test.js:64` and `tests/executive-optin-resilience.test.js:47`: `source.menu` expected git blob `f377f176f4c9e1206aa18ba0d63d24ef62f149a5`, actual `cf7a56bdec857bf7676827ad7040f4100f76d4a5`.

**Cause:** both `QA/screenshots/art-executive-optin/evidence.json` and `resilience.json` were generated at `2026-12-15T14:14Z` on head `80afdf30a` and refreshed in `fa308975f` (14:27Z). Their `src/menu.js` blob `f377f176` matched that tree. Commit `d38071776` (CHAMBER 09, 2026-12-16T13:43Z) changed `src/menu.js` by 3 lines (`snap()` records `prev: LT`; `restore()` skips restoring `main.view`/window scroll when the tab changed) and became the current blob `cf7a56bd`. The other six pinned source blobs still match. The failures are a **stale evidence pin**, not a code or test defect; expected hashes and tests were not rewritten.

**Genuine fresh evidence (isolated commit `d2e7c9a08`):** both existing generators were rerun unchanged on the current tree with existing repository Playwright/Chromium: `node tools/qa/art-director/integration-optin.js` exit 0 (`rejects: []`, `errors: []`) and `node tools/qa/art-director/optin-resilience.js` exit 0 (`rejects: []`, `errors: []`). They regenerated `evidence.json` and `resilience.json` (both pin `cf7a56bd`, `head: 14231b8232ef9d26f675a364f2d545438f1dab97`, the claim marker with the base tree) and one capture `matrix-pres-TX.png`; other captures were byte-identical. After the separate commit: **22/22 pass, 0 fail**. Raw generator log: `evidence-generation.log`; machine-readable diagnosis: `evidence-pin-diagnosis.json`. No source, test, expected hash, or prior unrelated evidence changed.

## Limits

- Bounded pilot only: PA/AZ plus one fresh holdout H44, Node v26.14.0 and Chromium 160.0.8195.19 on one shared Windows x64 host; Node 22, Linux, other engines, interactive UI/storage/IndexedDB, mobile and long-run stress were not measured. Timings are descriptive and sequential, not an independent benchmark; heap/RSS are process peak/renderer peak measurements, not allocation attribution.
- The profiling pass adds per-call timing overhead; attribution time is approximate, but call/miss/clear counts are exact.
- O kept CH32/CH23 math/rule semantics and CH38 router exactly; no precision, seed, rule or production change. O is rejected because it did not improve step time or memory.
- Evidence rerun refreshed only the Executive opt-in evidence/captures; hosted CI at the new commits was not run here. The inherited frozen `tests/career-holdout.test.js:43` Node 22 failure is separate and untouched.

## Reproduce

```sh
export NODE_PATH=D:/Documents/Republic/Graphics-QA-Dependencies/node_modules
export CHROME=C:/Users/dquan/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe
node docs/ch44/controls.cjs > docs/ch44/controls.json
node docs/ch44/probe.cjs > docs/ch44/probe.json
node docs/ch44/run.cjs batch
node docs/ch44/analyze.cjs
node --test docs/ch44/check.cjs
node --test tests/executive-optin.test.js tests/executive-optin-resilience.test.js
# Evidence refresh (writes QA/screenshots/art-executive-optin files):
node tools/qa/art-director/integration-optin.js
node tools/qa/art-director/optin-resilience.js
```

`run.cjs batch` recreates `docs/ch44/raw/{node,chrome}/` (36 receipts + `_batch.json`) and removes its temporary reference directory. `analyze.cjs` checks current source identity and protected paths; a dirty protected file fails validation. `probe.json` is the raw profiling receipt; `bench.cjs`/`micro.cjs` are the exploratory microbenchmarks referenced above.
