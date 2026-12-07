# claude-qa review lane (issue #65)

Persistent progress of the exhaustive review of the 6,287 claude-qa tasks (and the delivery mechanism for both Claude lanes).

## Get the packets without artifact downloads
```bash
node tools/qa/review-packets.js fetch --run=47669754286 --repo=quanking20/republic   # unpacks to qa-report/review-packets/ (verifies every chunk and the archive hash)
node tools/qa/review-packets.js next --role=claude-qa --n=5                          # next unreported packets (resumable: reports/ is the progress record)
node tools/qa/review-packets.js show --packet=claude-qa-0007 --coverage=covmap.json  # print the exact blob source of each task
node tools/qa/review-packets.js status --role=claude-qa                              # honest counts from the reports only
```
A new export: run the `review-packets-export` workflow (push to the lane branch or workflow_dispatch). The ledgers it reads (run 47660058674) expire on 2026-12-13.

## Counting rules
* A task counts as decided only if a report in `reports/` records a decision for its key. Machine evidence (execution coverage, lint, hashes) never counts as a decision.
* `reviewed-no-finding` = the exact blob source was read, including every context. `defect` / `improvement` stay **open** until fixed (`"status":"fixed"` marks a repaired one). `historical-hold` with scope `provenance` = hashes, sizes, first commit and references were verified mechanically; **the image was not visually reviewed**. `needs-evidence` = not yet examined enough to decide.
* Validate with `node tools/qa/parallel-review-queue.js --out=qa-report/review-packets --reports=qa-review/reports` (PR #104 tool).

## Batches
| Batch | Scope | Builder |
|---|---|---|
| 001 | the 139 current functions that no test or tool run executed (V8 coverage of `npm test`) | `build-batch-001.js` |
| 002 | 1,299 historical QA screenshots, provenance scope | `build-batch-002.js` |
| 003 | 26 unreconciled branches, against the current alpha | `build-batch-003.js` |
| 004 | the 204 current functions whose file changed after the ledger snapshot (ledger blob read, current file read through its diff) | `build-batch-004.js` |
| 005 | tools/qa/lab/props.js (44) and tools/qa/gui/visual-style-gate.js (37), both read in full | `build-batch-005.js` |
| 006 | tools/qa/lab/advisor.js (71), read in full, run with V8 coverage; one defect found and fixed | `build-batch-006.js` |
| 007 | tools/qa/play/career-browser.js (81), read in full; one defect fixed (a dispatched click hid an unclickable Advance button), one improvement open | `build-batch-007.js` |
| 008 | tools/qa/diag/checks-world.js (59), read in full; one defect fixed (pos.eligible never tested NPC ages: it read fields only the player has), three coverage gaps closed by tests, one improvement open (auth.exec promises more than it checks) | `build-batch-008.js` |
| 009 | tools/qa/diag/checks-systems.js (50 new of 54), read in full; leg.rollcall now reads the game's PASSP table, int.player's name-recognition clause fixed, disp.header tested on every metric; one improvement open (mem.premature exemption) | `build-batch-009.js` |
| 010 | tools/qa/lab/planner.js (43), read in full; windowWait had no test and parses the game's prose (flat 8 quarters for the Senate): every branch pinned, exact calendar read stays open | `build-batch-010.js` |
| 011 | tools/qa/lab/intel.js (42 new of 44), read in full; defect fixed: the campaign price list was NaN (the tier was passed as the word "rec"), so the money reserve never applied; one improvement open (duplicate promise rule) | `build-batch-011.js` |
| 012 | tools/qa/gui/profile.js (44), read in full; the pure helpers (args, pct, table) had no test: now pinned | `build-batch-012.js` |
| 013 | tools/ci/shard.js (28 new of 32), read in full; defect fixed: an unreadable test-times.json silently unbalanced the shards, it is now reported | `build-batch-013.js` |
| 014 | tools/qa/lab/perf.js (26 new of 31), read in full; perf.measure no longer swallows a throwing strategy (counted, reported, finding raised); the batch-001 improvement is closed | `build-batch-014.js` |
| 015 | tools/qa/play/strategies.js (31 new of 32), read strategy by strategy; no defect (controlled strategies are labelled and flagged, seeded draws only, setRun is the function the screen calls) | `build-batch-015.js` |
| 016 | tools/qa/play/aggregate.js (30), read in full; two of ten gameplay observations had a failing test, now all do, with the exemptions pinned | `build-batch-016.js` |
| 017 | tools/qa/repository-audit.js (25), read in full; its self-test covered 2 of 8 rules and no npm test ran it: now all rules and groups, run by `npm test`, and proven able to fail | `build-batch-017.js` |
| 018 | tools/qa/gui/gui.js (120), read in full; defect fixed: the explorer compared an unreadable game state as always different (no inert control could be found afterwards); the explorer's skip list and caps are now in the limits; one improvement open (dead loop in keyboard()) | `build-batch-018.js` |
| 019 | tools/qa/advance-local.js (33), read in full (needs GPU services, not run here); the public-status summary is now a tested function (error text, paths and model notes may not leave the machine) and activeQA is tested; stale-lock message open | `build-batch-019.js` |
| 020 | tools/qa/report.js (28), read in full; an unranked severity is now named in the report line (sevText) and fails the gate (failsGate); html escaping proven for every field; ids, repro commands and backlog matching pinned branch by branch | `build-batch-020.js` |
| 021 | tools/qa/gui/portrait-perf.js (29, plus the batch-001 decision for main updated), read and run; verdict rules are now judge() with two vacuity findings (library unused; removed files never requested) and a test per rule | `build-batch-021.js` |
| 022 | tools/qa-career.js (31) and tools/qa-m12.js (30), both run; defects fixed: career tool read a renamed field (election-night photo never taken) and could not fail, and the overlay masthead folio ran together (ui3.css); qa-m12 ported to the portrait-first wizard, off the stale census; swallowed campaign-action exceptions open | `build-batch-022.js` |
| 023 | tools/qa/gui/gameplay-art-preview.js (149), read in full, not edited (ChatGPT lane); two open improvements for its owner: the missing-asset check is vacuous without a painted scene (career-interface runs without REQUIRE_SCENE_PAINT), and the four copies of the contrast code ignore alpha and color(srgb) | `build-batch-023.js` |
| 024 | tests/qa-diag.test.js (134), read in full; "every check is exercised" now means every check has reported a finding on an injected defect (fire() records it; a deleted test is named), and the disp.tokens test has a healthy baseline | `build-batch-024.js` |
| 025 | tests/qa-lab.test.js (61), read in full; both directions asserted in every test, dashboard port falls back, no tautology (weakest: calibrate(1).ms > 0) | `build-batch-025.js` |
| 026 | tools/qa/publish.js (14), tools/qa/lab/shards.js (6), tools/qa/lab/save-store-browser.js (6); findings fixed in this batch: publish branch/remote guard, secret redaction, `stamp()` hash validation | `build-batch-026.js` |
| 027 | tests/backlog.test.js (33) and tests/qa-advisor.test.js (37), read in full; two tests that could not fail (a BL-003 claim never asserted; a tautological advisor-agreement test) rebuilt with mutation checks, which exposed an advisor defect (vet() approved a declaration after the filing deadline) fixed in tools/qa/lab/advisor.js; one low finding open (BL-001 swallows strategy exceptions). Corrects batch 006, which read vet() and missed it | `build-batch-027.js` |
| 028 | tests/m10.test.js, one function: the constituent-case test hid its consequence assertions inside `if (helped)` and the seeded game never helped; replaced by a twenty-seed sweep that must see both outcomes (mutation-checked). Found by scanning all tests for conditional and tautological assertions; m9.test.js and projects.test.js checked and fine | `build-batch-028.js` |
| 029 | tests/m9.test.js (1) and tests/game.test.js (1), the two tests the assertion census found executing zero assertions out of 1,004 counted; the m9 chair test had returned before asserting anything in every run (game logic fine, test dead), now rebuilt with a friends-versus-strangers measurement | `build-batch-029.js` |
| 030 | three weak tests from the static single-assertion review (game same-seed and save round-trip, policy 40-year) now compare the whole world / assert the laws exist; batch 025's "no finding" on the qa-lab corpus-replay test corrected in place (the corpus file did not exist, so the test could not fail; now seeded and mutation-checked). Inventory: 2,987 reviewed, 3,300 unreviewed, 133 findings | `build-batch-030.js` |

## Machine-readable inventory and severity
```bash
node tools/qa/review-packets.js inventory --role=claude-qa --to=qa-review/inventory   # writes inventory.json (per-file counts, every finding) and unreviewed.jsonl (every undecided task)
```
* `inventory.json`: `summary` (tasks, reviewed, unreviewed, findings by severity and status, duplicate or orphan decisions), `files` (per path: tasks, reviewed, unreviewed, open and fixed findings, most unreviewed first) and `findings` (key, disposition, severity, status, path, function, line, batch, report, next action, full evidence).
* `unreviewed.jsonl`: one task per line (key, kind, current or historical, path, name, line range). A function is **reviewed only if a report decides it**; opening a file, executing a function (coverage) or a green test never moves it out of this list.
* Severity (`severity` in the decision; a finding without one prints as `unrated` and `tests/qa-review-inventory.test.js` fails): **high** = a gate, test or report could pass or stay silent while the thing it guards is broken (false assurance); **medium** = a QA tool misreports, loses evidence or checks the wrong thing under realistic conditions, or a player-facing fault with a workaround; **low** = robustness, wording, performance or cosmetic, with no effect on a verdict.
* The plan (`qa-report/review-packets/plan.json`) is a CI artifact; after it expires, rebuild the inventory from a new export (`review-packets-export` workflow) and run the command again. The committed `inventory/` files are the last published snapshot.
* The claude-qa lane covers `tools/` and `tests/`; the `src/` functions belong to the claude-simulation lane (Claude 1) and the other lanes to ChatGPT and Freebuff. Security-sensitive `src/` functions reviewed by this lane (save import, escaping) are recorded as findings with tests, not as lane decisions.
