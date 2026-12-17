# CH38 — Isolated opt-in portable ruleset routing prototype

**Recommendation: HOLD production enablement; ACCEPT this isolated prototype as a bounded routing reference for follow-up work.**

The prototype routes saves explicitly on Windows with no production edits, keeps legacy defaults byte-for-byte unchanged, and fails closed on unknown, malformed and mismatched routing metadata. All 48 Node 26/22 + Chromium 160 trials passed and every routed save was exact. However, the portable `P` route is slower and heavier than the original legacy `L` route in every career and host (+50% to +210% step median; +27 to +94 MiB median RSS), the envelope adds measurable parse/save overhead, CH23 is FB2-authored, and Linux Node 24 / Chromium 158 was not run. Production enablement and merge are not justified.

## Disclosure and scope

- Worker/lane `fb2-portable-ruleset-routing-1217`; branch `freebuff/portable-ruleset-routing-1217`; base `b19a291d5514e0e16bc38d89b3d1b9aeb3a1e3cd`; claim marker `6f61d9dbe6b5d7c2f152c2ea48f640fa6a19d833`; [claim and preregistration on #65](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7823690201) posted before results.
- I (FB2) authored the CH23 portable transforms (`tools/qa/ch23/rules.cjs`, `adapter.cjs`), CH26 and CH30; I did not author CH14, CH28, CH32 or CH33. This report verifies routing and reproduces candidate behavior; it does not independently certify CH23 arithmetic or selection. The CH35 holdout traces used as references came from my own prior CH35 lane; their holdouts were preregistered before CH35 results, but another reviewer is still required for independence from CH23.
- All new files are under `docs/ch38/`. No production, save, frozen test, workflow, package or prior evidence changes. `git diff b19a291d -- src assets index.html tests tools workflows package.json .github docs/ch32 docs/ch33 docs/ch35` is empty; `tests/career-holdout.test.js` raw Windows SHA-256 remains `923189ea2f7ef4c82c4110e7a7f472b53373a510198b5422745d2e3f19e32a33`. No production enablement, silent migration or merge.

## Routing contract implemented

Defined in `docs/ch38/router.cjs` (CommonJS and browser global; 176 lines including comments) and exercised through `docs/ch38/run.cjs` by changing loader selection, never production source.

* **L — legacy default, untouched.** A plain production save text (`app:"republic"`, `v:11`, `G`, `R`, exact top-level keys) with no route metadata selects the original production loader and is passed through byte-for-byte. `save(payload)` with no route metadata returns the exact same string; no metadata is added. Default new game/save produces the same plain v11 JSON as production. Older legacy versions remain the production loader's responsibility; the router never migrates or rewrites them. An explicitly expected portable route against a legacy save fails closed (`MISSING_ROUTE_METADATA`).
* **P — explicit portable opt-in.** An envelope with `app:"republic-route"`, `schema:"republic-route/1"`, `route:{ruleset:"portable", version:"ch32-experiment-1", seed:<positive safe integer>}`, and `payload:<exact production save text>` selects the CH23+CH32 portable runtime with the CH33 bounded per-function cache (limit 4,096, disposable, never serialized), seeded from metadata. The router validates the envelope and payload but returns the payload string unchanged; the envelope never rewrites save bytes. The payload must be a current v11 plain save with exact keys and no nested routing metadata.
* **Fail closed.** Rejects never call either backend and never replace the active career. Reject codes cover: invalid text/JSON/object; unknown app; unknown/missing schema or envelope fields; unknown/missing route keys; non-object route; unknown ruleset; unknown/missing/different version; invalid seed (0, negative, fraction, string, unsafe integer); unknown route/envelope/expected keys; legacy save with injected metadata keys or unknown keys; legacy where portable is required; portable where legacy is required; expected version/seed mismatch; payload not a string, invalid JSON/object, wrong app, wrong version (v10/v12), injected metadata or unknown keys.
* **Production-shaped dispatcher.** `createRouter({loadLegacy, loadPortable})` returns a decision with exact payload/metadata and dispatches only after validation. Rejected metadata leaves backend call counts and the active game unchanged.

## Controls and invalid metadata

- **Node controls (`controls.json`):** 53/53 cases pass, including 40 fail-closed rejects, exact save round trips, backend dispatch checks and actual-game state preservation. On the actual legacy game (`harness.newGame("PA","D",520219)`), every rejected case made zero backend calls and left the active career SHA-256 unchanged (`6526414f…` before and after); a valid same-save legacy import returned true and left the save unchanged. Dispatcher valid dispatch delivered exact payload bytes to legacy and portable backends; `legacySha256 = portableSha256 = exactPayloadSha256 = abcc4811…`.
- **Chromium browser controls (`browser-controls.json`):** 17/17 cases pass in an offline Chromium 160 context using the same `router.cjs` source: 2 valid routes and 15 rejects. Rejected metadata made zero backend calls; the active sentinel payload stayed unchanged; valid legacy and portable dispatch ran once each; legacy save was unchanged and portable save/open round-tripped exact bytes.
- **Negative receipt controls (`check.cjs`):** 15 tampered or incomplete raw-evidence mutations were rejected at their intended controls (missing trial, swapped order, tampered trace/envelope/continuation/reference/baseline/flags, spoofed pass, altered source identity, cache stats on legacy, unknown job, wrong browser, missing continuation).
- **Router receipt hash:** controls and browser controls match the canonical LF hash of `docs/ch38/router.cjs`.

## Preregistered save/routing matrix and exact results

Matrix: three anchors (PA/D cautious 520219 Q32, AZ/R chaos 660239 Q32, WI/D grassroots 739391 Q64) and five existing independent holdouts — CO/R cautious 818341 Q32 and GA/D chaos 928621 Q32 (CH32 holdouts), plus H1 FL/R cautious 314159 Q32, H2 NY/D chaos 271828 Q32, H3 OH/R grassroots 161803 Q48 (CH35 preregistered holdouts). All eight careers ran in both routes.

Protocol: Windows x64, Node v26.14.0 and v22.24.0, Playwright 1.65.2, offline Chromium 160.0.8195.19. Node 26 ran 4 trials per career in balanced ABBA/BAAB order (`L P P L` for even jobs, `P L L P` for odd), 32 trials. Node 22 ran one balanced pair per career (`L P` even, `P L` odd), 16 trials. Every trial ran Node and Chromium; order within a trial was Node direct then Chromium, plus Q16 continuation. Total 48 trials: 24 L, 24 P. Timings are descriptive on the shared Windows desktop with the user's other Chrome processes running.

| Check | Coverage | Result |
|---|---|---:|
| Direct host-checkpoint observations | 48 trials × 2 hosts × 312 career-quarters | 29,952 / 29,952 exact |
| Q16→Q19 continuation observations | L same-host 2 hosts + P cross-host 2 directions, 24 trials each × 4 | 384 / 384 exact |
| Exact save-buffer comparisons | All direct and continued payload bytes vs stored baseline/portable reference | 30,336 / 30,336 exact |
| Original production baseline checkpoints | 16 runtime-career baseline sets generated once (8 Node 26 + 8 Node 22) × 2 hosts × 312 quarters across all careers | 1,248 / 1,248 written and reused |
| P envelope round-trip checks | Every P checkpoint envelope opened, payload/metadata verified | 15,168 / 15,168 exact |
| P CH32 gold comparisons | 5 CH32 careers × direct both hosts + two Q16 continuation directions × 6 P trials | all exact |
| P CH35 arm-B comparisons | All 8 careers × Node 26 and Node 22 raw reference traces, direct + two continuations | all exact |
| L baseline comparisons | Routed L exact bytes/RNG/office/change/elections and continuation vs original production baseline on each host/runtime | all exact |

Details:

* **L default routing untouched.** For each runtime and career, the original production baseline was generated once directly with no router (16 runtime-career baseline sets covering 32 host baselines across 8 careers × 2 runtimes; 1,248 baseline checkpoints). Every routed L direct checkpoint and every same-host Q16→Q19 continuation matched that baseline byte-for-byte, including both RNG streams, office, office change and observed elections. Default q0 saves were plain v11 JSON with top-level keys exactly `app,G,R,v`; no envelope or metadata was written. L Node and L Chromium were not required to match each other and were compared against their own production baselines.
* **P opt-in routing exact.** Every P direct and continuation payload matched CH32 gold for its five careers and the CH35 arm-B preregistered raw trace for all eight (the CH35 reference file path and raw SHA-256 are recorded in each trial). P direct traces were identical across both hosts and all six P trials per career (Node 26 and Node 22), and continuation traces equal direct traces at Q16–Q19. Every stored envelope opened to the exact payload string and metadata, with payload SHA-256 equal to the saved trace hash. Cache stats were present and the cache never serialized.
* **Run-level checks:** `node --test docs/ch38/check.cjs` passes 4/4; `analyze.cjs` re-validates all repeated traces, balanced order, baseline hashes, cross-host equality, continuation slices, envelope payload bindings, source identity and protected paths.

## Performance and memory

Measured on the direct paths only (Q1..Qmax), pooled per runtime/route/host; L is routed legacy (original game), P is opt-in portable envelope with cache. `routerSaveMs` is the envelope/passthrough time inside save. RSS and heap include game, harness, cache and router; heap is max sampled post-checkpoint JS heap. Step times exclude save serialization. Descriptive, shared host.

| Runtime | Host | Route | Quarters | Step median / p95 / mean ms | Serialize median ms | Router save median ms | RSS median / max MiB | Heap median / max MiB |
|---|---|---|---:|---:|---:|---:|---:|---:|
| Node 26 | Node | L | 608 | 50.28 / 106.02 / 56.11 | 14.68 | 0.016 | 351.1 / 416.0 | 171.3 / 250.5 |
| Node 26 | Node | P | 608 | 92.25 / 190.31 / 104.81 | 27.37 | 12.214 | 424.6 / 546.0 | 230.4 / 314.1 |
| Node 26 | Chromium 160 | L | 608 | 25.60 / 52.90 / 28.69 | 13.00 | 0 | 319.5 / 346.0 | 53.1 / 67.6 |
| Node 26 | Chromium 160 | P | 608 | 51.40 / 104.80 / 57.58 | 23.90 | 10.850 | 346.3 / 389.4 | 80.9 / 96.3 |
| Node 22 | Node | L | 304 | 60.30 / 134.76 / 68.45 | 19.92 | 0.028 | 352.4 / 404.2 | 204.1 / 236.5 |
| Node 22 | Node | P | 304 | 132.69 / 275.78 / 151.47 | 42.40 | 21.608 | 446.2 / 483.3 | 287.0 / 318.7 |
| Node 22 | Chromium 160 | L | 304 | 22.25 / 44.80 / 25.06 | 11.90 | 0 | 316.7 / 347.1 | 51.9 / 65.6 |
| Node 22 | Chromium 160 | P | 304 | 46.30 / 92.90 / 51.51 | 22.25 | 10.300 | 349.9 / 391.0 | 80.4 / 96.5 |

Per-career step median (L → P, percent increase; positive = P slower):

| Career | Q | Node 26 Node | Node 26 Chromium | Node 22 Node | Node 22 Chromium |
|---|---:|---:|---:|---:|---:|
| PA | 32 | 56.91 → 101.19 ms (+77.8%) | 26.85 → 52.90 (+97.0%) | 63.18 → 126.13 (+99.6%) | 19.90 → 42.55 (+113.8%) |
| AZ | 32 | 57.98 → 93.28 (+60.9%) | 30.15 → 60.50 (+100.7%) | 51.31 → 119.70 (+133.3%) | 21.95 → 38.90 (+77.2%) |
| WI | 64 | 55.54 → 104.49 (+88.1%) | 28.15 → 55.85 (+98.4%) | 56.59 → 127.38 (+125.1%) | 19.85 → 42.95 (+116.4%) |
| CO | 32 | 47.33 → 89.19 (+88.5%) | 23.15 → 43.60 (+88.3%) | 44.95 → 115.54 (+157.1%) | 18.50 → 39.45 (+113.2%) |
| GA | 32 | 42.66 → 96.35 (+125.8%) | 26.60 → 55.65 (+109.2%) | 54.50 → 133.86 (+145.6%) | 20.45 → 63.35 (+209.8%) |
| H1 | 32 | 53.20 → 95.24 (+79.0%) | 26.20 → 51.10 (+95.0%) | 87.77 → 171.14 (+95.0%) | 29.95 → 44.85 (+49.7%) |
| H2 | 32 | 48.82 → 84.94 (+74.0%) | 26.10 → 51.10 (+95.8%) | 63.13 → 158.65 (+151.3%) | 23.60 → 53.05 (+124.8%) |
| H3 | 48 | 38.39 → 76.33 (+98.9%) | 18.85 → 39.40 (+109.0%) | 64.00 → 140.86 (+120.1%) | 23.65 → 47.75 (+111.9%) |

* **Memory cost of P:** pooled median RSS rose +73.5 MiB on Node 26 Node (+130.1 max), +26.8 MiB on Node 26 Chromium (+43.4 max), +93.8 MiB on Node 22 Node, and +33.2 MiB on Node 22 Chromium. Heap rose +59.1, +27.8, +82.9 and +28.5 MiB median respectively. This compares the portable runtime (CH23 BigInt transforms + CH32 math + CH33 cache + envelope) against the legacy native-math runtime; do not attribute the whole difference to the cache alone. CH35 cache-only-vs-no-cache on Windows measured Chromium RSS median +18.1 MiB and Node max +19.1 MiB. Per-job RSS is in `results.json`.
* **Cache activity (P only):** Node 26 Node 23,541,666 calls / 17,064,018 hits / 72.5% hit rate / 6,242,304 evicted entries; Chromium 23,538,154 calls / 17,060,506 hits / 72.5% / 6,242,304 evicted. Node 22 Node 11,832,887 / 8,594,063 / 72.6% / 3,121,152; Chromium 11,769,081 / 8,530,257 / 72.5% / 3,121,152. Cache capacity is 28,672 live entries per player; counts differ slightly by engine/startup as documented in CH35 and are not state invariants.
* **Router overhead (`routerOverhead`):** pure Node 26 benchmark with actual PA Q0 save (700,360 bytes) and its 800,544-byte envelope (+14.3% bytes), 120 iterations: `openLegacy` median 1,683 µs (mean 1,785, p95 2,803); `openPortable` median 3,281 µs (mean 3,657, p95 5,512); `saveLegacyPassthrough` median 0.10 µs (mean 0.26); `savePortableEnvelope` median 2,483 µs (mean 2,686, p95 4,079); `createRoute` median 0.50 µs. End-to-end P save serialization includes this extra payload validation and envelope stringification; a production design should avoid duplicate JSON parsing/envelope escaping, but that is not implemented or qualified here.

**Interpretation:** P is an opt-in ruleset change, not a drop-in faster replacement. On Windows it is slower than L in every career, host and runtime, and uses more memory. This is consistent with CH33/CH35, where the cache reduced portable-vs-portable time by about 38–47% but did not establish portability as cheaper than the original runtime. No UI-speed or production-performance claim is made.

## Arizona, historical trajectories and Linux limitations

* CH32 already departs from historical Node RNG in Arizona (it follows prior browser streams; Node main RNG changes at Q25 and story RNG at Q32). CH33's author Linux run reported Arizona median regressions of 5.5% Node / 1.8% Chromium; CH35 on Windows did not reproduce them (balanced pairs, all saves exact). CH38 did not rerun Linux Node 24.24 or Chromium 158; those results remain unverified. No statement here disproves the Linux observation or claims Linux parity.
* L routes were verified only against the same host's original production baseline. Legacy Node and Chromium trajectories are not asserted equal to each other; the original game has known cross-runtime drift. P is exact across Node 22/26 and Chromium 160 on Windows for all eight careers.
* Only Windows x64, Node 26.14.0/22.24.0, Playwright 1.65.2 and Chromium 160.0.8195.19 were exercised. No Linux, other Chromium, mobile, interactive UI, IndexedDB/localStorage reload, long multi-year stress or native package was tested. CH32's external high-precision mpmath reference was not rerun. Timings are descriptive on a shared desktop with user Chrome processes active.

## Migration and rollback contract

* **No silent migration.** Legacy plain saves always route L; the router never adds metadata or rewrites them. Portable P is created only by an explicit caller-supplied route (`createRoute`/`save(payload, meta)`), and its envelope stores the exact production payload. Opening a legacy save with portable explicitly expected fails `MISSING_ROUTE_METADATA`; opening a portable envelope where legacy is expected fails `RULESET_MISMATCH`; unsupported payload versions (for example v10/v12) under P fail `PAYLOAD_VERSION_MISMATCH` rather than migrating. A future legacy→portable conversion is a ruleset change, not a routing step, and is **not implemented or qualified**; it needs an explicit opt-in flow with its own evidence because trajectories differ (see Arizona above).
* **Provenance must stay with the payload.** A portable envelope is the only portable provenance. Stripping the envelope leaves plain v11 JSON that the unchanged legacy default will accept under L and run with legacy rules — a silent ruleset change. Production integration must store/export the envelope atomically and must never expose an unwrapped payload as a standalone import for portable careers. The envelope carries explicit `ruleset:"portable"`, `version:"ch32-experiment-1"` and positive safe-integer `seed`; the payload itself carries no seed or rules tag. Unknown versions/rulesets and caller expected-version/seed mismatches fail closed; adding a future version requires a new explicit handler and qualification, never fallback to `ch32-experiment-1` or legacy.
* **Rollback.** CH38 changes no production code, saves, tests, workflows or packages; rollback of this lane is simply not integrating `docs/ch38/` and continuing the unchanged legacy default. For a future integration, rollback must keep legacy routing as default and make portable envelopes fail closed with a clear message if the portable handler is removed or disabled. Do **not** "roll back" by unwrapping envelopes and loading them as legacy: no automatic down-migration is defined because it would change rules and can change a trajectory. Export/backup must preserve envelope bytes. Cache contents are disposable and never serialized; changing cache limits or clearing cache must not change saves, but requires requalification.
* **Failure safety.** Any rejected metadata never reaches a loader and leaves the active game unchanged. Payload corruption/refusal should likewise leave the current career untouched; the prototype adds no new save storage path and does not modify existing slots.

## Reproduce and evidence

Use existing repository Playwright (`NODE_PATH=D:/Documents/Republic/Graphics-QA-Dependencies/node_modules`) and Chromium path; no downloads or spending.

```sh
export NODE_PATH=D:/Documents/Republic/Graphics-QA-Dependencies/node_modules
export CHROME=C:/Users/dquan/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe
node docs/ch38/controls.cjs
node docs/ch38/browser-controls.cjs
node docs/ch38/batch.cjs "C:/Program Files/nodejs/node.exe" docs/ch38/raw/node26 <fresh-ref-dir> node26
node docs/ch38/batch.cjs "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe" docs/ch38/raw/node22 <same-fresh-ref-dir> node22
node docs/ch38/analyze.cjs
node --test docs/ch38/check.cjs
```

Replay in a disposable checkout with the published `raw/` moved aside, or place fresh output directories at `docs/ch38/raw/node26` and `docs/ch38/raw/node22`; `analyze.cjs` reads those two paths. Use a fresh reference directory outside Git for temporary baseline/portable save bytes; remove it after validation. Published raw receipts contain traces, hashes, comparisons and metrics. The analyzer checks current source identity and protected paths; a dirty protected file fails validation. Author CH35 raw traces are read from `docs/ch35/raw/` unchanged.

**Published evidence:** `docs/ch38/results.json`, `docs/ch38/controls.json`, `docs/ch38/browser-controls.json`, `docs/ch38/raw/node26/` (32 trials + `_batch.json`), `docs/ch38/raw/node22/` (16 trials + `_batch.json`), and scripts `router.cjs`, `run.cjs`, `batch.cjs`, `controls.cjs`, `browser-controls.cjs`, `analyze.cjs`, `check.cjs`. Author raw receipts were not altered.
