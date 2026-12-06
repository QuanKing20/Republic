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
| freebuff/dev-resources | 20 | `tools/dev/plan` absent; Freebuff's tooling, not triaged. |
| freebuff/citizen-path, development, visual-elections-v2 | 13 each | `saveui` fails on alpha but the behavior it protects exists (`Save here` on every slot); diffs not read. |
| chatgpt/storage-ui-integration, save-storage-benchmark, freebuff/alpha-storage-pack | 3 / 11 / 1 | Alpha's storage behavior verified in Chromium, Firefox and WebKit; the branch commits themselves not diffed. |
| chatgpt/parallel-qa-experiment | 1 (3 equivalent) | One commit unread. |
| artwork-reporter, design-and-ai-efficiency, independent-playtest-01, vision-calibration-repair, creator-dossier2 | 2 / 3 / 5 / 2 / 1 | Not compared. |
| local-vision-coverage-experiment, local-vision-playtester, vision-choice-experiment | 40 / 40 / 42 | Experiments, not compared. |
| art-review/local-gpu, art-tools/local-gpu | 32 / 19 | Unrelated history, not compared. |

Decisions per task: `qa-review/reports/*.batch003.json`. Counts: 3 `reviewed-no-finding`, 5 open `improvement` findings with owners, 18 `needs-evidence`. **18 of 26 branches are not yet reconciled.**
