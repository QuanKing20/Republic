# CH17 • Qualification of Claude's Foundry hardening

**Decision** Approve optional use for file discovery, guided tasks and reviewed defect replay. Keep visual approval, release decisions, agent productivity claims and default rollout on hold. I authored [#276](https://github.com/QuanKing20/Republic/pull/276) at 26a7ae6a3edd20a307e16b17b6e05e200f7c895a. I did not author Claude's [#280 review](../foundry-review/REPORT.md) at f226f26173410c3bd4a6500df1f9a3903f2a217a or [#282 successor](../foundry/results/HARDENING.md) at e628573b5269884e47fdf07fd36d9d0de3f6a2bb. This is a non-author review of that successor delta. Independent whole-system certification remains open.

## Read-only developer work

[Preregistered](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7786588956) 24 cases using the existing driver's next block (offset 120). [All rows](retrieval.json) include the real task subject, commit, expected changed files and ordered suggestions. The two snapshots have identical src and stock tools. We checked the labels against git diff-tree, rejected overlapping SHAs from the original 24 and review 60, and used the existing offset rule for the next 60 whose published artifact gives only aggregates. No cases dropped. Subjects can name modules. Changed files approximate relevance and the same repository snapshot can contain later fixes. These are historical retrieval trials, outside the hidden developer study.

|Top four|Mean recall|All paths|Any path|First file correct|Unrelated opens|Median ms|Mean characters|
|---|---:|---:|---:|---:|---:|---:|---:|
|Literal|31.9%|5|11|1|73|16.5|N/A|
|Stock|18.1%|4|5|4|74|248.4|1,138|
|#276|30.6%|7|8|4|70|231.4|1,303|
|#282|57.6%|12|16|9|45|35.2|906|

Count one unrelated open per suggestion preceding the first changed path, or all suggestions on a miss. The modeled saving was 25 of 70 opens (35.7%). Per-query recall improved on 10, tied on 11 and declined on 3. Mean paired gain 27.1 percentage points, descriptive 95% paired bootstrap interval 2.1 to 52.1 points (4,000 resamples). A single warm-process pass in fixed order does not establish end-to-end speed or memory savings. The new brief loses caller and load-order context. Use stock brief for dependency analysis.

[Six additional cases](tasks.json) use natural wording from actual reviews with declaration locations checked by git grep. #282 returned the relevant file for five versus one in #276. These unblinded examples are exploratory. Both missed fund in src/sim.js even after adding its name. Searching for the declaration finds line 148 directly. Prioritize exact declarations before substring frequency, test the three historical losses (campaign text, legislative memory and Story Wait), then freeze a new corpus. Never concatenate task text into shell commands.

## Evidence and safety

* Linux x64, Node 24.24.0. Both existing suites passed 24/24. Verified six successful jobs on [#282 run 49641966987](https://github.com/QuanKing20/Republic/actions/runs/49641966987) across Ubuntu, macOS and Windows with Node 22 and 24. Workflow uses contents read. Hosted coverage does not include all visual or packaging paths. No hosted reruns.
* [Replays](replay.json) include the two fresh manifests and receipts. Legislative overcount reduced to new-game and enact-federal-laws. Default verification reproduced the observations. Offline explicitly reported consistency-only. The result describes the trace, not general player reachability. The return text says both revisions run twice plus reduction, but diagnose.js runs the full head once and its reduction once. Correct that wording or measure actual call counts.
* Elections C was captured and reproduced offline at all four sizes using Playwright 1.62.1, temporary Chromium 158.0.8127.0 and axe-core 4.14.1. Independently checked all manifest file hashes. Fundraising remained below the bar at 1280 and contrast incomplete. The 1440 p95 flag (38.5 → 84.2 ms) reversed on a targeted fresh pair (95.7 → 19.3). With 17 observations this statistic is the maximum. Do not infer a speed change. Raw regenerated images stay in ignored QA output. No visual approval.
* [Existing controls](controls.json) reported 14 held, plus informational E1. Invented defect, malformed signature, falsified fold, altered observation and linked directory were refused. PNG control reached 44,104 KiB peak RSS, bounded under the review threshold. Fresh packaging passed 588 payload hashes independently checked with Python, 590 entries including launcher and manifest. Nine atlas images materialized. Run these commands only on reviewed commits in disposable worktrees. Reproduction executes game code. A receipt from the report itself does not authenticate it. Nothing here certifies arbitrary untrusted repositories.
* Preflight confirmed work-ch17-1216 on published marker 521bb59c76bb73ccd80a9f042293144f1be48857. Wrong lane and reversed ancestry failed. Scope detected 13 shared paths in the stacked comparison. A different process was refused while the capture lock was held. The existing guard permits same-PID re-entry, so serialize calls in long-lived hosts. Scope cannot detect semantic conflicts. No other writer was modified.
* All ten skills loaded and ranked first on ten short keyword-aligned prompts. This checks routing, not automatic client installation or natural-language generalization. The [focused probes](probes.json) use a synthetic counterbalanced fixture only. Reversing registration order preserved all four visual pairs and the expected 0.25 delta. Incorrect claims, duplicate keys, missing trials and mismatched review records failed their respective checks. Review records require independent exhibits and graders.

## Required corrections before broader use

1. **Visual verification.** At tools/foundry/evidence.js sameVisualRow, equal violation counts hide changed rule IDs, targets and affected node counts. Zoom changes also pass the comparator. Compare normalized complete findings and actual zoom, surface axe/browser version mismatches, and label timings and images separately from reproduced geometry. Test a single changed finding and a changed zoom with every other field fixed. These are comparator-level gaps, not demonstrated full receipt bypasses.
2. **Freshness.** tools/foundry/rank.js keys its process cache by directory and JS file count. Moving a unique token from a.js to b.js in a temporary tree still ranked a.js. Use a fresh CLI process today. Invalidate on content changes, include dirty files, bound retained worktrees and test edits without changes in count. Recheck throughput after correction.
3. **Readiness and coordination.** doctor.js reported Chromium available with Playwright installed and CHROME pointing at a nonexistent executable. Explicit overrides should fail if unusable. Check Playwright's resolved binary and optional launch smoke separately. In skills/coordinate put claim before preflight for new writers, use verify first for returning owners, and show full checkpoint and release commands with owner and note. Verify each skill on a disposable lane before rollout.
4. **Control integrity.** V5 failed on the wrong task before reaching its file check. [link.cjs](link.cjs) held the plan, bytes and receipt constant, confirmed a good read, and verified rejection specifically for a linked file. Apply that change to the upstream control. Assert the expected failure reason on every negative case. B2 should test empty files, empty skills and the actual NO SOURCE MATCH text. E1 hardcodes gap and S1 describes a changed score as unchanged. Derive messages and verdicts from observed conditions. Replace lesson marker references with content commits and recheck freshness.
5. **Developer qualification.** A different coordinator must privately freeze unseen tasks, conditions and evaluator keys, then use [the protocol](../foundry/protocol.md) with the same model per pair, clean isolated sessions, equal budgets, blind grading and every failure retained. Measure implementation success, elapsed time, retries, grading accuracy and regressions. No Freebuff, Claude or local-agent trial was simulated here.

## Repeat

Use clean full detached worktrees OLD and NEW at #276 and #282. Fetch pinned source history where needed. In the CH17 checkout run

~~~sh
OFFSET=120 node "$NEW/tools/foundry/eval/holdout.js" "$OLD" ../old.json 24
OFFSET=120 node "$NEW/tools/foundry/eval/holdout.js" "$NEW" ../new.json 24
node docs/ch17/compare.cjs ../old.json ../new.json
node docs/ch17/lookups.cjs "$OLD" "$NEW"
node docs/ch17/probes.cjs --strict
~~~

Strict mode deliberately exits 1 for unresolved probes. Browser availability depends on the local Playwright installation. In NEW run the following with reviewed QA dependencies, a valid CHROME and unused run names. Run the control suite once per disposable worktree. For the linked-file control, run the CH17 script against an unchanged copy of the defect folder under qa-report/foundry in CH17 using its separately recorded receipt.

~~~sh
node --test --test-concurrency=1 tests/foundry.test.js tests/foundry-hardening.test.js
node tools/foundry/eval/negative-controls.js "$PWD" ../controls.json
node tools/foundry demo defect verify-law
node tools/foundry check-demo defect verify-law LAW_RECEIPT
node tools/foundry check-demo defect verify-law LAW_RECEIPT --offline
node tools/foundry demo visual verify-election
node tools/foundry check-demo visual verify-election VISUAL_RECEIPT
node tools/foundry atlas ch17-atlas
node tools/foundry pack proof-zip e628573b5269884e47fdf07fd36d9d0de3f6a2bb
~~~
