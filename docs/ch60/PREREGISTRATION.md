# CH60 preregistration — determinism containment and candidate comparison

Recorded before any CH60 candidate result was run. Author: Freebuff 2 (owner `fb2-chamber-determinism-containment-1218`). Branch `freebuff/chamber-determinism-containment-1218`. Exact base `135c84777994b060a2e51c68f2e19742046fa5dc` (#343, which is #329 plus CH49 evidence). Production code is restored to exact #329 (`f6e3bb8d64098a07c463a36106e19dc60b63e0dd`). No historical evidence, test, gate, seed, workflow or production pin is edited.

## Containment hypothesis and controls

1. Reproduce the four provenance failures reported by the coordinator on exact #343: `tests/chamber-v7.test.js` pinned source integrity, `tests/chamber-v8.test.js` pinned LF/CRLF source integrity and reversed natview hook, and `tests/save-gov-integrity.test.js` historical `src/sim.js` pin.
2. Restore `src/` and `index.html` to exact #329. Require all four failures to disappear without editing tests, pins or evidence. Verify the production tree hash equals #329 `src` tree `d3a92a4b0d84630bd1d81037a2a49362a0e60d4c`, and `natview.js`/`sim.js` match their pinned hashes.
3. Keep CH49 evidence under `docs/ch49/` byte-for-byte unchanged. Build the experiment only under `docs/ch60/` as explicit, separately built QA candidate source trees over exact #329.

## Candidate arms (explicit versions; no default activation)

All arms are built by `docs/ch60/build.cjs` from the verified #329 production bytes. All keep legacy default branches verbatim and add route-aware persistence only when explicitly opted in.

- **C — `ch60-c-1`**: CH49 targeted candidate (CH23 double-double power at 31 `Math.pow` + 7 `**` sites; RNG-free `rPickTop`/`rShuffle` at the two comparator sites; no portable transcendental replacement).
- **CT — `ch60-ct-1`**: C plus the previously qualified CH32 portable transcendental functions (`exp`, `log`, `log10`, `sin`, `cos`, `sqrt`, `tanh`) at their game call sites. No cache.
- **P — `ch60-p-1`**: full prior portable P (CH23 power, CH23 keyed SHA-256 selection/shuffle at the two sites, CH32 portable math, CH33 bounded per-function cache limit 4,096). No global `Math` monkeypatch; vendored modules are wrapped in isolated function scopes with a local module object and never mutate global `Math`.

Arm selection rule (fixed before results): CT is the proposed opt-in desktop candidate (`?rules=ch60-ct-1&seed=<seed>`) only if all new preregistered cases give exact per-quarter payload bytes/SHA and RNG/observer traces on Node 22.24.0, Node 26.14.0 and actual Chromium, all holdout invariants pass, and unchanged frozen gates pass in both original and candidate contexts. C is expected to retain a Chromium residual (uncorrected host transcendental math); P is comparison only and is not adopted. If CT does not qualify, route-aware desktop activation is reported blocked, not silently enabled.

## New preregistered cases (not used in CH49)

Natural strategies only (`controlled:false`, no setup); seeds and quarter counts fixed before any run:

| id | strategy | state | party | seed | quarters |
| --- | --- | --- | --- | --- | --- |
| N60-1 | legislator | PA | D | 610101 | 32 |
| N60-2 | ascender | WI | R | 610203 | 32 |
| N60-3 | climber | AZ | D | 610307 | 32 |
| N60-4 | networker | TX | D | 610517 | 32 |

For each arm and host, record every-quarter plain payload bytes/SHA-256, RNG `[R,G.sx.r]`, office/run, office transition, election records, event-envelope identity, observer count, and final summary (held, age, cash, wins, losses, elections, funnel, errors). Exact equality means no tolerance: equal quarter count, equal UTF-8 byte length, equal SHA-256, equal RNG and observer fields. Meaningful political outcome check: no run may have held>1, cash<0, won+lost!=elections, age outside 1..94, missing funnel, or errors. Report actual wins/losses/holding; do not claim balance quality from these invariants.

Qualification bridge (not a new holdout): run arm C on historical H49-1 (`networker/WA/D/512301`, 32q) on Node 26 and compare its full quarter trace receipts to the preserved CH49 evidence. This proves the isolated build reproduces CH49 C where the same math applies.

## Browser and resume checks

- Actual Chromium: offline Playwright Chromium 159.0.8154.6 served from local `127.0.0.1` with candidate `/src` and `/index.html`; production assets from the repo. Direct runs for all three arms on N60-1..4 and cross-host comparison against Node 22/26.
- Resume: q16 save produced by one host/runtime, opened by the other in both directions, continuing q17–q19. For stateless careers exact payload/RNG/observer slice required. For ascender (N60-2 and historical H49-3), record the mismatch without driver state and then test explicit **driver checkpoint separation**: Brain fields (`penalty`, `lessons`, `seen`, `q`, `blocked`) are exported to a separate QA driver checkpoint file at q16 and restored before q17. The game save must remain unchanged and must contain no Brain/driver fields. Do not move driver state into game saves.

## Unchanged gates in original and candidate contexts

- Original context: production `src/` at exact #329 with the unchanged frozen tests (`tests/career-holdout.test.js`; Node 22 and Node 26), runtime budget (`tests/runtime-budget.test.js`), and the three provenance test files. Historical legacy results — including the original Node 22 frozen holdout failure — must remain visible.
- Candidate context: unchanged tests run with `docs/ch60/gate-preload.cjs` loading the isolated candidate build and explicitly enabling route metadata with each job seed. Candidate is a new version and candidate evidence is new under `docs/ch60/`; historical evidence is never re-pinned or rewritten. Report all failures explicitly.

## Route-aware actual desktop persistence (CT candidate only, if qualified)

In the isolated CT candidate build, explicit URL opt-in `?rules=ch60-ct-1&seed=<seed>` enables the candidate; no query keeps legacy default. Verify in real Chromium desktop UI flows: save slot, autosave after advancing a quarter, export file download, import file, reload page and load, then continue and compare to a direct run. Candidate storage/export must be explicit `republic-route/1` envelopes carrying `route:{ruleset:"portable",version:"ch60-ct-1",seed}`; game `saveText()` itself stays plain v11. Fail closed and leave active career untouched on: unversioned legacy save in candidate mode, candidate envelope in legacy mode, wrong version, wrong seed, injected/unknown fields, malformed JSON, missing route metadata. Legacy mode (no query) must produce byte-identical slot/autosave/export content and load behavior compared with the production page for the same seed/actions. If the actual UI cannot be safely exercised, report blocked and do not activate.

## Fixed paired performance benchmarks and target

- Host: Windows Node 26.14.0, one process per run, no parallel jobs. Fixed jobs: B60-1 = H49-1 (`networker/WA/D/512301`, 32q) and B60-2 = N60-1 (`legislator/PA/D/610101`, 32q). Legacy baseline is production #329. Candidate runs use isolated builds with explicit candidate route enabled. Arms compared: legacy, C, CT, P; ordered alternating paired rounds (ABBA / BAAB) with a warm-up excluded; 3 paired rounds per job (6 samples per arm per job). Measure (a) simulation strategy+tick step time excluding load/serialization/evidence, (b) route-aware autosave/save serialization time and bytes for the last quarter, (c) total wall time. Report all raw samples, median, nearest-rank p95, and ratio to paired legacy baseline. Target: where feasible, candidate total simulation regression no more than +10% versus comparable legacy; no threshold relaxation. Profile hot paths, record actual sampling and rejected alternatives. If the target is not achievable, report the measured gap and why; do not hide it or weaken gates.

## Limits and no-merge rule

Author-only evidence; independent non-author confirmation remains required. One Windows host and pinned Chromium; no Linux run. No default activation, no silent migration, no production merge, no paid resources, no seed or gate changes.
