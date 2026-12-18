# CH62 preregistration — deterministic performance isolation

Recorded before any CH62 holdout, resume, desktop, gate or benchmark result was run. Author: Freebuff 2 (CH62). Branch `freebuff/chamber-portable-performance-1218`. Exact base `#346` `2d1406899aa97b9801c463e995545f20f102e48d`. Production `src/` and `index.html` are exact #329 (`f6e3bb8d64098a07c463a36106e19dc60b63e0dd`, src tree `d3a92a4b0d84630bd1d81037a2a49362a0e60d4c`). CH60 files, historical CH49/CH60 evidence, tests, QA, tools and gates stay untouched.

## Candidate definitions

- **CT reference — `ch60-ct-1`**: exact CH60 candidate read from unchanged `docs/ch60/candidate/ct`. Used only as the exact cross-host reference.
- **Optimized — `ch62-opt-1`**: separate build under `docs/ch62/candidate/opt`, same source transforms and versioned route as CT plus:
  1. Bounded exact-value memoization for CH32 math (`exp` 65,536; `log` 65,536; `log10` 16,384; `sin` 131,072; `cos` 65,536; `sqrt` 16,384; `tanh` 16,384 entries) and CH23 power (131,072 exact `(x,y)` entries). Every cached value is the unmodified CT result for the exact same input. Capacities are fixed; eviction is FIFO and bounded. ±0 and NaN are not treated as equal cache keys.
  2. Exact-guarded 128-bit fixed-point sine fast path. For `|x| <= 2^60`, `|x| >= 2^-28`, compute the same quadrant/Taylor fixed-point reduction at 128 fractional bits; return the result only when the exact 128-bit value is more than `2^-64` away from a double rounding boundary (and the reduction error bound `|x|*2^-129 < 2^-69` is below that guard). Otherwise and for small/zero/large inputs, fall back to the unmodified CH32 224-bit trig. `exp/log/log10/cos/sqrt/tanh` and CH23 power remain unmodified CT functions behind exact-key caches.
- No global `Math` mutation, no default activation, no seed edit, no tolerance, no gate change. Explicit opt-in query only: `?rules=ch62-opt-1&seed=<seed>`. Route envelopes remain `republic-route/1` with `route:{ruleset:"portable",version:"ch62-opt-1",seed}`. Legacy/no-query behavior must remain byte-identical to #329 production.

## New untouched holdouts (fixed before results)

| id | strategy | state | party | seed | quarters |
| --- | --- | --- | --- | --- | --- |
| P62-1 | networker | NC | D | 620101 | 32 |
| P62-2 | legislator | OH | R | 620203 | 32 |
| L62-1 | climber | OR | D | 620307 | 128 |

P62-1/P62-2 are new performance and continuation holdouts (not used in CH49 or CH60). L62-1 is a long-career bounded-memory check on Node 26 and Node 22.

## Correctness / continuation qualification

1. Direct matrix: every-quarter plain payload bytes/SHA-256, RNG `[R,G.sx.r]`, office/run, transitions, election records, event metadata, observer count, state summary and route envelope bytes/SHA must be exact between CT reference and opt on Node 22.24.0, Node 26.14.0 and Playwright Chromium 159.0.8154.6 for P62-1/P62-2. Existing N60-1..4 opt runs are compared to preserved CH60 CT raw receipts for additional regression evidence. Political structural invariants (`held<=1`, `cash>=0`, `won+lost==elections`, age 1..94, funnel present, no errors) must pass.
2. Continuation: for P62-1/P62-2, q16 opt envelope produced on each host (Node26, Node22, Chrome) is opened by opt on every other host for q17–q19; all compared fields must equal destination direct opt trace exactly. Game saves must contain no driver/Brain fields.
3. Actual Chromium desktop flow on opt candidate with P62-1: explicit URL opt-in, import q16 envelope, save slot 1, advance q17 autosave, export download, reload, opt-in, load slot 1, import exported q17 with confirmation, advance q18/q19; compare payload bytes/SHA to Node opt and CT reference. Negative route/version controls must all fail closed with active career unchanged: unversioned legacy in candidate mode, old CT version `ch60-ct-1` in opt mode, wrong version `ch62-opt-2`, wrong seed, wrong ruleset, unknown envelope/route fields, missing route, malformed JSON, payload metadata injection, candidate envelope in legacy mode. Legacy/no-query page must match production on slot/autosave/export/load/import bytes.
4. Bounded memory/long-career: L62-1 Node26/Node22 opt vs CT exact every-quarter trace; record peak RSS and confirm cache sizes stay within declared caps.
5. Unchanged gates: original production #329 frozen holdout, runtime budget and provenance tests unchanged on Node26/Node22; same tests run unchanged in opt candidate context via preload. Historical original Node22 frozen failure must stay visible.
6. Inherited production holdout: pin/reproduce `tests/career-holdout.test.js` under Node22 vs Node26 on exact #346 unchanged; do not edit the test or tune production politics. Report per-job outcome difference and route root cause to political correctness lane.

## Fixed paired benchmark and target

Host: Windows Node 26.14.0, sequential fresh processes, one per run. Jobs B62-1 = P62-1 and B62-2 = P62-2 (new holdout; fixed). Arms: legacy exact #329 production, CT reference `ch60-ct-1`, optimized `ch62-opt-1`. One excluded warm-up per arm/job, then 3 paired rounds x 2 mirrored sweeps = 6 samples per arm/job, alternating arm order. Measure simulation strategy+tick steps ms, observer ms, autosave ms/bytes, route-persist ms/bytes, total ms, process ms, peak RSS (`process.resourceUsage().maxRSS`). Report all raw samples, median, nearest-rank p95, paired ratio to legacy; target ≤+10% step and total regression vs legacy. No threshold relaxation; report honest failure if unattainable.

Profile B60-2 legacy/CT/opt with `--cpu-prof --cpu-prof-interval=1000`, one excluded run per arm, for hot-path ranking only. Record rejected variants.

## Limits

Author-only evidence; independent non-author qualification remains mandatory. One Windows host, pinned Chromium; no Linux/mobile/paid resources. No production activation or merge.
