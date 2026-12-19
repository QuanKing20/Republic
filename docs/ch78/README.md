# CH78 — Simulation robustness laboratory

- **Assignment:** #65 comment `7869341039` (CH78); branch `freebuff/ch78-seed-robustness-1219`; owner `fb2-ch78-seed-robustness-1219`; claim `55fad3acaaa87b20f6b01356c5c660a61edbe7ce`.
- **Exact base:** #361 `030478197cabe01faf363b2053718758cb69acda` (CH74 tree; release marker).
- **Status:** draft only, no production merge, no gameplay/RNG/production source edit, no threshold/seed change, no package/graphics change. CH76/CH77 files untouched.
- **Freeze:** `tools/qa/ch78/seed-panel.json`, SHA-256 `e356c94fb1c2972c5d22260c7ece0998da62ab95258d3a57e74a62b49cba1f08`, committed `e5db849f` and posted before any CH78 simulation run.

## Frozen matrix (no seed shopping)

- **Fresh panel:** 24 previously unused seeds `7801`–`7824`, balanced over **3 states** (`OH`, `CA`, `TX`), **both parties** (`D`, `R`), **both career routes** (`office` = natural `strategist`; `citizen` = natural `strategist-citizen`), two replicates per cell.
- **Controls kept separate:** `c601` (OH D seed 601, exact idle productivity fixture policy) and existing holdouts `h301`–`h305` (exact CH69 strategies/seeds 301–305).
- **Revisions:** `b355` `a0131f98988112475cf1d1e230192e51ea3d0f32`; `ch69` `a12db965674d5192788520e3b895c4451d33cee9`; `ch74` `030478197cabe01faf363b2053718758cb69acda` (contains `48788c88`). Same policy code/horizon on all three.
- **Stages:** Q64 = all 24 fresh + 6 controls = 30 jobs; Q160 = fresh `f01,f06,f08,f11` + `c601` = 5 jobs; Q450 = fresh `f01,f08,f09` + `c601` = 4 jobs. Each job under Node 22.24.0 and Node 26.14.0: **234 total runs** (180 Q64, 30 Q160, 24 Q450), all retained.
- **Reproduce:** `node tools/qa/ch78/run.js --stage=q64 --out=docs/ch78/raw --workers=12` (then `q160`, `q450`); `node tools/qa/ch78/summarize.js`; `node tools/qa/ch78/drift-compare.js --out=docs/ch78/drift-probe.json`; `node --test tests/ch78-harness.test.js`.

## Results (distributions, full denominators)

All 234 rows completed: **0 crashed, 0 dead, 0 non-finite/invalid fields, 0 save/load round-trip failures**; every save round trip had `same:true`. Raw: `raw/q64-runs.json|csv`, `raw/q160-runs.json|csv`, `raw/q450-runs.json|csv`; distributions `summary.json|csv`.

### CH74 Node 26 fresh panel (Node 22 has identical metric values; see parity)

| Stage | n | Held any | Held final | Ballot-ready any | Funnel declared any | True reentry any | Wins/Losses | Bills filed/enacted | Productivity min/median/max | Unemployment min/median/max | Inflation min/median/max | Debt %GDP min/median/max |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | --- | --- |
| Q64 | 24 | 24 | 100% | 24 | 10 | 4 | 154/9 | 235/174 | 1.1971 / 1.2235 / 1.2576 | 2.7257 / 5.3248 / 8.0038 | 0.5052 / 1.6006 / 3.4361 | 119.85 / 141.97 / 186.70 |
| Q160 | 4 | 4 | 100% | 4 | 1 | 1 | 69/3 | 109/95 | 1.6887 / 1.7242 / 1.7817 | 3.4773 / 3.8494 / 5.5462 | 1.6291 / 1.9319 / 2.6913 | 111.53 / 116.52 / 121.50 |
| Q450 | 3 | 3 | 66.7% | 3 | 1 | 2 | 122/5 | 199/185 | 4.8645 / 4.9538 / 5.4699 | 4.4128 / 6.3711 / 7.2761 | 1.9715 / 2.3522 / 2.5205 | 150.79 / 167.71 / 184.06 |

- **Story/press variety:** Q64 story kinds 5/10/15 (min/median/max), unique news items 70/70/70, repeat ratio 0.355/0.4265/0.492; Q450 story kinds 5/7/8, unique news 66/70/70, repeat ratio 0.162/0.174/0.188.
- **Save/memory/runtime (Node 26 CH74):** Q64 save 4022/4182.5/4403 KB, RSS median 231 MB, 12.3 s median; Q160 save 5812/5902/6439 KB, RSS median 271 MB, 29.3 s; Q450 save 9019/10716/11548 KB, RSS median 344 MB, 91.6 s. Node 22 median times were higher (17.6 s / 41.6 s / 115.6 s) with identical state/output.
- **Controls (CH74 Node 26 Q64, n=6):** held any 5/6; holdouts specifically **2/5 held** (`h301`, `h305`), **14 wins / 10 losses** (`h302` 0-7, `h303` 0-1, `h304` 2-2). Holdout threshold `>=2` unchanged and existing `career-holdout` passes.
- **Seed 601 Q450 (Node 22 = Node 26):** `b355` 4.403342 / 4.461967 (runtime divergent), `ch69` 3.838060, `ch74` `prod 4.6095613471007955`, `consR 0.7586696210807667`, `u 5.157186`, `inf 2.057034`, `debt 103.2821`. Matches CH74 receipt.

### Paired deltas and four-draw assessment

- **CH69 → CH74, Node 26, Q64 fresh (n=24):** productivity median `-0.001` (range `-0.0133..+0.0109`), unemployment median `+0.1746` (`-4.838..+3.8855`), debt median `+0.886` (`-16.90..+25.86`), wins median `0` (`-2..+1`, 6/24 changed), losses median `0` (`-1..0`, 5/24), held median `0` (`0..+1`, 2/24), enacted median `0` (`-2..+3`, 14/24).
- **CH74 four-draw choice is not an upward productivity outlier:** Q64 fresh median 1.2235 vs CH69 1.2230, Q160 1.7242 vs 1.7307, Q450 subset median 4.9538 vs 5.0384; paired Q64 median delta `-0.001`. It restores the seed-601 >4 fixture (`4.6096` vs CH69 `3.8381`) while remaining inside the frozen fresh distribution. CH74 Q64 fresh held-any 24/24 vs CH69 24/24 and held-final 100% vs 91.7%; wins 154/9 vs 153/14. No broad regression signal on this panel; the holdout change 3/5 → 2/5 remains visible and passes the unchanged `>=2` gate. No correction proposed.

### Cross-runtime and cross-revision parity

- **Same revision Node 22 vs Node 26 (all snapshots every quarter, keys include RNG `R`, `sxr`, economy/politics/story/news):**
  - `b355`: **30/30** Q64, **5/5** Q160, **4/4** Q450 differ; first fresh `f01` at q14 `u` (seed 601 first q4 `u` in q450).
  - `ch69`: **0/30, 0/5, 0/4** — identical across runtimes on every quarter.
  - `ch74`: **1/30** Q64 and **1/4** Q450 differ; 0/5 Q160. The only differing job is `f09` (TX D seed 7809, office route), first at **q39, key `newsH` only**. Inspection: same state/winner/RNG; one news body rounds a vote share **74.4% (Node 22) vs 74.5% (Node 26)**. Display-only residual host-math rounding; no gameplay-state, election-outcome or save divergence on the reported snapshots.
- **Cross revision same runtime:** every fresh row first differs *after* the CH69 story selection change at **q15** (keys `sxr` story RNG, `sxH` story history) for `b355→ch69`, `b355→ch74` and `ch69→ch74`; later gameplay/economy differences follow expected deterministic divergence (no threshold concept for cross-version rows).
- **Remaining `Math.exp`/`Math.log` sites:** static sites remain in gameplay (`campaign.js:45`, `contest.js:13,95,99,100,103,104,113`, `econ.js:94`, `energy.js:57,65,66,106`, `justice.js:46,48`). Bit-level probe over 1,421 `exp`, 900 `log`, 900 `log10` deterministic inputs found **0 differing Float64 results** between Node 22.24.0 and 26.14.0 (`drift-probe.json`). Combined with CH69/CH74 exact quarter parity, no material drift is observed; the single `f09` q39 display rounding shows some host-dependent last-bit path remains, but it does not change state/outcome in this panel. No correction proposed in CH78.

## Verification and limits

- **Harness invariants:** `node --test tests/ch78-harness.test.js` 8/8 pass; existing gates `node --test tests/chamber-v7.test.js tests/chamber-v8.test.js tests/chamber-v82-coherence.test.js tests/chamber-v841-accessibility-closure.test.js tests/productivity-ceiling.test.js tests/career-holdout.test.js tests/ch78-harness.test.js` **34 pass / 0 fail** (`logs/gates.log`). Original thresholds and historical pins were not edited.
- **Read-only guarantee:** CH78 edits only `tools/qa/ch78/`, `tests/ch78-harness.test.js`, `docs/ch78/`; no changes under `src/`, existing gameplay tests, thresholds, package or overlay files. Revision runs use `git archive` extracts in a temp cache; no worktree/source mutation.
- **Limits / unclosed:** All results are the **Node fixture harness (`tests/harness.js` vm)**, not actual browser navigation. A pinned Chromium run on the same policy was not attempted within the 45-minute box; browser navigation evidence remains from CH74. The fresh natural policy (`strategist`/`strategist-citizen`) does not launch higher-office campaigns while an incumbent auto-reelection is active (`campNonSeatAny = 0`); ballot access is reported as ladder ready/legal (24/24 ready at Q64) and funnel-declared records (10/24), while office/campaign reentry is 4/24. No new high-office career route was added post-freeze. Cross-version differences are descriptive, not pass/fail. Other host functions (`Math.pow` is already replaced; `Math.sqrt/sin/cos` and display formatting remain) are outside the exp/log probe. No production merge, default change, spending, security/release acceptance.
