# CH62 — deterministic performance isolation

**Assignment:** Republic #65 comment `7846440324`, Freebuff 2 CH62.  
**Branch:** `freebuff/chamber-portable-performance-1218`  
**Exact base:** `2d1406899aa97b9801c463e995545f20f102e48d` (#346, CH60)  
**Owner:** `fb2-chamber-portable-performance-1218`  
**Production base preserved:** `f6e3bb8d64098a07c463a36106e19dc60b63e0dd` (#329), `src/` tree `d3a92a4b0d84630bd1d81037a2a49362a0e60d4c`  
**Status:** draft evidence only; **no production merge, no default activation**.

## What was tested

- **CT reference (`ch60-ct-1`)**: read directly from unchanged `docs/ch60/candidate/ct`. It remains the exact cross-host reference.
- **Optimized candidate (`ch62-opt-1`)**: built only under `docs/ch62/candidate/opt`. It keeps the exact CH60 transforms and adds:
  1. bounded exact-key Map caches in `runtime/opt-cache.cjs` for exp/log/log10/sin/cos/sqrt/tanh and nested power (`(y -> x) Map`), with fixed capacities and bounded eviction;
  2. an exact-guarded 128-bit fixed-point sine fast path in `runtime/fast-sin.cjs` for `2^-28 <= |x| <= 2^60`, with guard `1n << 64n` against a double-rounding boundary and unmodified CH32 224-bit trig fallback.
- No tolerance, approximate comparison, global `Math` patch, seed edit, gate weakening, or production activation. Protected `src/`, `index.html`, `tests/`, `QA/`, `tools/`, `.github/`, `package.json`, `docs/ch49/` and `docs/ch60/` files are unchanged from the base.

Preregistration is in `docs/ch62/PREREGISTRATION.md` (untouched; holdouts P62-1 `networker/NC/D/620101/32q`, P62-2 `legislator/OH/R/620203/32q`, long L62-1 `climber/OR/D/620307/128q`). The only harness deviation is in `desktop.cjs`: the actual UI journey dismisses pending "first law" moment dialogs before clicking Save/Load, so the Node reference records the pre-dismiss q16 hash and after-dismiss q16/q17+ hashes. This does not change candidate code or candidate values.

## Author results

### 1. Controls and exactness

- `node docs/ch62/controls.cjs` — **9 checks, 0 failures** (`docs/ch62/raw/controls.json`): protected paths, #329 manifest, opt build/runtime hashes, CT unchanged, no global Math mutation, opt legacy parity over 9 quarters, route rejection, exact math grid (1500 sine inputs; 600 each for exp/log/log10/sqrt/tanh/cos/power), isolated wrapper.
- Direct matrix (`docs/ch62/raw/direct-matrix.json`): **30/30 comparisons exact, 0 failures**. This includes 18 CT-reference comparisons (opt vs preserved CH60 CT receipts for N60-1..4, plus opt vs fresh CT for P62-1/P62-2, each on Node 26.14.0, Node 22.24.0 and Playwright Chromium 159.0.8154.6) and 12 opt cross-host comparisons (Node 26 vs Node 22 and Node 26 vs Chromium for each job). Political structural checks all pass on all 18 job/host runs.
- Continuation (`docs/ch62/raw/resume-matrix.json`): **12/12 cross-host resumes exact**, 0 failures; 6 producers match direct q16; all saved documents have top keys `G,R,app,v` and no brain fields. P62-1/P62-2 opt Node 26→22, Node 22→26, Node 22→Chromium, Chromium→Node 26, Chromium→Node 22 and Node 26→Chromium all match from q16 through q19.
- Desktop actual Chromium (`docs/ch62/raw/desktop/ui.json`): candidate import/autosave/export/reload/continue flow pass; **10/10** negative route/version/seed/schema controls reject with active career unchanged; production legacy page vs candidate no-query page parity pass (slot raw/text, autosave, export text/suggested, reload, q16 import, legacy route state); reference q16/q17/q18/q19 match direct run; zero app errors.
- Long career L62-1 128q (`docs/ch62/raw/long-career.json`): **4/4 exact** comparisons (`opt-node26-vs-ct-node26`, `opt-node22-vs-ct-node22`, `opt-node26-vs-opt-node22`, `ct-node26-vs-ct-node22`), 0 failures. Peak RSS: CT Node 26 522,164 KB; opt Node 26 592,676 KB; CT Node 22 558,184 KB; opt Node 22 679,028 KB. Every cache peak was within its fixed capacity (max 131,072 entries); no unbounded cache.
- Original and candidate gates (`docs/ch62/raw/gates.json`): **12/12 pass**. Original frozen gate on Node 26 passes; original frozen gate on Node 22 reproduces the inherited production holdout failure (expected exit 1, reason observed) while candidate-opt frozen passes on both Node 26 and Node 22; budget and provenance gates pass for both original and candidate on both runtimes.

### 2. Paired benchmark (B62-1 and B62-2, Node 26.14.0, fresh processes)

Design: 1 excluded warm-up per arm/job, 3 paired rounds × 2 mirrored sweeps = 6 samples per arm/job; arms `legacy,ct,opt`; raw runs are under `docs/ch62/raw/bench/runs/` and warm-ups under `docs/ch62/raw/bench/warmup/`. **Correction (CH62-R1):** the original `docs/ch62/raw/bench-summary.json` receipt is retained unchanged but has `jobs: {}`; corrected independent recomputation is in `docs/ch62/raw/bench-summary.v2.json` (schema `ch62-bench/2`, 36 raw sources, populated jobs, finite ratios). The table ratios below come from that v2 report; `aggregate-recompute.test.cjs` covers missing arms/jobs, missing/non-finite metrics, duplicate samples and invalid denominators.

| Job | Arm | stepsMs median | stepsMs p95 | totalMs median | totalMs p95 | autosaveMs median | peak RSS median KB | peak RSS p95 KB | steps ratio vs legacy | total ratio vs legacy |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| B62-1 | legacy | 1590.0 | 1758.3 | 1944.8 | 2103.9 | 192.8 | 186598 | 187796 | 1.0000 | 1.0000 |
| B62-1 | ct | 5122.9 | 5336.0 | 5907.8 | 6126.2 | 227.4 | 221696 | 224188 | 3.2219 | 3.0378 |
| B62-1 | opt | 3027.1 | 3084.6 | 3503.2 | 3539.0 | 227.3 | 241964 | 247816 | 1.9038 | 1.8013 |
| B62-2 | legacy | 1551.5 | 1658.5 | 1907.4 | 2039.0 | 213.8 | 186932 | 187784 | 1.0000 | 1.0000 |
| B62-2 | ct | 4914.0 | 4976.8 | 5614.0 | 5660.9 | 222.2 | 217776 | 227756 | 3.1672 | 2.9433 |
| B62-2 | opt | 3051.3 | 3346.2 | 3502.1 | 3776.8 | 221.9 | 243758 | 250064 | 1.9667 | 1.8361 |

Raw paired samples (6 per arm/job; mirrored sweep order; all raw receipts under `docs/ch62/raw/bench/runs/`):

| Job | Arm | stepsMs samples | totalMs samples | autosaveMs samples |
|---|---|---|---|---|
| B62-1 | legacy | 1551.6, 1584.1, 1628.9, 1596.0, 1544.6, 1758.3 | 1907.3, 1954.9, 2010.1, 1934.6, 1889.0, 2103.9 | 191.5, 224.7, 205.0, 185.4, 194.1, 181.0 |
| B62-1 | ct | 5122.3, 5097.3, 5123.5, 5336.0, 5255.0, 5078.5 | 5893.4, 5888.8, 5922.3, 6126.2, 6055.9, 5881.3 | 222.8, 217.1, 242.2, 227.4, 227.5, 246.0 |
| B62-1 | opt | 3078.2, 2957.4, 3047.3, 3007.0, 2988.1, 3084.6 | 3536.2, 3469.4, 3519.9, 3486.4, 3466.5, 3539.0 | 221.4, 273.6, 223.0, 231.6, 238.1, 216.6 |
| B62-2 | legacy | 1457.6, 1543.1, 1573.4, 1559.9, 1658.5, 1469.1 | 1840.3, 1924.1, 1954.8, 1890.6, 2039.0, 1801.5 | 220.2, 230.4, 207.4, 187.9, 228.4, 198.6 |
| B62-2 | ct | 4976.8, 4902.6, 4967.6, 4901.0, 4925.4, 4561.7 | 5660.9, 5622.1, 5648.9, 5548.3, 5605.9, 5201.1 | 227.6, 224.5, 229.0, 219.9, 215.2, 212.7 |
| B62-2 | opt | 3207.3, 3040.8, 3346.2, 2923.8, 3000.6, 3061.9 | 3677.2, 3485.0, 3776.8, 3355.3, 3446.6, 3519.2 | 240.2, 227.6, 212.4, 215.9, 216.1, 242.6 |


**Benchmark result: performance target NOT met.** On B62-1, opt steps median 3027.1 ms is 1.9038× legacy (+90.4%; limit +10%), and total 3503.2 ms is 1.8013× (+80.1%). On B62-2, opt steps median 3051.3 ms is 1.9667× legacy (+96.7%), and total 3502.1 ms is 1.8361× (+83.6%). CT reproduces the CH60 regression: 3.2219× legacy on B62-1 (+222.2%) and 3.1672× on B62-2 (+216.7%). Opt reduces steps versus CT by 40.9% on B62-1 and 37.9% on B62-2, but remains about 1.9–2.0× legacy. Opt peak RSS median is 241964/243758 KB versus legacy 186598/186932 KB and CT 221696/217776 KB. All runs had 0 errors and opt final plain hashes equal CT (B62-1 `f9562216be739f239f564efaf58e7b5a2d5ee96e722a1660c809874b215fab71`; B62-2 `04aac348290aee8389810a7c3adcaefb0b6571b6b6a3eac7f38ec137ba27a487`). The <=10% step regression target is not attainable with the preregistered exact bounded-cache/fixed-point-sine candidate: stop honestly, report failure, and do not activate or merge.

### 3. CPU profile (`docs/ch62/raw/profile-summary.json`, B62-1, excluded from benchmark)

Total sampled self time: legacy 2,104.76 ms; CT 6,292.49 ms; opt 3,826.60 ms. CT's top self sites are `trig@util.js:390` (16.13%), `mul@util.js:376` (14.83%) and `twoProd@util.js:37` (8.31%). Opt reduces total sampled self time by about 39% versus CT, while `CH62_MATH` dispatch (7.50%), fixed-point `fast@util.js:529` (7.36%), `twoProd` (5.60%) and portable `rPower` (3.14%) remain the dominant costs. This confirms that bounded caching and exact sine help, but exact portable math still costs materially more than legacy native math.

### 4. Rejected variants

- Keyed SHA selection/caching (CH60 P-style): changes selection semantics and remains far above target; rejected.
- CH33 4,096-entry clear-on-full Map cache: loses locality; insufficient capacity.
- CH33 cache alone in CT: would redefine the arm and remains too slow.
- Fixed `Float64Array` open-addressed hash cache: same hit rates but slower on this host than Map due to hash/probe overhead; rejected.
- Approximate or native Math fast paths or tolerance guards: prohibited; only the exact-guarded 128-bit sine path with CH32 fallback was retained.
- Route serialization-only optimization: serialization is a small share; cannot close the gap.

## CH62-R1 — evidence correction and performance feasibility

**R1 status:** draft evidence correction only; no production merge or default activation. Full machine receipt: `docs/ch62/raw/evidence-r1.json`.

### 1. Benchmark aggregation correction

The historical `docs/ch62/raw/bench-summary.json` receipt is preserved byte-for-byte (including its empty `jobs: {}` object), and all 36 raw sample files are unchanged. The original code initialized `jobs: {}` but did not populate it, and the original README renderer read a non-existent `stepRatio` field, which produced `-` and `NaN`. The corrected independent recomputation is `docs/ch62/raw/bench-summary.v2.json` (schema `ch62-bench/2`): 36 raw sources, source manifest SHA-256 `fb42c897f23524d7f642338ed2773e02c7aa36b988307196351385afa4c63081`, populated jobs and 6 samples per arm/job. The table and ratios above are corrected from this v2 report. No benchmark was rerun for this documentation fix.

`docs/ch62/aggregate-recompute.cjs` reads only raw run receipts and validates expected jobs/arms, sample counts, finite metrics, duplicate samples, arm order, versions and positive legacy denominators. `docs/ch62/aggregate-recompute.test.cjs` passes **6/6** tests, covering valid full matrix, missing job/arm, missing/non-finite metrics, duplicate samples, invalid denominators and actual raw recomputation (`docs/ch62/raw/r1/aggregate-tests.log`).

### 2. Exact-performance feasibility study (35-minute timebox, stopped honestly)

Profile findings: opt is dominated by cache dispatch (`CH62_MATH` wrapper ~334 ms), BigInt fixed-point sine (`fast@` ~309 ms), `twoProd` (~282 ms), `rPower` wrapper (~144 ms), `power` (~88 ms), `expParts` (~89 ms) and GC (~122 ms). This supported one strongest prototype: `proto` / `ch62-proto-1` under `docs/ch62/candidate/proto` (default-off, CT reference unchanged), with a guarded pure-IEEE double-double sine fast path for `|x| <= 2^32` (guard `2^-64`, CH32 fallback on uncertainty/range) and an allocation-free inline split in exact `twoProd`. The CH23 power algorithm and CH32 fallback remain exact CT references.

Exactness: **0 differences** on 29,883 grid fast cases (3,127 exercised fallback) and **6/6 exact** cross-host holdouts P62-1/P62-2 on Node 26.14.0, Node 22.24.0 and Chromium 159.0.8154.6 against CT (`docs/ch62/raw/r1/proto-direct-matrix.json`). The 146,838 career sine misses in B62-1 were 146,272 fast + 566 guarded fallback + 0 out-of-range. Both B62 benchmark jobs had 0 errors and proto final plain hashes equal opt.

| Job | Arm | stepsMs median | totalMs median | peak RSS median KB | steps ratio vs legacy | total ratio vs legacy |
|---|---|---:|---:|---:|---:|---:|
| B62-1 | legacy | 1484.9 | 1816.5 | 182454 | 1.0000 | 1.0000 |
| B62-1 | opt | 2879.7 | 3351.7 | 241100 | 1.9394 | 1.8451 |
| B62-1 | proto | 2782.4 | 3237.5 | 239156 | 1.8739 | 1.7822 |
| B62-2 | legacy | 1487.4 | 1834.8 | 182610 | 1.0000 | 1.0000 |
| B62-2 | opt | 3139.8 | 3634.1 | 242874 | 2.1110 | 1.9807 |
| B62-2 | proto | 2948.0 | 3383.4 | 244446 | 1.9821 | 1.8440 |

Fresh paired benchmark: 3 rounds × 2 mirrored sweeps, 1 excluded warm-up per arm/job, raw receipts in `docs/ch62/raw/bench-r1/`. Proto is modestly faster than opt: paired median steps ratio to legacy 1.8662 vs 1.9599 on B62-1 and 1.9200 vs 2.0470 on B62-2 (about 4.8% and 6.2% lower than opt), and sampled util self time fell from 1783.0 to 1594.4 ms. **The <=10% target is still far away:** proto remains ~1.87–1.98× legacy and would need about 1.1 seconds removed from a run. The profile shows the remaining cost is spread across cache dispatch, exact double-double power, CH32 fallback and GC, so further micro-optimization cannot plausibly close that gap within the timebox. Inline `twoProd` split gave no measurable gain (V8 likely already inlined it). Compiled deterministic math was unavailable (no `clang`, `gcc`, `emcc`, `wat2wasm` or `wasm-ld` in PATH; MSVC has no wasm path; no new dependency or spend allowed). Input-specific lookup tables were rejected because 146k unique sine and 95k unique power misses vary broadly and would not generalize to untouched holdouts.

Limits: proto was validated only for grid exactness, six cross-host holdouts and benchmark hash equality; desktop, resume, gates and long-career qualification were not rerun because the target still fails and the timebox ended. All evidence is author-only Windows. Stop honestly: no production activation or merge.

## Inherited production holdout isolation

The hosted failure is pinned to unchanged `tests/career-holdout.test.js:43` (`passive and noisy play is not ejected from every office (1 of 5 hold one)`) from run `50300649363`, job `155153629378`.

Reproduction of the unchanged five careers (`docs/ch62/raw/holdout-node22.json`, `docs/ch62/raw/holdout-node26.json`):

- **Node 22.24.0 (V8 12.4.254.21-node.57): 1 of 5 hold office** (21 wins; cautious 0, chaos 0, idle 0, statesman 0, grassroots 1) — matches the hosted failure.
- **Node 26.14.0 (V8 14.x): 4 of 5 hold office** (24 wins; cautious 1, chaos 1, idle 0, statesman 1, grassroots 1) — matches the passing hosted environment.

Minimal isolated root cause: production `src/` uses host-native `Math.pow` (and other native math), and Node 22.24.0 vs Node 26.14.0 produce different native `Math.pow` last-bit results for the same inputs (5,000-value deterministic hashes differ: `math-host-node22.json` vs `math-host-node26.json`; exp/log/log10/sin/cos/sqrt/tanh hashes match on that sample). Those differences cascade through seeded political decisions. The exact portable candidate removes host `Math.pow` dependence and passes the unchanged frozen holdout on both Node 26 and Node 22. No production political outcomes were tuned and no test was rewritten. **Routed to the political correctness lane** for independent review of the production host-math dependence; not fixed in `src/` here.

## Limits and qualification

- Author-only evidence on Windows: Node 26.14.0, Node 22.24.0, Playwright Chromium 159.0.8154.6. No Linux, mobile, or paid-resource runs; no production activation or merge.
- Independent non-author qualification remains mandatory.
- Full machine-readable receipt: `docs/ch62/raw/evidence.json` (assembled by `docs/ch62/assemble-evidence.cjs`).
- Reproduce controls, matrix, continuation, desktop, long, gates, profile and benchmark with the scripts in `docs/ch62/` (paths and raw receipts above).
