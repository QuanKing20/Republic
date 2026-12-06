# Historical branch reconciliation against chatgpt/integrated-alpha (claude-qa lane, issue #65)

Checked against alpha `fa3bf1b` (2026-12-06). Method, strongest evidence first:
1. **`git cherry`** compares patch content (patch-ids), not commit metadata or messages. `+` = the change is not in alpha.
2. **Branch tests against alpha.** Each new test file of a branch that alpha lacks was read by title, copied into a throwaway worktree of alpha and run. A failure names behavior alpha does not have; each failure was then probed directly against alpha, because a test can also fail on markup or API naming alone.
3. **Direct probes** of alpha's behavior.
Nothing from an old branch was merged, and no branch or asset was deleted. Branch code was executed only as test files that had been read first.

## Results
| Branch | Not in alpha (cherry +) | Finding |
|---|---|---|
| exhaustive-system-audit, freebuff-legislative-verification | 0 | Merged. Nothing to do. |
| mentor-office-transition-fix | 0 (2 equivalent) | Already in alpha. |
| claude/career-hub, claude/longcareer | 8 / 6 | **Missing in alpha:** (a) committee integrity, BL-042 (`cmHeal`): probe on alpha, replacing a House member mid-quarter then `tick(1)`, leaves 2 committee seats and 1 chair naming the departed member and the leader outside the chamber; (b) career hub menu, setup world preview, `roadOf` road-to-a-race estimate. **Already equivalent:** 200-quarter reload equivalence (`long-career` passes on alpha). |
| freebuff/people-depth | 1 | **Missing:** live in-place People search. Alpha's box is `oninput="PQ=this.value" onchange="render()"` (no filtering while typing; rebuilds the page on change), against the M16 rule that search inputs update in place. |
| freebuff/political-intelligence | 4 | **Missing:** Senate cloture negotiation, House discharge petitions, electoral-competition model (`willRun`). Carried by Freebuff PRs #105 and #106. |
| chatgpt/local-agent | 9 | `tools/qa/local-agent` absent; lives in the unintegrated PR #81 → #108 chain. |
| freebuff/dev-resources | 20 | **Missing:** `tools/dev/*` (resource governor; its `devtools.test.js` passes 20/20 when copied onto alpha) and the primary-card advice `primNext` (`tests/primary.test.js` 9 of 11 pass; 2 fail on the absent function). Freebuff to port in small PRs. |
| freebuff/citizen-path, development, visual-elections-v2 | 13 each (identical tree) | Diff read (3 src files). Save packing, mobile slot CSS and primary styles are in alpha. Remaining test failures assert older behavior. **One real defect found and fixed here:** a damaged localStorage slot offered no "Save here" on the load screen (`tests/qa-damaged-slot.test.js`). |
| chatgpt/storage-ui-integration, save-storage-benchmark, freebuff/alpha-storage-pack | 3 / 11 / 1 | Alpha's storage behavior verified in Chromium, Firefox and WebKit; the branch commits themselves not diffed. |
| chatgpt/parallel-qa-experiment | 1 (3 equivalent) | Content already in alpha (shards.js, workflow, qa.js lines identical; 4/4 tests pass). |
| artwork-reporter | 2 | Windows/ComfyUI tools; cannot run here. Held for the artwork lane. |
| design-and-ai-efficiency | 3 | Docs only; the 2026-12-05 owner clarification and two documents are not in alpha. ChatGPT to merge or retire. |
| independent-playtest-01 | 5 | Tool not in alpha. Run against alpha: no action errors, saves byte-identical; its 33-field governor-save difference and ally collapse do **not** reproduce. 420 px clipping claim unchecked. |
| vision-calibration-repair | 2 | `deep-graphics.js` only; five-fixture blind calibration. Diff read; model calls not run (needs the owner's Ollama). |
| claude/creator-dossier2 | 1 | Cosmetic creator finish; menu.js hunk applies, ui3.css hunk conflicts with alpha. Needs a rebase and screenshots. |
| local-vision-coverage-experiment, local-vision-playtester, vision-choice-experiment | 40 / 40 / 42 | Self-tests pass (65 + 16, 19 for vision-choice). **Mock-model smoke fails on alpha:** the scripted citizen setup waits for `#ng-nm`, which the portrait-first creator no longer has. Needs a port before adoption. |
| art-review/local-gpu, art-tools/local-gpu | 32 / 19 | Unrelated history: portrait review sets, almost no code. Held as provenance; portraits not visually reviewed. |

Decisions per task: `qa-review/reports/*.batch003.json`. Counts of the 26: 6 `reviewed-no-finding`, 17 `improvement` (4 marked fixed), 3 `historical-hold`, **0 `needs-evidence`**. "Reconciled" here means each branch was compared by content or by running its tests against alpha; it does not mean every branch was merged, and the items marked open stay open until their owners port them.
