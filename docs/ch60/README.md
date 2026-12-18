# CH60 — Determinism containment, browser/desktop continuation, and performance evidence

Branch: `freebuff/chamber-determinism-containment-1218`  
Base: `135c84777994b060a2e51c68f2e19742046fa5dc` (#343, which is #329 plus CH49 evidence)  
Owner: `fb2-chamber-determinism-containment-1218`  
Production code base restored: exact #329 `f6e3bb8d64098a07c463a36106e19dc60b63e0dd`, `src` tree `d3a92a4b0d84630bd1d81037a2a49362a0e60d4c`

Status: **CT (`ch60-ct-1`) qualifies under the preregistered correctness/safety criteria for an explicit opt-in QA desktop candidate only.** No default activation, no production merge, no paid resources. Independent non-author confirmation is still required. Performance target is **not met** and is reported explicitly below.

Preregistration (written before candidate results): `docs/ch60/PREREGISTRATION.md`.  
Consolidated machine-readable evidence: `docs/ch60/raw/evidence.json` (`schema: ch60-evidence/1`).

## 1. Containment and provenance regression repair

- Four reported #343 provenance failures were reproduced before repair: 19 tests, 4 failures (logs in `docs/ch60/raw/logs/repro-343-provenance.log`).
- `src/` and `index.html` were restored to exact #329. The same unchanged provenance tests now give 19 tests, 0 failures (`docs/ch60/raw/logs/contained-329-provenance.log`).
- `docs/ch49/` historical evidence is byte-for-byte unchanged versus CH49 head; `tests/`, `QA/`, `tools/`, `.github/`, `package.json` are unchanged.
- Containment verifier: `node docs/ch60/verify-containment.cjs` → **12 checks, 0 failures** (`docs/ch60/raw/containment.json`).
- All CH60 work is isolated under `docs/ch60/`: candidate source trees are separately built under `docs/ch60/candidate/{c,ct,p}` from the verified #329 bytes. Candidate versions are new (`ch60-c-1`, `ch60-ct-1`, `ch60-p-1`); historical evidence was never re-pinned or rewritten.

## 2. Candidate arms and opt-in containment

| Arm | Version | Contents | Decision |
| --- | --- | --- | --- |
| C | `ch60-c-1` | CH23 double-double power at 31 `Math.pow` + 7 `**` sites; CH49 RNG-free `rPickTop`/`rShuffle`; no portable transcendentals | Not proposed: Chromium residual remains |
| CT | `ch60-ct-1` | C plus qualified CH32 portable `exp/log/log10/sin/cos/sqrt/tanh`; no cache | Proposed explicit opt-in QA desktop candidate |
| P | `ch60-p-1` | CH23 power + CH23 keyed SHA selection/shuffle + CH32 portable math + CH33 bounded cache (4,096) | Comparison only; not adopted |

- No global `Math` monkeypatch; wrapping is isolated in module scopes (`docs/ch60/candidate/*/src/util.js`).
- Explicit URL opt-in only: `?rules=<version>&seed=<seed>`. With no query, candidate pages stay in legacy mode; new games never auto-activate a candidate.
- Persistent/exported candidate state uses explicit `republic-route/1` envelopes carrying `route:{ruleset:"portable",version,seed}`; game `saveText()` itself stays plain v11.
- Controls: `node docs/ch60/controls.cjs` → **17 checks, 0 failures** (`docs/ch60/raw/controls.json`), covering build manifests, production #329 hashes, no global Math mutation, legacy byte-identical default branch, router validation/rejection, opt-in edge cases, and fail-closed loads that leave active careers untouched.

## 3. Correctness: direct matrix, bridge, actual Chromium desktop, gates

### 3.1 Direct matrix (preregistered N60-1..4, 32 quarters)

`node docs/ch60/run-direct.cjs` → **36 runs, 0 failures** (`docs/ch60/raw/direct-matrix.json`, raw traces under `docs/ch60/raw/direct/`).

Trace equality checks every quarter on payload bytes/SHA-256, RNG `[R,G.sx.r]`, office/run, office transition, election records, event-envelope bytes/SHA, observer count, and final state.

| Job (strategy/state/party/seed) | C Node26 vs Node22 | C Chrome | CT Node26/22/Chrome | P Node26/22/Chrome | CT meaningful outcome (held/won/lost/elections, age, cash) |
| --- | --- | --- | --- | --- | --- |
| N60-1 legislator PA D 610101 | exact | **differs at q0** (sha; env bytes equal/sha differs) | **exact** | **exact** | 1/3/1/4, age 48, cash 30 |
| N60-2 ascender WI R 610203 | exact | **differs at q0** (bytes 648800 vs 648797) | **exact** | **exact** | 1/4/0/4, age 53, cash 35 |
| N60-3 climber AZ D 610307 | exact | **differs at q0** (bytes 630318 vs 630335) | **exact** | **exact** | 0/0/2/2, age 42, cash 13 |
| N60-4 networker TX D 610517 | exact | **differs at q0** (bytes 669344 vs 669351) | **exact** | **exact** | 0/3/1/4, age 49, cash 23 |

- CT and P are exact across Node 26.14.0, Node 22.24.0, and offline Playwright Chromium 159.0.8154.6 for all four jobs.
- C confirms the expected Chromium residual from uncorrected host transcendental math; C is not proposed.
- All arms pass preregistered political invariants on all hosts: `held<=1`, `cash>=0`, `won+lost==elections`, `age` in 1..94, funnel present, `errors==0`. These are structural invariants, not a claim of balance quality.

### 3.2 CH49 bridge

`node docs/ch60/run-bridge.cjs` → **PASS**, 33 quarters, 0 trace/summary diffs (`docs/ch60/raw/bridge.json`). C on historical H49-1 Node 26 with `CH60_NO_PLIB=1` matches the preserved CH49 compact receipt (CH49 Node receipts had no portrait catalog/`G.pf`). The browser-mirroring run with portraits loaded is retained separately; it differs from CH49 Node because of `G.pf`, not CH49 C logic. The direct-matrix bridge comparison now points to this pass.

### 3.3 Actual desktop Chromium UI qualification

`node docs/ch60/desktop.cjs` → all pass (`docs/ch60/raw/desktop/ui.json`):

- Candidate CT explicit opt-in → import q16 → save slot 1 (packed candidate envelope) → autosave q17 → export download (2,573,062-byte `republic-route/1` envelope, suggested `republic-PA-Q2-2031.json`, equals unpacked autosave) → reload → opt-in → load slot 1 → import export with confirmation → continue q17–q19. Continued payloads match direct Node CT reference bytes/SHA exactly; q16 reference matches direct run.
- Candidate-mode fail-closed rejection suite: **10 cases**, all `activeUnchanged: true`, clear untouched-career messages: unversioned plain legacy, wrong version `ch60-ct-2`, other candidate `ch60-c-1`, wrong seed, wrong ruleset, unknown envelope field, unknown route field, missing route, malformed JSON, injected payload metadata.
- Legacy parity (production vs candidate no-query, same seed/actions): slot 1 raw/text, autosave raw, export text/name, loaded slot 1, import q16 all byte/element equal; candidate no-query rejects a candidate envelope with explicit message and leaves the active career untouched.

### 3.4 Resume and QA ascender Brain checkpoint separation

`node docs/ch60/run-resume.cjs` → candidate **0 failures** (`docs/ch60/raw/resume-matrix.json`, raw outputs under `docs/ch60/raw/resume/`), plus explicit preregistration deviation and legacy limitations recorded below.

- Stateless careers (N60-1, N60-3, N60-4): **18/18** cross-host resumes exact (Node26↔Node22↔Chrome, q16 round-trip + q17–q19 payload/RNG/observer slice).
- Ascender with separate driver checkpoint (N60-2, H49-3): **12/12** cross-host resumes exact for q16 round-trip and q17–q19.
- H49-3 without driver checkpoint: **6/6 mismatch** at q17 (payload bytes/SHA), demonstrating driver-state dependency. With the separate driver checkpoint: **6/6 exact**, including across Node/Chromium.
- Driver checkpoint is a separate QA file (`schema: ch60-driver-brain/1`), never game save state. Its `state` holds Brain fields `penalty`, `lessons`, `seen`, `q`, `blocked`, plus QA drafting chamber context `ui.ich`. The `ui.ich` field was needed because production `loadText()` intentionally calls `dfReset()` and clears transient drafting UI (`ICH`); H49-3's QA `b.file` path depends on that transient chamber selection. Restoring it after `loadText` reproduces QA continuation; it is not added to saves.
- Brain separation checks: game save payload top-level keys are exactly `app,v,G,R`; zero forbidden Brain keys in `G`; exporting the driver checkpoint did not change the game save; Brain checkpoint SHA-256 identical across Node26/Node22/Chrome producers (`N60-2`: `c80686801e75…`, `H49-3`: `93f74c488951…`).
- QA observer baseline `bot.lastEn`/`bot.lastOff` is aligned to loaded `G.en`/state after load (observer only, not game state), so an election already logged before q16 is not re-counted on resume.
- **Preregistration deviation (explicit):** N60-2 without driver state was exact, contrary to the preregistered expectation of a no-driver mismatch. Its driver checkpoint is empty except `blocked:{t84:15}`/`q:15`, and q17–q19 decisions do not use it. This is recorded as an observation, not hidden as a pass; H49-3 is the Brain-sensitive ascender case.
- Legacy production #329 H49-3 control: same-host node26→node26 and node22→node22 with driver checkpoint are exact; no-checkpoint mismatches. Cross-host legacy resume (node26→node22 and node22→node26) remains **not exact** because legacy production q16 payload itself differs between hosts (node26 `cb146bf4…` 2,080,860 bytes vs node22 `38508c80…` 2,080,805 bytes; native host math). CT makes q16 and cross-host resume exact.

### 3.5 Unchanged frozen gates in original and candidate contexts

`node docs/ch60/run-gates.cjs` → **12/12 checks as expected**, 0 unexpected failures (`docs/ch60/raw/gates.json`, logs in `docs/ch60/raw/gates/`). Tests, pins and gates were not edited.

| Context | Test | Node 26 | Node 22 |
| --- | --- | --- | --- |
| Original #329 | `career-holdout.test.js` | pass (exit 0) | **exit 1, expected historical failure visible** (`1 of 5 hold one`) |
| Original #329 | `runtime-budget.test.js` | pass | pass |
| Original #329 | 3 provenance files | pass (19 tests) | pass (19 tests) |
| Candidate CT | `career-holdout.test.js` | pass (89,153 ms) | pass (141,409 ms) |
| Candidate CT | `runtime-budget.test.js` | pass (14,713 ms) | pass (22,993 ms) |
| Candidate CT | 3 provenance files | pass (19 tests) | pass (19 tests) |

The original Node 22 frozen-holdout failure remains visible exactly as historical evidence requires; candidate gates are new-version evidence and pass in both runtimes under unchanged thresholds.

## 4. Qualification decision

CT satisfies every preregistered correctness/safety criterion checked here: exact direct payload/RNG/observer traces across Node 26/22/Chromium; political invariants pass; resume exact with separate driver checkpoint and no driver state in saves; actual Chromium desktop save/import/export/autosave/continuation and fail-closed rejection pass; legacy byte parity passes; unchanged gates pass in candidate context; controls, containment and bridge pass. It is therefore qualified **only** as an explicit opt-in QA desktop candidate at `?rules=ch60-ct-1&seed=<seed>`. Default remains legacy; production `src/` and `index.html` remain exact #329; no merge.

## 5. Fixed paired performance benchmark and profile

Host: Windows Node 26.14.0, sequential fresh process per run, no parallel jobs. Jobs: B60-1 = H49-1 (`networker/WA/D/512301`, 32q), B60-2 = N60-1 (`legislator/PA/D/610101`, 32q). Legacy baseline is exact #329 loaded in the same browser-mirroring harness context; candidate arms are isolated builds with route enabled. Design: one excluded warm-up per arm/job, then 3 paired rounds × 2 mirrored sweeps (forward/reverse orders alternating), **6 samples per arm per job**, 48 measured runs total. `stepsMs` = `strategy.quarter` + game `tick(1)` only; QA `after()` observer time is measured separately and excluded. `autosaveMs`/bytes = last-quarter `saveStored()` (route-aware packed candidate envelope; packed plain legacy). `totalMs` = in-process run from harness load through measurements.

All 56 process receipts completed; the first summary pass had an ordering bug after runs finished. `docs/ch60/aggregate-bench.cjs` reconstructed the summary from the unchanged run receipts; `docs/ch60/run-bench.cjs` is fixed for future runs. Full raw samples for every metric are in `docs/ch60/raw/bench-summary.json` and `docs/ch60/raw/evidence.json`; run receipts are under `docs/ch60/raw/bench/`.

### 5.1 Simulation steps (ms) — raw samples, median, nearest-rank p95, paired ratio to legacy

| Job/Arm | Raw 6 samples (ms) | Median | p95 | Median ratio to legacy median | Median paired ratio to legacy | +10% target |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| B60-1 legacy | 1732.783, 1956.772, 2063.179, 1955.165, 2175.877, 1900.955 | 1955.968 | 2175.877 | 1.000 | 1.000 | baseline |
| B60-1 C | 3018.725, 3104.048, 3117.875, 3072.451, 3360.914, 3179.902 | 3110.961 | 3360.914 | 1.591 | 1.579 | **not met** |
| B60-1 CT | 6102.065, 5912.211, 6502.133, 6531.877, 6600.788, 6969.293 | 6517.005 | 6969.293 | 3.332 | 3.246 | **not met** |
| B60-1 P | 4721.938, 4745.781, 4836.517, 5273.702, 4941.833, 4900.126 | 4868.322 | 5273.702 | 2.489 | 2.502 | **not met** |
| B60-2 legacy | 2479.333, 2550.796, 2429.288, 2175.667, 2430.221, 2339.785 | 2429.755 | 2550.796 | 1.000 | 1.000 | baseline |
| B60-2 C | 3188.921, 3613.934, 3559.074, 3035.554, 3385.834, 3312.995 | 3349.414 | 3613.934 | 1.379 | 1.406 | **not met** |
| B60-2 CT | 7389.615, 7847.516, 7962.911, 7761.200, 7385.332, 7708.565 | 7734.882 | 7962.911 | 3.183 | 3.177 | **not met** |
| B60-2 P | 5401.592, 5412.607, 5272.292, 5396.772, 5267.234, 5398.762 | 5397.767 | 5412.607 | 2.222 | 2.175 | **not met** |

### 5.2 Last-quarter route-aware autosave serialization (ms) and bytes

| Job/Arm | Raw 6 autosave samples (ms) | Median | p95 | Median ratio | Median autosave bytes | Bytes ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| B60-1 legacy | 219.001, 293.742, 236.447, 255.970, 317.464, 216.478 | 246.209 | 317.464 | 1.000 | 1,562,937 | 1.000 |
| B60-1 C | 323.183, 333.196, 258.782, 269.304, 363.894, 265.810 | 296.243 | 363.894 | 1.203 | 1,621,950 | 1.038 |
| B60-1 CT | 251.414, 249.181, 261.782, 346.646, 267.307, 392.504 | 264.544 | 392.504 | 1.075 | 1,622,838 | 1.038 |
| B60-1 P | 294.461, 358.121, 264.287, 329.610, 349.908, 286.333 | 312.036 | 358.121 | 1.267 | 1,619,444 | 1.036 |
| B60-2 legacy | 279.348, 258.581, 298.290, 226.602, 285.721, 219.528 | 268.965 | 298.290 | 1.000 | 1,560,008 | 1.000 |
| B60-2 C | 275.512, 267.667, 351.087, 252.530, 268.477, 254.857 | 268.072 | 351.087 | 0.997 | 1,589,449 | 1.019 |
| B60-2 CT | 257.388, 337.721, 323.774, 264.386, 332.344, 332.574 | 328.059 | 337.721 | 1.220 | 1,590,646 | 1.020 |
| B60-2 P | 263.409, 340.843, 259.803, 283.676, 268.989, 267.865 | 268.427 | 340.843 | 0.998 | 1,606,822 | 1.030 |

Last-quarter autosave time is noisy (single `saveStored()` timing includes pack and GC); route envelope pre-pack serialization (`routePersistMs`) medians are B60-1 legacy 23.1 / C 42.6 / CT 45.5 / P 29.3 ms and B60-2 legacy 24.2 / C 39.3 / CT 40.2 / P 29.0 ms. Envelope adds ~1.9–3.8% stored bytes in these runs, consistent with metadata plus JSON escaping/rounding differences in stored size; this is much smaller than the simulation math overhead.

### 5.3 Total wall time (ms)

| Job/Arm | Raw 6 total samples (ms) | Median | p95 | Median ratio |
| --- | --- | ---: | ---: | ---: |
| B60-1 legacy | 2128.458, 2423.311, 2538.374, 2402.012, 2681.731, 2297.660 | 2412.662 | 2681.731 | 1.000 |
| B60-1 C | 3672.965, 3735.156, 3683.556, 3683.831, 4055.041, 3775.946 | 3709.494 | 4055.041 | 1.538 |
| B60-1 CT | 6855.142, 6646.319, 7332.198, 7457.325, 7418.701, 7994.126 | 7375.450 | 7994.126 | 3.057 |
| B60-1 P | 5393.142, 5483.493, 5451.251, 5950.708, 5662.196, 5543.774 | 5513.633 | 5950.708 | 2.285 |
| B60-2 legacy | 2995.232, 3010.812, 2910.931, 2611.915, 2958.891, 2769.290 | 2934.911 | 3010.812 | 1.000 |
| B60-2 C | 3807.097, 4274.377, 4366.093, 3667.954, 4030.982, 3913.436 | 3972.209 | 4366.093 | 1.353 |
| B60-2 CT | 8444.755, 8922.011, 9042.572, 8757.746, 8477.902, 8783.486 | 8770.616 | 9042.572 | 2.988 |
| B60-2 P | 6087.519, 6158.256, 5913.683, 6069.139, 5945.129, 6088.926 | 6078.329 | 6158.256 | 2.071 |

### 5.4 Hot-path sampling and rejected alternatives

Profile: `node docs/ch60/profile.cjs`, Node `--cpu-prof --cpu-prof-interval=1000` (1 ms), one excluded B60-2 run per arm, raw summary `docs/ch60/raw/profile-summary.json`. Sampling adds profiler overhead and is used only for hot-path ranking.

- **Legacy**: `office.js` 16.2%, `politics.js` 9.2%, `pack.js` 9.1%, `mind.js` 7.2%; top self sites `V@office.js` 185 ms, `pkSum@pack.js` 105 ms, `hn@politics.js` 102 ms.
- **C**: `util.js` 33.0%; `twoProd` 619 ms + `power` 208 ms + `twoSum` 86 ms dominate the ~0.9–1.0 s simulation regression; other top files are normal game code.
- **CT**: `util.js` 62.2%; portable CH32 `trig` 1,225 ms, `mul` 1,219 ms, `nearest` 286 ms, `power`/`twoProd` 543 ms, `fixed`/`out` 144/138 ms, call wrapper 207 ms, `log` 113 ms, `expParts` 97 ms. The 224-bit BigInt fixed-point transcendental loops are the dominant overhead.
- **P**: `util.js` 48.7%; CH33 cache reduces repeated `trig`/`mul` work (trig 359 ms vs 1,225 ms in CT), but `twoProd` 533 ms and cache/keyed-selection wrappers remain; P still exceeds legacy by 2.2× steps.

**Target ≤10% regression is not achievable with the preregistered arm definitions on this host** (actual CT +233%/+218% steps, +206%/+199% total; C +59%/+38% steps; P +149%/+122% steps). No threshold was relaxed. Rejected alternatives:

1. Add CH33 cache to CT: changes the preregistered CT arm ("No cache"); even cached P remains far above +10% and changes selection semantics.
2. Use native `Math` transcendentals in the candidate: reintroduces the Chromium determinism residual proven by C.
3. Global `Math` monkeypatch: prohibited and unnecessary; isolated wrappers are used.
4. Swap CH23/CH32 algorithms or cache inside CT: would create an unpreregistered implementation, invalidating the qualified math evidence and existing matrices; would need a new arm and full requalification.
5. Weaken thresholds, tolerances, seeds or gates: prohibited.
6. Optimize only route serialization: measured envelope overhead is only ~20–40 ms per last-quarter serialization and ~2–4% bytes; it cannot offset the multi-second simulation math cost. BigInt/scalar micro-optimizations to CH32/CH23 were not adopted in this round because they would change candidate bytes/hashes and require requalifying every direct, desktop, resume and gate receipt, with no path to the +10% target from the sampled profile.

## 6. Explicit failures, deviations and limits

- Historical **original Node 22 frozen holdout failure remains visible** (`exit 1`, `1 of 5 hold one`) as required; no attempt was made to hide or repair it.
- **C Chromium residual** at q0 for all four N60 jobs (host transcendental math), so C is not proposed.
- **P is comparison only**, not adopted.
- **Performance target not met** (numbers above); route autosave envelope overhead is modest, simulation math overhead is large.
- **N60-2 no-driver exactness** contradicts the preregistered expectation of a mismatch; documented as an observation. H49-3 without driver checkpoint does mismatch and with the checkpoint is exact.
- **Legacy #329 cross-host H49-3 resume cannot be exact** because legacy q16 payload differs between Node 26 and Node 22; CT fixes this. Same-host legacy with driver checkpoint is exact.
- **Driver checkpoint extension**: `ui.ich` was added to the separate QA driver checkpoint (`ch60-driver-brain/1`) after observing that production `loadText()` clears drafting UI; game-save schema was not changed and contains no driver fields.
- Author-only single Windows host evidence; independent non-author confirmation remains required; no Linux run.

## 7. Reproduction commands

```bash
node docs/ch60/verify-containment.cjs
node docs/ch60/controls.cjs
node docs/ch60/run-bridge.cjs
node docs/ch60/run-direct.cjs        # 36 runs; rewrite direct matrix; then run-bridge again to update bridge comparison
node docs/ch60/run-resume.cjs        # sequential Node22/Node26/Chromium resume matrix
node docs/ch60/run-gates.cjs         # unchanged original + candidate CT gates
node docs/ch60/desktop.cjs           # actual Chromium UI flows (requires NODE_PATH Playwright deps)
node docs/ch60/run-bench.cjs         # 56 fresh processes (~5 min); summary built after runs
node docs/ch60/profile.cjs
node docs/ch60/assemble-evidence.cjs # rebuild raw/evidence.json
```

Node 22 path used: `C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe` (v22.24.0). Node 26: `C:/Program Files/nodejs/node.exe` (v26.14.0). Chromium: Playwright Chromium 159.0.8154.6, local `127.0.0.1`, `NODE_PATH=D:/Documents/Republic/Graphics-QA-Dependencies/node_modules`.
