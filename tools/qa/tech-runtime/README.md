# TECH-RUNTIME — background saving and stable offline desktop lab

Local qualification only, no release approval or production migration. CH106 comparison #404 exact head 6483e23aedc39e7775759e4c067369da5ee328f6, Library libfile_459884ed263c8191b13e6538ed3e8d1b (Republic-CH106-Poll-Comparison.zip); archive SHA-256 ca05065c58cec1db0526449dab59cc6a15c1e45f7320e89418479c1080661af3; all 891 manifest hashes and 892-input-file inventory verified. This work extends the prior CH98 isolated transaction system #393, not the rejected #399 combined codec experiment. No assets, existing save records or native simulation outcomes changed. The bounded lab modifies preview.js, save-browser.js and sim.js in a separate extracted copy; 889 files unchanged plus its new build receipt. Original CH106 manifest remains historical. No automatic migration or live database access.

## Actual implementation

- Existing compare-and-swap IndexedDB transactional writes and immutable capture-time worker now run on exact CH106 in dedicated `republic-techruntime-ch106-v1` database. Only `techsave=1` on HTTP 127.0.0.1 activates. Old preview or production storage remains separate; use explicit JSON export/import only.
- **New bounded queue**: no more than three pending snapshot writes per tab. A fourth quarter click is refused **before** advancing simulation; a saturated manual save returns false before capturing/queuing. An explicit wait notice is shown on the active screen. No autosave is silently dropped; after capacity returns retry the action. User's normal file:// build remains off.
- **New offline fixed-origin launcher**: binds only 127.0.0.1:47719, fails on port conflict, serves verified in-memory Game asset allowlist only, accepts GET/HEAD, rejects wrong Host/Origin and traversal/unlisted files. Original pinned manifest, every asset hash and three permitted replacements checked before serving. Local read-only static server; no Internet proxy, write API or upload endpoint. Fixed origin means orderly browser and server restarts retain IDB. The test uses a temporary browser profile; no personal data. Do not use a different port to access the same save.

## Paired browser benchmark

Six actual quarter button clicks per arm per career, three seed/warmup cases, 54 calls per candidate revision. 1440x900, 6 balanced execution permutations, separate fresh contexts, actual captured exact hashes of live and committed states across all arms. Starting setup uses newGame + tick(1) to warm disposable careers, not natural player progression. NO comparison across different machines/viewport. Timings: handler = synchronous nq call; frame = first requestAnimationFrame callback after handler; commit = elapsed sv submission to acknowledged result (includes UI refresh in IDB arms, not a direct disk latency measure). Browser process local measured; no claim of FPS or paint completion. Median ms per 6 calls, final bounded build:

| Career | Legacy handler | IDB no worker | IDB worker | Worker reduction | Legacy vs worker commit |
|---|---:|---:|---:|---:|---:|
| OH Q8–14 | 177.4 | 88.8 | 93.1 | 47.5% | 96.3 → 144.2 |
| TX Q40–46 | 188.7 | 92.5 | 75.0 | 60.3% | 130.1 → 165.1 |
| NY Q120–126 | 289.1 | 124.2 | 114.8 | 60.3% | 229.9 → 334.5 |

Median of three per-career worker reductions 60.25%; all pass 25% exploratory responsiveness threshold. **Commit acknowledgment got slower with worker** in all three cases: improved responsiveness is not faster durability. IDB without worker outperformed worker on short-career handler in this run, and acknowledged commits more quickly. Worker is explicit; benchmark both modes on owner hardware before making default. Late raw save ~5.47M characters; exact localStorage packed and IDB plain state parity, successful actual Continue in every arm. Across unbounded and bounded versions: 108 actual timed clicks, 36 three-way exact-state paired rows, 18 real Continue checks. Two failed early benchmark attempts were caused by the observation harness invalidating CAS read authority via store.read(observe:false); fixed by reading the raw database using an independent non-mutating IndexedDB reader. Retained console failure receipts. Not a product bug or proof of full game acceptance.

## Safety and persistence

Each candidate reran ported #393 safety panel: 18/18 cases, zero captured page/request errors. Four manual race and four stale confirmation race rows; two synthetic quota failures, two invalid records, two default-off exact state/DOM and quarter parity, two four-quarter autosave/import/Continue rows, unsupported file-origin fail-closed, and new worker-backlog recovery. The backlog test holds three worker responses, then delivers them in reverse order; latest snapshot commits in request order and exact revisions. Deliberately terminate a subsequent pending worker; prior committed save remains, live state retained, error visible, new worker saves and quits, Continue exactly restores that state. Bounded version additionally blocks fourth real quarter click and manual slot save while three snapshots pending; no state/slot change. Full gate validates paired sample inventory, receipt predicates, mode/revisions/hashes, exact source inventory; 14/15 synthetic negative controls rejected for unbounded/bounded respectively. These checks do not establish independent provenance of every claimed event. Launcher test verifies 8 HTTP request statuses, fixed-port conflict, tampered manifest and asset rejection, separate previous-preview sentinel, exact actual Continue after orderly server AND persistent browser process restart.

## Reproduce

Use fresh scratch, exact archive, Python 3 and Node 24 with Playwright and installed Chromium (CHROMIUM_EXECUTABLE; fallback /tmp/chromium). Resolve Playwright e.g. NODE_PATH to checkout node_modules. Set LAB to absolute tools/qa/tech-runtime path. Commands run inside scratch, never against owner's live browser profile.

```sh
mkdir -p input exact
# Put original ZIP into input/ before running.
python "$LAB/build.py" input/Republic-CH106-Poll-Comparison.zip candidate
python -m zipfile -e input/Republic-CH106-Poll-Comparison.zip exact
python "$LAB/bounded.py" candidate candidate-bounded
node "$LAB/benchmark.cjs"
node "$LAB/safety.cjs" candidate exact/Republic-CH76-Qualified-Combined-1219 safety.json
node "$LAB/gate.cjs" input/Republic-CH106-Poll-Comparison.zip exact/Republic-CH76-Qualified-Combined-1219 candidate benchmark.json safety.json
RUNTIME_CANDIDATE=candidate-bounded RUNTIME_RECEIPT=bounded-benchmark node "$LAB/benchmark.cjs"
node "$LAB/safety-bounded.cjs" candidate-bounded exact/Republic-CH76-Qualified-Combined-1219 bounded-safety.json
node "$LAB/gate.cjs" input/Republic-CH106-Poll-Comparison.zip exact/Republic-CH76-Qualified-Combined-1219 candidate-bounded bounded-benchmark.json bounded-safety.json
node "$LAB/launcher-test.cjs" candidate-bounded
# Developer-only opt-in lab: after qualification, start in a dedicated test browser/profile.
node "$LAB/launcher.cjs" candidate-bounded
```

For PowerShell, set environment vars via `$env:RUNTIME_CANDIDATE='candidate-bounded'` and `$env:RUNTIME_RECEIPT='bounded-benchmark'` before running Node. Keep launch server terminal running; browser address printed by launcher. Close after all saves committed; verify export before migration. The same fixed port + same profile persists, no automatic migration. Do not use the lab for an important career.

## Outstanding acceptance

Hosted regression suite, independent actual owner Windows 11/Chromium check and full visual/interaction atlas with storage notice, old-format migration, real quota exhaustion, abrupt OS crash/power loss, browser storage eviction, other browsers, production packaging/wrapping and recovery UX. Need confirm cross-tab behavior when two server instances attempted on OS and alternate browser sessions. Queue bound applies only to tested UI requests, not arbitrary injected script. Stable origin has no authentication and is local only; not an Internet server. No live save migration and no default enablement until independent gates pass. #399 codec remains no-promote. Existing development selection/cache tooling already exists; no second framework required.
