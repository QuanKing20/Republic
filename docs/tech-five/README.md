# Five implemented technology lanes — isolated candidate and developer tools

Exact CH106 #404 source 6483e23aedc39e7775759e4c067369da5ee328f6; repository base #406 188b7c82dee91d35205f192871d8835a9b1c04dd (selector safety). CH106 Library ID libfile_459884ed263c8191b13e6538ed3e8d1b, archive SHA-256 ca05065c58cec1db0526449dab59cc6a15c1e45f7320e89418479c1080661af3. 891 manifest hashes, 892 archive files, 890 bytes-identical members. No actual player data, assets, release defaults or simulation schema changed. No extra spend. No production merge. The two game changes are actual opt-in source replacements in a reproducible isolated builder (not edits to live src/). Three developer tools are directly runnable in the repository. Prior #405 runtime and #399 no-promote codec are independent.

## 1. Incremental shell rendering (tfui=1)

build.py replaces the render0 shell commit in Game/src/ui.js. The new renderer maintains the shell and only retains exact unchanged rail, dossier and command-bar regions. Interactive main view and overlays always rebuilt, current focus/scroll restore stays unchanged. Newly discovered CH59 decorates the rail and bar in a MutationObserver/rAF pass, so the guarded version captures attributes after synchronous wrappers and a double animation frame. Unknown DOM edits force replacement; structural/menu changes use the original full path. This avoids stale or duplicated decoration. Immediate rapid clicks before the known stable snapshot safely fall back. Flag off recreates the original markup.

- 16 actual navigation captures, 16/16 exact rendered app/bar markup, focus and serialized state across base/off/both. 15/16 screenshot byte hashes match. The Draft difference in this exact final run was not retained as screenshots, cause unproven. Four additional independent Draft visits reproduced exact DOM/state/PNG 4/4; these do not erase the original difference. Strict pixel target remains false, independent full visual atlas still required.
- 12 repeated actual same-screen nav control clicks per arm: retained rail/header/bar 12/12 in settled candidate, baseline destroyed them, all views recreated. Synthetic external DOM marker edits repaired all three regions without state changes. Overall stats 30 incremental shell patches, one full shell, 13 rail/28 header/28 command-bar reuse. Median synchronous nav handler 12.15 → 10.15 ms (~16.5% reduction), not end-to-end frame timing or generalized navigation speed. Timing uses both flags, so the gain cannot be fully isolated from the power cache; shell region identity is independently proved. Extra snapshots/rAF work not included in handler samples.
- Initial prototype had no external edit guard; added guard, discovered asynchronous decoration replaced rail/bar each time, then corrected stable snapshot scheduling. Prior attempts retained. No visual promotion until full desktop atlas, independent keyboard/modal/scroll/input checks, long career and alternate renderer checks.

## 2. Dependency-aware developer execution

tools/dev/impact.cjs + impact-trace.cjs: collect actual per-test module resolutions and observed file reads against a clean Git checkout and successful baseline. Bind observed files to SHA-256, Git head and Node version. NUL change inventory preserves rename endpoints. Stale/missing/invalid graph, uncovered-only change or inventory failure runs the full suite. Otherwise execute directly impacted tests first, then **every remaining test** if first wave passes. A true failure stops before unrelated tests. Optional --first is explicitly not acceptance. Do not trust observed dependency closure for omission; browser, dynamic, native and untraced data dependencies are not comprehensive. Trace uses Node CJS internal resolution hook and selected public FS reads; local opt-in, not CI/production.

- 5 new real Git-fixture tests (dependency collection, stale/malformed graph, dirty/failed baseline, actual runner ordering and early failure). Actual tests/dev-selector-failclosed.test.js from #406 and exact selector/paths source in a temporary staged Git repo: traced direct selector dependency, an isolated comment edit selected that test first, then two remaining test files. Full 19 focused tests passed (10 previous selector, 5 impact, 4 handoff). Fixture graph's head is the temporary Git repo, not the full project. No full-repo speed gain or hosted suite claimed.
- npm run test:impact:collect -- /absolute/path/graph.json [optional test paths] (clean baseline, external output path). npm run test:impact -- /absolute/path/graph.json [--workers=4]. node tools/dev/impact.cjs plan /absolute/path/graph.json. No existing npm test or test:changed gate alteration. Collect once per clean baseline; stale graph safely falls back.

## 3. Exact deterministic simulation cache (tfpower=1)

build.py changes Game/src/util.js rPower: exact successful finite x/y pair memoization, bounded 8192 entries with clear-on-cap, no caching errors or signed zeros, no approximation, original CH69 deterministic power implementation unchanged. Runtime-only cache does not enter save or RNG state.
- 24,026 SameValue comparisons including malformed arguments, domain/overflow/underflow, repeated seeded values, bounded cache eviction. 18 paired actual quarter advances across OH, TX, NY warm 0/40/100, serialized state equality incl RNG; three actual Continue pairs.
- Final median tick OH 51.9 → 55.5 ms (6.9% slower), TX 38.75 → 35.35 ms (8.8% reduction), NY 57.85 → 56.8 ms (1.8% reduction). Initial unguarded UI revision (same independent power flag/code) showed ~12% reductions TX/NY and OH cold regression; results vary. No general speedup claim and no default adoption. NY ~144k observed cache hits including warmup. Measure actual p95, memory and independent Node/Windows determinism before release.
- First NY measurement stopped at a genuine election-night overlay intercepting a quarter click. Harness corrected to click actual election skip/continue and story moment controls rather than force interactions or change G. Full panel rerun. This was a test navigation limitation, not a confirmed game failure.

## 4. Adaptive gameplay exploration and replay

tools/qa/tech-five/explorer.cjs is a runnable bounded novelty-directed automated player in a real Playwright browser, complementary to existing QA lab's goal planner and #403 controlled career-path lab, not a replacement. Enumerates visible known game controls, selects novel screens/choices and profile inspection with a per-quarter action limit, handles genuine election/moment/profile dialogs, learns encountered handler counts, records action identity/label/occurrence and before/after state hashes. Unknown modal/control is a failure with local screenshot + partial trace rather than an unsafe blind click. No direct state writes after controlled newGame setup. Replays the exact trace against base and checks state. Only election-night presentation timer G.en.t is removed from replay hash, full hashes also captured. No victory manufactured.

Three officeholder/citizen/organizer seed cases: 65 real clicks, four consequential choice handlers, 12 actual quarters, 5 modal actions; replay of all 65 on original base exact normalized state. Four choices is limited gameplay coverage, not a natural full career or presidency acceptance. Local screenshot-on-failure, JSON trace and bounded action budget make it extensible to rare controls. Next expand by scenario, not blind button clicking.

## 5. Shared knowledge system

tools/dev/handoff.cjs + docs/agent-knowledge/registry.json + docs/COORDINATION.md startup addition + npm dev:handoff. Ten source/evidence-backed reusable lessons with status, scope, known pitfalls and exact next actions. Validate local receipt hashes; external PR heads recorded as fixed references, not verified live by this offline CLI. Topic query returns a compact handoff; path overlap flags relevant draft/hold/local/active claims. Real command outputs in docs/tech-five. Four focused tests cover relevance, overlap boundaries, malformed/duplicate records and stale receipt detection. This is not automatic task dispatch or a live lease service; agents still must read permanent owner directive and verify current #63/#65 and GitHub before claiming or merging.

```sh
npm run dev:handoff -- packet save runtime
npm run dev:handoff -- packet ui visual
npm run dev:handoff -- claim-check src/util.js
npm run dev:handoff -- validate
```

Overlap exit code 3 is advisory, requiring inspection, not proof a developer is active. No additional agent subscription or user data.

## Reproduction of game candidate

Actual game archive from Library; not a new ZIP for user installation. In a fresh scratch directory, place exact archive and extract immutable source once. Set LAB to absolute repository tools/qa/tech-five path and CHROMIUM_EXECUTABLE to installed Chromium (fallback /tmp/chromium). Node 24 and Playwright resolved via existing node_modules/NODE_PATH. No owner browser profile.
```sh
python "$LAB/build.py" /path/Federalis-CH106-Poll-Comparison.zip candidate
python -m zipfile -e /path/Federalis-CH106-Poll-Comparison.zip exact
node "$LAB/runtime-test.cjs" exact/Federalis-CH76-Qualified-Combined-1219 candidate /path/Federalis-CH106-Poll-Comparison.zip
node "$LAB/explorer.cjs" exact/Federalis-CH76-Qualified-Combined-1219 candidate /path/Federalis-CH106-Poll-Comparison.zip both
node "$LAB/explorer.cjs" exact/Federalis-CH76-Qualified-Combined-1219 candidate /path/Federalis-CH106-Poll-Comparison.zip base explorer-walk.json
node "$LAB/draft-recheck.cjs" exact/Federalis-CH76-Qualified-Combined-1219 candidate /path/Federalis-CH106-Poll-Comparison.zip
node "$LAB/gate.cjs" exact/Federalis-CH76-Qualified-Combined-1219 candidate /path/Federalis-CH106-Poll-Comparison.zip runtime.json explorer-walk.json explorer-replay.json
```
PowerShell: use $LAB variable and quotes; use actual absolute paths. Local launch flags only; normal comparison and older save identities unchanged. Gate validates exact archive/source and runtime/trace evidence, 10 negative mutations rejected, does not establish external authenticity or waive visual failure. 15/16 initial pixel hashes remains a hold. Exact full hosted suite, independent review, full visual atlas, owner hardware and production integration not yet completed; no automatic merge.
