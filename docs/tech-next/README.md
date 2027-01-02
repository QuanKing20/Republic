# Technology successor: real starts, isolated runtime measurement, live handoff and combined cache fix

Base #409 exact `addcb4b70cab0a55fcce4781de279050ffd8bca8`; includes the exact nine disjoint paths from #410 `ec1538f1fbb8696fee5212c86f63baac1ca5af4f`. Both descend from #406 `188b7c82dee91d35205f192871d8835a9b1c04dd`; #409 hosted tests failed one inherited stale prose-only assertion, #410 corrects it without weakening evidence-file selection. #410 applicable hosted audit 50544751216, studio 50544751242, QA 50544751200 and tests 50544751191 passed as checked 2026-12-19. Combined tree requires its own hosted testing and independent acceptance; no production merge. Source game remains exact CH106 #404 `6483e23aedc39e7775759e4c067369da5ee328f6`, archive SHA256 `ca05065c58cec1db0526449dab59cc6a15c1e45f7320e89418479c1080661af3`. Reproducible builders modify only util.js and the #409 UI shell; 890 unchanged members, no player data/art/schema edits. New choices opt-in; keep production flags off.

## Simulation: profile and implement two alternative exact optimizations
Profile eight direct simulation quarters per controlled start after zero/40/100 warmup ticks in OH/TX/NY, observing real rPower arguments: 113,770 calls; 38,544 trivial cases (33.9%); 23,483 repeat nontrivial pairs, common exponents .6/.35/1.25. Counts are diagnostic, not speed measurements. `profile.cjs` is the reproducible profile.

**Partitioned candidate:** new bounded per-exponent FIFO caps totaling 8192; bypass cheap/invalid/negative/nonfrequent exponent calls; no whole-cache clearing, single get on hit, original deterministic math on miss, cache not persisted. Full vectors 52,824 SameValue checks including exceptions and eviction. Actual 10 quarter triplets per state, all full serialized G/R byte hashes equal, all three Continue triplets exact.

| State | Base p50 ms | #409 p50 ms | Partition p50 ms | Base / partition p95 ms |
|---|---:|---:|---:|---:|
| OH | 59.15 | 53.85 | 56.35 | 87.6 / 94.1 |
| TX | 38.35 | 32.95 | 33.80 | 84.1 / 57.6 |
| NY | 45.20 | 49.20 | 42.55 | 101.7 / 78.6 |

The new medians are 4.7%, 11.9%, 5.9% lower than base, but OH tail is slower and old cache is faster in two cases. n=10 nearest-rank p95 is the maximum; high variation. Partition used JS heap after CDP collection ~0.37–0.46MB more than raw; not renderer process RAM. A separate scalar experiment's partition arm also regressed OH/TX; no robust speed claim or default promotion. Cache stats fast field legacy placeholder; actual fast count is in profile.json.

**Scalar candidate:** `build-scalar.py` retains original raw power and implements exact scalar arithmetic for ddAdd/ddMul/ddScale (same expression ordering, no approximation), reducing intermediate pair allocations. No memoization in scalar path. 73,347 SameValue comparisons over normal/extreme binary exponents, negative/invalid inputs and common powers, six interleaved timed 24,000-call microbench repeats after warmup: median 31.15→25.15ms (19.3% component reduction). 24 actual quarter triplets and three Continue triplets exact. Actual p50 OH 54.5→57.0ms, TX 39.55→40.9ms, NY 47.55→43.6ms; OH tail worse (115.7→141.4ms). Hold scalar as alternative; do not combine unqualified optimizations. Browser/Node/Windows cross-engine deterministic and performance acceptance not yet complete.

## UI: isolated actual timings and screenshot capture
UI-only flag, no power flag, 16 navigations base/UI; exact saved state, DOM and focus on all 16, captured 32 real screenshots to captures/ locally and hashes recorded in perf.json. All 16 PNG hashes match, including Draft. Prior #409 mismatch remains unexplained; do not retroactively erase it. Actual synchronous navigation median 4.55→4.35ms and p95 21.7→15.4ms. Two requestAnimationFrame boundaries median 35.9→39.15ms (slower), p95 101→78.9ms. n=16 p95 is maximum. JS used heap after collection 5,575,596→5,621,204 bytes. Not real presented-frame FPS, not full atlas, not all keyboard/modal/scroll/input cases. Keep isolated renderer pending full independent hardware/atlas gate. No images changed.

## Actual GUI gameplay exploration
`explore.cjs` creates two new careers using all six actual wizard steps (portrait, name, age, start, state, world seed). Fixed browser Date for repeatable wizard cosmetic defaults, no G/R mutation or direct newGame setup. Explorer covers 117 real gameplay actions: 48 nav, 24 nested view, 10 inspections, 14 actual choices, 9 modal controls, 12 quarter advances; 65 per-case semantic controls (34+31, not global unique count). Replays 117 actions on original CH106, matching initial/each/final normalized hashes (only election presentation timer G.en.t deleted; full hashes retained). 26 wizard actions across two starts. Actual per-case wizard counts are recorded separately and not included in 117. Two six-quarter careers, not full natural career progression/presidential acceptance. Explicit allowlist, unknown controls inventory, bounded moves per quarter, visible-only modal handling, partial trace and screenshot on failure. Earlier timeout selecting a profile during dynamic display changes; settled three rAF and refined visibility inventory, rerun succeeded. Not confirmed game defect. Historical failure retained. Work does not overlap #403 career holdout; focus nested control breadth rather than eligibility or victory.

## Shared knowledge and combined developer tools
`npm run dev:handoff:live -- runtime --scope src/util.js` uses existing authenticated GitHub CLI to fetch current recent #63/#65 checkpoints and all pinned PR revisions in one bounded read-only GraphQL request; detects drift, exposes draft/state, exact URL and recent comments as data, rejects missing repo/head/ledger/errors. Historical local receipt hash validation still applies to the full registry. 64-bit comment IDs represented as strings (`fullDatabaseId`, see https://docs.github.com/en/graphql/reference/issues). No tokens printed, shell false, no writes to GitHub or local claims, no scheduler. Exit 2 no live data, exit 3 drift/overlap, neither is acceptance. Eight focused tests; actual command here failed closed because cloud gh has no login. Live authenticated endpoint on developer Windows remains unverified; no login or owner intervention requested. Coordinator used GitHub connector to inspect actual ledgers and hosted results separately, not a claim of CLI success.

Exact #410 blobs included without modifications; combined #409/#410/new live handoff six focused test files: 61/61 pass after restoring missing exact src/congress.js for triage in partial staging (first run 60/61; not a product regression). No full local repo claim. Dependency impact still always runs remaining tests; no whole-repo time savings established. No automatic installation or startup rollout. User cost $0.

## Reproduce (clean scratch, exact archive)
```sh
python "$LAB/../tech-five/build.py" CH106.zip previous
python "$LAB/build.py" CH106.zip partition
python "$LAB/build-scalar.py" CH106.zip scalar
python -m zipfile -e CH106.zip exact
node "$LAB/profile.cjs" exact/Federalis-CH76-Qualified-Combined-1219 previous CH106.zip
node "$LAB/perf.cjs" exact/Federalis-CH76-Qualified-Combined-1219 partition previous CH106.zip
node "$LAB/scalar-test.cjs" exact/Federalis-CH76-Qualified-Combined-1219 scalar partition CH106.zip
node "$LAB/explore.cjs" exact/Federalis-CH76-Qualified-Combined-1219 partition CH106.zip both
node "$LAB/explore.cjs" exact/Federalis-CH76-Qualified-Combined-1219 partition CH106.zip base natural-walk.json
node "$LAB/gate.cjs" exact/Federalis-CH76-Qualified-Combined-1219 partition scalar previous CH106.zip /path/to/receipts
```
Node 24.24.0, local Chromium/Playwright, desktop 1440x900, independent clean browser contexts, exact sources; `LAB` absolute tools/qa/tech-next path, `CHROMIUM_EXECUTABLE` optional path (default /tmp/chromium). No cloud spend. 8 mutated evidence controls rejected. Full independent acceptance, exact combined hosted evidence, natural careers, Windows, p95 larger sample and high-resolution atlas remain pending.
