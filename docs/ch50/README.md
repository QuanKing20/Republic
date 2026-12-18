# CH50 — Desktop player budget diagnosis and independent V8.4 qualification

- Owner: `fb2-chamber-desktop-budget-1217`
- Branch: `freebuff/chamber-desktop-budget-1217`
- Exact base: `f6e3bb8d64098a07c463a36106e19dc60b63e0dd` (#329)
- Claim marker: `8fedb03409b21f090aa60a110cd9991dc151ee14`
- Claim + preregistration: https://github.com/QuanKing20/Republic/issues/65#issuecomment-7828993921
- Early pushed checkpoint: `4519ec595ad7eaec1c677ac4ac6aa5f830b59d78`
- Scope: independent diagnosis and qualification only. New `docs/ch50/` only. No edits to seeds, thresholds, gates, frozen tests, bots, `src/`, tools, workflows or other lanes. No production merge, no baseline replacement.
- Machine summary: [`analysis.json`](analysis.json). Compact raw receipts are in [`raw/`](raw/).

## 1. Actual runtime and host

| Item | Observed |
| --- | --- |
| Host | Windows 10.0.26300, x64 (Windows 11 Home), local workstation |
| Node 22 | `v22.23.5`, V8 `12.4.254.21-node.57` — official win-x64 ZIP SHA-256 `4a191082e9706866830379d577d2cc8a50c776fcd9436a8d061b063ed0d9a0e3` (hosted matching major version) |
| Node 26 | `v26.14.0`, V8 `14.6.202.34-node.58` |
| Browser | Chromium `159.0.8154.6` (Playwright default used by CH43 panel and package controls) |

## 2. Part A — 753-record budget failure and divergent career decisions

### 2.1 Frozen acceptance tests, original Bot vs explicit DesktopBot

A disposable shadow archive was extracted from this branch (`git archive` of `src tests index.html tools/qa tools/career-bench.js`). In the shadow only, `tools/qa/play/bot.js` re-exports the frozen Bot as `Bot: DesktopBot`; the repository's Bot and tests were not edited.

| Runtime | Arm | Exit | Passed / failed | Notes |
| --- | --- | --- | --- | --- |
| Node 22.23.5 | frozen original Bot | 0 | 13 / 0 | baseline passes |
| Node 22.23.5 | shadow explicit DesktopBot | 1 | 11 / 2 | fails `career-progression` line 109 ("at least one natural career reaches the governorship or the presidency within 16 years") and `runtime-budget` line 25 (`memories stay bounded across the whole roster: 753`) |
| Node 26.14.0 | frozen original Bot | 0 | 13 / 0 | baseline passes |
| Node 26.14.0 | shadow explicit DesktopBot | 0 | 13 / 0 | does not reproduce the two failures on this runtime |

Receipts: `raw/test-node22.23.5-{orig,desktop}.tap`, `raw/test-node26-{orig,desktop}.tap`.

**Key runtime note:** the exact CH45 failure (`753`, limit `< 650`) reproduces on **Node 22.23.5**. On Node 26.14.0 the same DesktopBot run ends at 603 pool records and passes. This is the same Node 22/26 runtime determinism split isolated in CH46; CH49 must qualify the deterministic candidate before cross-runtime acceptance.

### 2.2 Same-seed career decisions: OH / TX / FL, 64 quarters, original vs explicit DesktopBot

Preregistered cases: `ascender` OH D 9001, `networker` TX R 122, `networker` FL R 174. Both arms run fresh processes, same strategies/seeds/runtime.

| Case (Node 22.23.5) | First filing outcome difference | Same state before filing | Consequence | Pool memories (bot → desktop) | Full roster memories (bot → desktop) |
| --- | --- | --- | --- | ---: | ---: |
| OH ascender 9001 | pre-tick q39, Permit Reform Act: bot `ICH=SH`, eligible `[SS]`, rejected; desktop selects `SS`, filed | title, cap 2, eligible, R `-1859881019`, office 3 | extra successful filing; campaign decisions identical (climb ss q35, uss q39, pres q47); both end President (off 2) | 673 → 910 | 1336 → 2232 |
| TX networker 122 | pre-tick q57, Income Tax Cut Act: bot `ICH=SH`, eligible `[USH]`, rejected; desktop selects `USH`, filed | title, cap 2, eligible, R `930446995`, office 4 | both climb gov q57; extra bill changes cash/RNG; at q63 bot wins governor (off 1), desktop loses (off -1) and is out | 619 → 721 | 1215 → 2048 |
| FL networker 174 | pre-tick q36, Living Wage Act: bot `ICH=SH`, eligible `[USH]`, rejected; desktop selects `USH`, filed | title, cap 4, eligible, R `1229669794`, office 4 | bot climbs gov q41 and wins q47 (off 1); desktop not eligible to run at q41 (`viab('gov').s` 0.50 vs 0.92, below strategy's 0.60 gate), runs USS q49, loses seat q55, ends State House (off 0) | 971 → 1052 | 1970 → 1969 |

First full-state divergence after tick: OH `q40`, TX `q58`, FL `q37` (the filing attempt happens inside the previous quarter's actions). Diff paths and action logs are in `raw/first-diff-n22-{OH,TX,FL}.json`; campaign gate probe in `raw/probe-campaign-n22.json`. At every first split the old Bot attempts to file in an ineligible stale chamber and the game refuses; DesktopBot opens Draft as a human would and selects the eligible chamber. No campaign-odds, seed or career tweak was made.

### 2.3 The 753 records: growth, producers, retention, duplicates vs needed history

Exact OH 60-quarter Node 22.23.5 budget career (`raw/budget60-n22-{bot,desktop}.json`):

| Measure | Original Bot | DesktopBot | Delta |
| --- | ---: | ---: | ---: |
| `G.pool` memory records (the assertion's measure) | 597 | 753 | +156 |
| Full roster records (`G.pool` + current chamber/executives) | 1331 | 2226 | +895 |
| Records held by current members (not in `G.pool`) | 734 | 1473 | +739 |
| Attempted / successful filings | 24 / 8 | 12 / 12 | +4 successful |
| `vote` pool records | 366 | 472 | +106 |
| `help` pool records | 96 | 163 | +67 |
| Other kinds (net) | 135 | 118 | −17 |
| Produced `remember()` calls | 1385 | 2278 | +893 |
| Dropped by `prunePool()` | 4 | 4 | 0 |
| Dropped by per-person trim (>100 → 70) | 0 | 0 | 0 |

**Producer sites for `vote`/`help` (Node 22 desktop vs bot):**
- `src/congress.js:92` (`relUpdate`: each member's "voted for/against your bill" at a roll call): 1428 calls vs 756.
- `src/congress.js:270` (`lawOf`: allies who "stood with you to pass" on enactment): 270 vs 173.
- `src/office.js:559` (`lgRemember`: retrospective "voted for …, and it worked/backfired" after outcome): 159 vs 62.
- Other help sources: `office.js:271/272` (endorsement/agreement), `stories.js`, `energyui.js`, `world.js` and `congress.js:260`; `vote` also `congress.js:94` (16/15).

So the 156 extra records are **real additional political history** from four extra successful filings and the bills/roll calls/enactments they produce: more roll-call votes, more passage allies, more retrospective outcome memories. They are not duplicate writes of the same event.

**Identity/dedup classification (`raw/budget60-n22-desktop.json`, `dedup`):**
- Exact duplicates including owner and all fields: **1** extra record in DesktopBot (owner 1544, q13 `betray` b7; 2 extra in original Bot: owners 1544 and 1554). Tiny in both arms and not introduced by DesktopBot; not causal for 753.
- Same owner + kind + weight + text + bill across different quarters: 16 groups / 27 extra records (bot 20 / 37), mostly repeated mentor meetings, rate-case testimony every ten quarters, and campaign appearances. These are separate dated events with independent decayed weights — needed history, not semantic duplicates. Same-quarter groups are exactly the 1–2 exact duplicates above.
- Same owner + `vote`/`help` + same bill with different text/weight: 53 groups / 53 extra (bot 18 / 18). Example Permit Reform Act (bill 299, owner 6): q47 `vote` w3 "voted for your Permit Reform Act", q48 `help` w3 "stood with you to pass Permit Reform Act", q54 `help` w0.6 "voted for Permit Reform Act, and it worked" — three distinct lifecycle events (roll call, coalition on passage, retrospective judgment). Needed history.
- `raw/probe-bill-desktop-299.json` records the bill history (SS passage Q1 2038, SH passage Q4 2038, signed Q1 2039) and the three distinct records.

**Aging/expiry (`raw/budget60-n22-desktop.json`, `aging`):**
- `remember()` appends `{q,k,w,t,b}`; `wt()=w*0.5^((q-e.q)/HL[k])` decays influence (HL 8–30 quarters) but no record expires individually.
- Per-person cap: `if(m.mem.length>100)` keep top 70 by |wt| — **never triggered** in these 60q careers (0 trim events).
- `prunePool()` clears memories only for pool people with `out.q < q-28` and `!keep`; `keep` is true if `hi>=2`, currently in office, `rv`, or **any record with raw `|w|>1`**. Ordinary `vote` (w=3) or `help` (1.2+) records exceed 1, so almost any retired member who ever voted on a player bill is permanently exempt from clearing. Only 2 people / 4 records were cleared (q47) in both arms.
- Retained records for people retired more than 28 quarters: **145 / 753** in DesktopBot (126 / 597 in original). Age distribution DesktopBot: 0–3q 1, 4–11q 118, 12–27q 172, 28–59q 461, 60+q 1. Absolute decayed weight sum 455.45 (bot 210.95); records below |wt| 0.05: 69 (bot 73), below 0.01: 14 (bot 12). Records with bill id 0: 104 (bot 120).
- Thus retention is the budget-pressure multiplier (old, low-influence records stay in `G.pool` forever), while the extra legislative activity is the primary reason the count rose from 597 to 753.

**Classification and recommendation (Part A):**
- **Not proven:** a semantic duplicate defect that explains the threshold failure. Exact duplicates exist but are 1–2 records; repeated-text records are legitimate dated events or distinct bill-lifecycle stages.
- The failure is a **budget/acceptance-policy mismatch plus retention design weakness**: the `<650` threshold was calibrated for the frozen Bot's lower legislative output, the assertion counts only `G.pool` (hiding 1473 current-member records — true full roster is 2226), and retired-pool memories are only cleared when no raw record exceeds |w|>1, which almost never holds after ordinary votes. DesktopBot correctly files where a human would, producing more real laws, votes and memories.
- **No candidate code change was isolated in this lane.** No pruning, limit or threshold change was made to make the test pass. No baseline replacement.
- Recommended owner decision in a separate approved lane: keep the frozen Bot and its visible failures; do not adopt DesktopBot to replace gates. If the owner chooses DesktopBot as the intended acceptance player, define the budget against that player's expected activity and the full roster, and review (a) the `keep`/prune rule for retired records and (b) the minor exact-duplicate write path — with preservation and negative controls, not by trimming records to hit an inherited number. Cross-runtime qualification belongs to CH49.

## 3. Part B — Independent V8.4 ZIP qualification and V8.3 P1 comparison

### 3.1 Exact artifact identity and fresh extraction

| Field | V8.4 | V8.3 reference |
| --- | --- | --- |
| ZIP | `D:/Documents/Republic/Republic-worktrees/chamber-v84-creator-integration/dist/Republic-Chamber-V8.4-1217.zip` | `D:/Documents/Republic/Republic-worktrees/chamber-v83-chart-accessibility/dist/Republic-Chamber-V8.3-1217.zip` |
| Size / entries | `39,655,398` bytes / 801 | `38,307,403` bytes / 788 |
| SHA-256 (before and after fresh extraction) | `a0987ff3ff2db9a29798400811234a64c56b982548232fe5d76f4e3b0bfe6be2` (unchanged) | `c399a6944329dab024965bb485481d8e19a8549c5c1eb80c20e329eb87fef7e5` (unchanged) |
| Manifest schema / revision | `republic-graphics-comparison-v8_4` / `b440d6eb09a516d827931b0f24efff3bda9fa6e1` | `republic-graphics-comparison-v8_3` / `a590114d95f8aa10d86bd2da77cf1063d362c894` |
| Manifest / SOURCES SHA-256 | `5840db75aa1e99863e3b6ec8304ce05f1d4d6fa5f8fca7134937b474aceb9694` / `9dec34c5748f9883df2813dab5fcc14de3848a2331e3f996bd50346b2bd46667` | `f8e30956d5a6155185d7ece6f73ba3e1fb0ebb76a9c794171903cd82e4638c22` / `ac8ef30ddb8a23053189330e9b342ddedeb00d4d1f932502547013dab13836e4` |
| Independent manifest check | 800 hashes: 0 missing, 0 bad, 0 unlisted; on-disk files 801 (includes MANIFEST itself) | 787 hashes: 0 missing, 0 bad, 0 unlisted; on-disk 788 |
| Supplied `verify.cjs` (CH47) | exit 0: `b440d6eb… 800 hashes, V8.4 images, 14 fields, Opening C lock, V7/V6/V5 preserved, CH19/CH22/CH27/CH43 + CH47 creator/info overlays OK` | CH46 already checked `a590114d… 787 hashes`; this run independently rehashed 787/787 |

Receipts: `raw/package-sha.txt`, `raw/package-manifest-v83.json`, `raw/package-manifest-v84.json`, `raw/package-verify-v84.log`. Fresh extractions were made to `C:/Users/dquan/AppData/Local/Temp/ch50-fresh/{v83,v84}` (temporary, removed after checks).

### 3.2 Offline launch, save/import and invalid controls (V8.4 fresh extraction)

Playwright Chromium 159.0.8154.6, offline context, `file://` only (`raw/package-qual-v84.json`, log in `raw/package-qual-v84.log`):

- Offline launch: `START HERE.html` and `Game/index.html` loaded with **0 HTTP(S) requests**, 0 page errors, 0 console errors. Game API present; title `Republic: Political Sandbox`.
- Save: started OH/D/42 career with the game's own `newGame`, advanced 1 quarter (`q1`, R `-577110866`, save 953,934 bytes, SHA `35d966b6…`), saved Slot 1; metadata `CH50 Tester / State Representative / Q2 2027`.
- Reload + load Slot 1 through game loader: `q1`, R `-577110866`, save byte-identical (SHA `35d966b6…`).
- Import valid save via the real `#imp` file input: byte-identical career restored (SHA `35d966b6…`), no page errors.
- Invalid import controls, each attempted through the same file input and `proceed()`: plain text (24 bytes), malformed JSON (22 bytes), unknown version/missing `G` (45 bytes) — all rejected with the game's own messages (`That save could not be read; your current game is untouched.` / `That save is damaged.`), current career q/save SHA unchanged in all three.
- Overall `ok: true`.

### 3.3 Randomized paired P1 comparison (existing `tools/qa/ch43/perf-panel.js`)

Node 26.14.0, Chromium 159.0.8154.6, Windows 10.0.26300 x64, same hardware. Each panel invocation: 3 page runs × 8 screens × 10 rounds + 6 action rounds for each build in the invocation; decode failures 0, errors 0, all actions visible in every run. Four paired invocations in randomized alternating order: **V84→V83, V83→V84, V84→V83, V83→V84**. Identity hashes: V8.3 `ace680b22afbb805c2e597ff0b3ecb8dc9df3b06c415533f1ca55a553097598a`, V8.4 `450033e9ee08bb3ca71ec60dbc503ee933b1cc6216a33a2aab1e4bd7ff1f9293`.

| Build | Render p95 across 4 paired runs (worst screen) | Frame p95 across 4 paired runs (worst screen) | Action visible p95 across 4 paired runs (worst action) | Paired-run median (render / frame / action) | Errors / decode |
| --- | --- | --- | --- | --- | --- |
| V8.3 | 10.2, 7.2, 10.3, 9.3 ms (worst 10.3 ms Office) | 67.1, 67.1, 81.2, 83.3 ms (worst 83.3 ms People) | 36.1, 36.4, 37.3, 36.5 ms (worst 37.3 ms `state-select-rank`) | 9.75 / 74.15 / 36.45 ms | 0 / 0 |
| V8.4 | 11.8, 8.5, 7.7, 8.9 ms (worst 11.8 ms Office) | 83.3, 67.7, 67.5, 80.2 ms (worst 83.3 ms People) | 38.6, 36.3, 38.2, 36.4 ms (worst 38.6 ms `state-select-rank`) | 8.70 / 73.95 / 37.30 ms | 0 / 0 |

Per-run medians favor neither build consistently: render medians 9.75 vs 8.70 ms, frame 74.15 vs 73.95 ms, action 36.45 vs 37.30 ms. Both remain far inside the P1 targets; no speedup or regression is claimed from these single-host runs. Raw: `raw/perf-paired-{1..4}.json`, `raw/perf-summary.json`.

### 3.4 Measured peak working set (isolated runs, explicit caveats)

Four isolated single-build panel invocations with the CH46 PowerShell process-tree sampler, alternating order V84, V83, V83, V84 (`raw/perf-iso-*-mem.json`, `raw/perf-summary.json`):

| Run | Build | Peak summed WorkingSetSize | Samples / elapsed | Worst render / frame / action p95 |
| --- | --- | ---: | --- | --- |
| 1 | V8.4 | **1063.77 MiB** | 34 @150 ms / 16.73 s | 10.5 / 66.4 / 35.3 ms |
| 2 | V8.3 | **1067.04 MiB** | 34 / 16.70 s | 9.4 / 83.3 / 36.5 ms |
| 3 | V8.3 | **1049.23 MiB** | 33 / 16.53 s | 9.6 / 83.4 / 38.2 ms |
| 4 | V8.4 | **953.82 MiB** | 39 / 16.88 s | 10.5 / 66.7 / 34.9 ms |

Both builds showed 0 errors/decode failures and all actions visible. The ranges overlap (V8.4 953.82–1063.77 MiB; V8.3 1049.23–1067.04 MiB), so these runs do **not** show a memory difference between builds. Caveats: value is the sum of Win32_Process `WorkingSetSize` for the launched Node + Playwright/Chromium process tree, sampled about every 150 ms (not an exact high-water mark); shared pages (Chromium children, OS DLLs) may be double-counted; runs were sequential, not simultaneous; `childExitCode` serializes as `null` in the sampler JSON while the panel logs show complete valid output and exit success. One host only; absolute timings are not comparable to CH46 or author numbers.

## 4. Files and reproduction

- `memory-trace.cjs` — read-only `remember()`/`prunePool()`/player-call wrapper for one case and arm; writes per-quarter rows, attempts, decision log, producer sites, role counts, dedup and aging.
- `first-diff.cjs` — original vs DesktopBot side by side, first full-state diff paths and actions/attempts per quarter.
- `probe-bill.cjs`, `probe-campaign.cjs` — bill lifecycle and campaign viability-gate probes.
- `summarize.cjs` — combines trace receipts; `build-analysis.cjs` writes `analysis.json`.
- `package-manifest.cjs` — independent manifest/payload hash check; `package-qual.cjs` — offline launch/save/import/invalid controls.
- `run-perf.cjs` — randomized paired P1 + isolated peak working-set runs using the existing CH43 panel from the frozen worktree.

Commands used (Git Bash):

```sh
node docs/ch50/memory-trace.cjs OH desktop docs/ch50/raw/budget60-n22-desktop.json 60
node docs/ch50/first-diff.cjs OH docs/ch50/raw/first-diff-n22-OH.json
node docs/ch50/summarize.cjs > docs/ch50/raw/summary.json
node docs/ch50/build-analysis.cjs
node docs/ch50/package-manifest.cjs <fresh-v84-extract> docs/ch50/raw/package-manifest-v84.json
NODE_PATH=<playwright-node_modules> node docs/ch50/package-qual.cjs <fresh-v84-extract> docs/ch50/raw/package-qual-v84.json
NODE_PATH=<playwright-node_modules> node docs/ch50/run-perf.cjs <frozen-worktree> <fresh-v83>/Game <fresh-v84>/Game
```

## 5. Constraints check

- [x] No edits to seeds, thresholds, gates, frozen tests, bots, `src/`, tools, or other lanes; protected diff empty against base.
- [x] No pruning/limit changes to pass, no baseline replacement, no career tweaking.
- [x] CH45 first divergence and campaign differences traced; record producers, identity/dedup, aging/expiry and full roster growth quantified; needed history vs duplicates distinguished.
- [x] No semantic duplicate defect proven as cause; causal recommendation only.
- [x] Exact V8.4 ZIP SHA verified before/after fresh extraction with manifest, offline launch, save/import/invalid controls.
- [x] Randomized paired V8.3/V8.4 P1 8 screens / 4 actions / 4 alternating runs + peak working-set caveats.
- [x] Checkpoints, raw evidence, draft PR, completion receipts in #63/#65; no production merge.
