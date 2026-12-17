# Republic · CH30 — First V7/V8 technical rubric baseline (rubric v1.0)

**Scope:** technical benchmark of the exact frozen V7 and V8 packages against rubric v1.0 (#311), prioritizing G1–G3, R1–R2, D1–D2 and S1. No source, test, workflow, save or package was modified. Review/evidence only; no merge.

**Authorship conflict (disclosed):** FB2 authored the CH26 career diagnosis (probe only, no production change) and this CH30 bench. FB2 did not author the V7/V8 packages, their verify tools or the inherited test suites. All grades below are **provisional author-reported evidence**; `independentlyVerifiedCoverage = 0/100`. Independent review is still required. CH31 owns visual/UX grading; those criteria are **U** here.

## Frozen packages and benchmark contract

| Build | ZIP path (local, unmodified) | Bytes | ZIP SHA-256 | Manifest revision | Release head |
|---|---|---:|---|---|---|
| V7 | `D:/Documents/Republic/Republic-worktrees/chamber-v7/dist/Republic-Chamber-V7-1216.zip` | 36,438,747 | `d305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e` | `05e6089ce4b47c0442fee91643a3963030562df1` | `e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b` |
| V8 | `D:/Documents/Republic/Republic-worktrees/chamber-v8-final/dist/Republic-Chamber-V8-Final-1217.zip` | 38,243,420 | `86523598d02513f4dd701e6314dbab1aff9b5dbe9f6778339faa5f54fad9e488` | `3de1d4840793c3c0375c2f729e833a5b6eb2f183` | `156f6d1efd98c27453448afc173e7e9ff5dcf71f` |

Conditions: Windows x64, Node 26.14.0 for unit/package checks; Node 22.24.0 and Node 26.14.0 for the frozen career holdout; Chromium via Playwright `offline: true`, file:// on fresh extractions; exact release checkouts `e1c3474e8` (V7) and `156f6d1e` (V8) for inherited tests; preregistered panel on #65 (comment 7817984400). Preregistered before measurement; all rows included.

## Results

### D2/D1 — provenance, extraction, offline launch

- ZIP size and SHA-256 match the published values for both builds.
- Fresh single extraction: V7 770 files, 769/769 manifest hashes match; V8 784 files, 783/783 match. Only `MANIFEST.json` is unrecorded (normal); no nested ZIP. Manifest revisions exist in Git.
- `Game/` vs exact Git revision trees: V7 582 exact, 2 CRLF-only, 5 content diffs, 27 generated/absent; V8 580 exact, 6 CRLF-only (incl. `src/lg-paper.css`), 5 content diffs, 27 generated/absent. The 5 content diffs are the documented `build.py` patches (`index.html`, `src/menu.js`, `src/save-browser.js`, `src/sim.js`, `src/ui.js`: preview storage isolation, preview dispatcher/rail, IDB off in package); the 27 absent repo files are preview assets copied into `Game/src` by the build. Every packaged byte is covered by MANIFEST hashes.
- Shipped `verify.cjs` on fresh extraction: **exit 0 on both** (V7: 769 hashes, 154 images, 13 fields, Opening C lock, V6 preserved, shell/Executive/People/Courts/Stories/Laws/Drafting + refinement interactions; V8: 783 hashes, 14 fields, Opening C lock, V7/V6/V5 preserved, CH19/CH22 national screens, shell/Executive/People/Courts/Stories/Laws/Drafting + refinement interactions).
- Corrupt-payload negative control: appending one byte to a disposable extraction makes the shipped verifier fail before launch on **both** (logs `verify-v7-neg.log`, `verify-v8-neg.log`).
- Offline launch (`offline.cjs`): START HERE gallery loaded 43/43 (V7) and 49/49 (V8) images that have a `src` (1 empty lightbox placeholder each), 0 HTTP requests, 0 page/console errors, no horizontal overflow at 1440. Game: `newGame` → `saveText` → `loadText` exact at start and after one quarter; legacy `legacy-264.json` loads, reports `G.me.nm = Tester`, and reloads offline (both).
- Exact-head hosted checks: V7 has 13 workflow runs (7 success / 1 failure / 5 skipped); the failing `tests` run (49925909848) has two failed shards — shard 3/4 fails V7 source pin `src/lg-paper.css` expected `2d27f4c6…` actual `9dcf9d89…` (CRLF checkout hash vs LF; local Windows passes, Linux hosted fails), shard 4/4 fails the frozen holdout. V8 has 11 workflow runs (5 success / 1 failure / 5 skipped); the failing `tests` run (50007939137) fails only shard 1/4 on the frozen holdout. Workflow applicability differs (13 vs 11 runs); counts are not quality grades.

### Inherited gates (unmodified tests, exact release checkouts)

| Suite | V7 | V8 |
|---|---|---|
| Preregistered files | 30 | 35 (5 V8-only: `chamber-v8`, `natview-hardening`, `natview-v8-a11y`, `natview-v8-compat`, `natview`) |
| Tests pass / total | **189 / 190** | **220 / 221** |
| Failed | only `career-holdout-node22` (3/4; line 43 `passive and noisy play is not ejected from every office (1 of 5 hold one)`) | identical single failure |
| Node 26 frozen holdout | 4/4 pass | 4/4 pass |
| Chamber/source | `chamber-v7` 4/4 | `chamber-v7` 4/4, `chamber-v8` 5/5 |
| G2 decisions | election-consequence 3/3, record-term 4/4, office-decisions 7/7, e2e-legislation-slice 3/3, governor-approval-integration 2/2, courts-jurisdiction-decisions 2/2 | identical pass |
| S1 invariants | election-integrity 2/2, seat-integrity 5/5, bill-integrity 8/8, sim-lane-fiscal 40/40, govlimits 8/8, govterms 3/3, courts-justice-state 2/2, courts-justice-lifecycle 5/5, justice-baselines 1/1 | identical pass |
| R1 saves/imports | autosave 4/4, save-gov-integrity 10/10, release-import 4/4, import-confirmation 3/3, nominee-save 7/7, desktop-security-closure 5/5 | identical pass |
| G1 other career | career-progression 12/12, career-gate 27/27, career-coverage 4/4, career-continuity 3/3, career-dual-office 3/3, career-endurance-200 1/1 | identical pass |

### Preregistered natural-career panel (G1/G3, Q64, Node 26, identical on both builds)

5 strategies × 6 fixed jobs (`OH/D/401`, `TX/R/402`, `NE/D/403`, `KY/R/404`, `VT/D/405`, `CA/D/406`), `tools/career-bench.js` `one()` with `saveAt`; workers 4; 30/30 completed, 0 failed, 21/30 distinct trajectories, invariants 30/30, 0 crashes/errors, save roundtrip 30/30 on both builds.

| Strategy (group) | Held office | Wins | Losses | Elections | Top office reached (6 seeds) |
|---|---:|---:|---:|---:|---|
| statesman (strategic) | 5/6 | 30 | 11 | 41 | State House, U.S. House, State House, U.S. Senate, U.S. Senate, President |
| grassroots (strategic) | 6/6 | 32 | 3 | 35 | State House ×6 |
| cautious (passive) | 1/6 | 13 | 8 | 21 | State House ×6 |
| chaos (noisy) | 5/6 | 33 | 8 | 41 | State House ×6 |
| idle (passive) | 3/6 | 17 | 31 | 48 | State House ×6 |
| **Total** | **20/30** | 125 | 61 | 186 | strategic 11/12; passive/noisy 9/18 |

Identical results on V7 and V8 (gameplay source is common; V8 adds national-screen presentation). The frozen Node 22 holdout remains red on both; the Node 22 vs Node 26 near-tie is the documented CH26 runtime-sensitive failure, not newly introduced by V8.

## Rubric v1.0 scorecard (provisional; observed subset only)

Weights are rubric weights. `Earned = weight × grade / 4`. Grades apply to both builds except D2 (V7 2, V8 3). Unmeasured criteria are **U** and are excluded from rated weight.

| ID | Criterion | Weight | V7 | V8 | V7 earned | V8 earned | Evidence / rationale |
|---|---|---:|---:|---:|---:|---:|---|
| G1 | Career progression & office access | 8 | 2 | 2 | 4 | 4 | 189/190 & 190/190 common tests; panel 30/30 invariants; late paths reach President/U.S. Senate. Required frozen Node 22 holdout fails (line 43), capping below 3. |
| G2 | Agency & consequential decisions | 7 | 3 | 3 | 5.25 | 5.25 | Decision/legislation/executive tests pass; shipped verify records real Carry/Keep, Sign/Veto, bill analysis, dossiers with save purity. No independent multi-quarter counterfactual panel → not 4. |
| G3 | Depth, challenge & replayability | 6 | 2 | 2 | 3 | 3 | 21/30 distinct trajectories, no crash/softlock, roundtrip 30/30; but idle holds office 3/6 and chaos 5/6 (CH26 diagnosis: weak approval weight, declared-by-default candidacy) = material challenge shortfall; no independent playtest → not 3/4. |
| S1 | Political/world model invariants | 6 | 3 | 3 | 4.5 | 4.5 | All preregistered election/seat/bill/fiscal/authority/courts invariants pass; holdout world-consistency and panel invariants pass. No independent mutation controls for 4. |
| R1 | Save preservation & recovery | 6 | 3 | 3 | 4.5 | 4.5 | Save/autosave/import/nominee/security tests pass; verify save purity; offline roundtrip exact; legacy save loads; panel roundtrip 30/30. No repeated cross-host/adversarial recovery holdouts for 4. |
| R2 | Regression & operational robustness | 5 | 2 | 2 | 2.5 | 2.5 | No crashes/broken actions/state corruption; package verify 0; 29/30 & 34/35 files exit 0. Required gates red: Node 22 holdout on both; V7 also hosted source-pin failure (2 shards failed vs V8 1). |
| D1 | Installation/offline package | 3 | 3 | 3 | 2.25 | 2.25 | Fresh extraction, offline Chromium launch, gallery assets, packaged controls via verify.cjs, save/load and legacy import all pass. No independent clean-machine/path edge cases for 4. |
| D2 | Provenance & distribution integrity | 2 | 2 | 3 | 1 | 1.5 | ZIPs/manifests/revisions match and verifier rejects corruption on both. V7 source pin is not platform-reproducible (Linux hosted assertion expects CRLF hash); V8 source integrity accepts LF/CRLF and clears hosted failure. No independent rebuild/extraction matrix for 4. |

Totals (do not round intermediates): **V7** earned 27 / rated weight 43 → observed 62.7906976744186% of the rated subset; whole-index possible interval **[27, 84]**. **V8** earned 27.5 / 43 → observed 63.95348837209302%; interval **[27.5, 84.5]**. Rated coverage: **43/100** (G1–G3, S1, R1–R2, D1–D2); independently verified coverage: **0/100**; unrated weight 57 = G4 (4), V1–V4 (25), S2 (5), S3 (4), R3 (4), U1–U2 (10), P1–P2 (5).

Category bars (earned/rated weight; 100% = full category weight; `░` = unrated remainder):
- Gameplay (G1–G3 rated 21/25): V7/V8 `███████████░░░░░░░░░░░` 12.25/25 (12.25/21 rated); G4 unrated.
- Simulation (S1 rated 6/15): `███░░░░░░░░░░░░` 4.5/15 (4.5/6 rated); S2/S3 unrated.
- Reliability/security (R1–R2 rated 11/15): `█████████░░░░` 7/15 (7/11 rated); R3 unrated.
- Distribution (D1–D2 rated 5/5): V7 `██████████░░` 3.25/5; V8 `███████████░` 3.75/5.
- Visuals, UX/accessibility, Performance: `░░░░░░░░░░` 0/40 rated (unmeasured here; not evidence of zero quality).

V7→V8 delta across common rated criteria (fixed rubric, panel and package settings; 43 common weight): **all grades equal except D2 2→3; earned +0.5/43; observed subset 62.7907%→63.9535%**. V8 additionally clears the V7 hosted source-integrity failure and adds 31 passing V8-only tests; the frozen Node 22 holdout remains red on both. Coverage is unchanged (43/100), and the subset score is not a whole-game score.

## Failures, limits and disclosures

- Frozen `tests/career-holdout.test.js:43` fails on Node 22 on **both** builds (`passive and noisy play is not ejected from every office (1 of 5 hold one)`); Node 26 passes 4/4. This is the known runtime-sensitive near-tie diagnosed in CH26 (#315). No test, seed, bot or gate was weakened.
- V7 exact-head hosted `tests` has a second failure: `chamber-v7.test.js` source pin expects `src/lg-paper.css` CRLF SHA-256 `2d27f4c6…` but hosted Linux LF checkout gives `9dcf9d89…`; local Windows CRLF passes. V8 source integrity accepts LF/CRLF and the hosted failure cleared.
- Grade 3/4 caps are explicit: G1/R2 capped at 2 by red required gates; G3 capped at 2 by passive/noisy retention evidence; G2/S1/R1/D1/D2 lack the grade-4 stretch evidence (independent counterfactual/mutation/clean-machine/rebuild controls).
- The graded findings are from one reviewer lane (FB2) on local Windows plus exact-head hosted CI counts; no independent human/agent certification, no visual/UX/performance scoring, no seed tuning, no production/package change.
- Release status: **BLOCKED / internal review only**. Commercial release requires the frozen career gate green, independent review of this scorecard, remaining rubric coverage, and owner approval. No score changes merge policy.

## Reproduce

Raw outputs are committed under `docs/ch30/raw/`; verifier logs under `docs/ch30/logs/`. Commands used (from worktree `C:/Users/dquan/Projects/Republic-worktrees/rubric-gameplay`, Node 26 and Node 22 paths as in preregistration):

```sh
node tools/qa/ch30/verify-package.cjs --zip=<V7.zip> --extract=<fresh V7> --repo=. --ref=e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b --rev=05e6089ce4b47c0442fee91643a3963030562df1 --sha=d305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e --size=36438747 --tree=<archive tree of e1c3474e8> --out=docs/ch30/raw/pkg-v7.json
node tools/qa/ch30/verify-package.cjs --zip=<V8.zip> --extract=<fresh V8> --repo=. --ref=156f6d1efd98c27453448afc173e7e9ff5dcf71f --rev=3de1d4840793c3c0375c2f729e833a5b6eb2f183 --sha=86523598d02513f4dd701e6314dbab1aff9b5dbe9f6778339faa5f54fad9e488 --size=38243420 --tree=<archive tree of 3de1d484> --out=docs/ch30/raw/pkg-v8.json
NODE_PATH=<Graphics-QA-Dependencies/node_modules> node tools/qa/ch30/offline.cjs --extract=<fresh> --legacy=<legacy-264.json> --out=docs/ch30/raw/offline-v7.json
NODE_PATH=<Graphics-QA-Dependencies/node_modules> node tools/qa/comparison-v7/verify.cjs <fresh V7>
NODE_PATH=<Graphics-QA-Dependencies/node_modules> node tools/qa/comparison-v8/verify.cjs <fresh V8>
NODE_PATH=<...> node tools/qa/ch30/panel.cjs --repo=<V7 checkout e1c3474e8> --out=docs/ch30/raw/panel-v7.json --workers=4
NODE_PATH=<...> node tools/qa/ch30/panel.cjs --repo=<V8 checkout 156f6d1e> --out=docs/ch30/raw/panel-v8.json --workers=4
node tools/qa/ch30/run-tests.cjs --repo=<V7 checkout> --build=v7 --out=docs/ch30/raw/tests-v7.json --node22=<Node 22.24.0> --workers=3
node tools/qa/ch30/run-tests.cjs --repo=<V8 checkout> --build=v8 --out=docs/ch30/raw/tests-v8.json --node22=<Node 22.24.0> --workers=3
node tools/qa/ch30/study.cjs
node --test tools/qa/ch30-check.cjs
```

Next action: independent review of this technical scorecard, a fresh CH31 visual/UX baseline on the same packages, and an explicit owner-reviewed decision on the two open blockers (runtime-sensitive career holdout and approval-weight/primary accountability gameplay balance). No source changes are proposed here.
