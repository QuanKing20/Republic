# CH24 · Foundry requalification evidence

**Recommendation** Keep optional retrieval and reviewed replay. The four narrow CH17 regressions are corrected in #304. Browser launch readiness still needs an explicit test. I authored #276, #300 and #304 and conducted this replication. Independent certification and the separate blinded agent study remain outstanding.

Tested clean detached worktrees of #300 at 30e276a0920e680a1c74b5940295a80a95109aa8 and #304 at cbd62dcad577d9a47996fa868a2e64d05be1f07d. Only this evidence checkout contains the new scripts. Linux x64, Node 24.24.0, Playwright 1.62.1, Chromium 158.0.8127.0 and axe-core 4.14.1. Local #304 suites passed 28/28 with zero skips and CH17 strict reported zero gaps. Verified [six successful #304 portability jobs](https://github.com/QuanKing20/Republic/actions/runs/49991893612) on Linux, macOS and Windows with Node 22/24. Those jobs do not cover these new browser challenges.

## [Positive and negative controls](checks.json)

|Area|#300|#304|
|---|---|---|
|Same process, Git fixture|Always returned upper.js|Initial upper.js, equal-length dirty edit with restored time and staged edit both lower.js, rename floor.js, deletion of term no match|
|Accessibility identity|Accepted swapped rule, altered second target, duplicate replacing distinct target, reversed frame path and axe version|Rejected each for its own reason. Both revisions accepted unchanged or permuted rules and nodes|
|Body zoom|Accepted 1 to 1.001|Rejected. Full replay also caught 1.333 to 1.334|
|Browser prerequisites|Reported ready for absent override, directory, non-executable and absent default|Refused all four with Playwright installed. Real configured Chromium launched and reproduced the capture|

The first cache fixture used git diff to detect restored-time edits. Git's stat shortcut missed a change. The final fixture checks working bytes against both index blobs directly and verifies both staged paths. No product change.

Fresh visual replay covered 1280×720, 1440×900, 1920×1080 and 2560×1600. Two separate copies passed inspection before mutation. One changed only the second incomplete color-contrast target on the head. The other changed zoom on both sides to keep the pair internally consistent. In both cases the original inventory rejected edited bytes, then the old receipt rejected a regenerated manifest. With a new self-issued digest, offline inspection reported consistency only. Default replay rejected each for the specific changed field at 2560. The direct violation controls used synthetic findings. Browser replay used actual incomplete findings. Capture hashes identify local runs. Regenerate in trusted worktrees, never trust a supplied hash by itself.

**Residual issue** On #304, setting CHROME to the trusted Node executable made ready.visual true while Playwright failed to launch. Doctor explicitly says launch untested. Keep its default non-executing. Separate prerequisites from launch status, add an opt-in smoke command restricted to a reviewed executable, open a local blank page under a timeout and require success before reporting launch readiness. Never launch paths from imported reports.

## [Masked comparison](results.json)

[Preregistration](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7798392670) · [Frozen inputs before grading](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7798429597)

|20 paired tasks|Recall@4|Precision@4|Any hit|All paths|Opened|Unrelated opens|Median wall ms|Total wall s|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|Stock brief|30.0%|11.25%|8|5|61|53|652.9|13.71|
|Foundry|38.33%|13.75%|10|6|55|45|325.4|6.50|

Used the existing #304 holdout selector at offset 144 with 20 subjects. No CH17 overlaps or failed arms. Each fresh process got the subject on stdin, without the changed paths. Random starting arm, alternating order, ten starts per arm. A random per-task mapping concealed identity in the predictions. The score phase uses only frozen guesses and keys, verifies labels against git diff-tree and reads each suggested file through the first hit or the list end. It never reads the mapping or timings. Grading was automated and masked, not independently administered. The operator retained access. Audit reconstructed all four preregistered digests and recomputed grades. Replacing a single timing with zero failed the timing digest.

Recall improved on five tasks, tied on twelve and declined on three. Review the losses on seat succession, Nebraska's budget chamber and career ladder relationships before any ranking change. Preserve these rows as regression cases and evaluate future changes on fresh tasks. The 15.1% fewer unrelated opens describe actual reads by the scoring script under a fixed rule. They exclude the rankers' own I/O. Wall times include process startup and briefing only. Dependency analysis differs between tools. Changed paths approximate relevance, some subjects name files, and the shared snapshot can include later fixes. Small historical sample, no inference about human time, agent success or rollout.

## Reproduction

Use trusted full worktrees OLD and NEXT at the pinned commits, plus this review checkout. Set absolute LAB to its docs/ch24 directory. Supply reviewed QA dependencies and CHROME. Use fresh directories and IDs. In each tested checkout run `node "$LAB/controls.cjs"`. In NEXT run

~~~sh
node --test --test-concurrency=1 tests/foundry.test.js tests/foundry-hardening.test.js
node docs/ch17/probes.cjs --strict --candidate=cbd62dcad577d9a47996fa868a2e64d05be1f07d
node "$LAB/launch.cjs"
node tools/foundry demo visual ch24-fresh
node tools/foundry check-demo visual ch24-fresh RECEIPT
node "$LAB/replay.cjs" RECEIPT
node "$LAB/blind.cjs" audit "$(mktemp -d)"
D=$(mktemp -d)
node "$LAB/blind.cjs" prepare "$D"
node "$LAB/blind.cjs" predict "$D"
node "$LAB/blind.cjs" score "$D"
node "$LAB/blind.cjs" reveal "$D"
~~~

Substitute the fresh receipt from the original capture. Replay creates two intentionally invalid copies in ignored QA output. The audit checks the published dataset. A fresh experiment randomizes masks and records new timings. The earlier published CH21 fixes remain unchanged. This branch uses GitHub connector fast-forward updates and ownership markers.
