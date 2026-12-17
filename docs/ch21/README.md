# CH21 · Foundry corrections for review

Keep Foundry optional. I authored the original #276, #300 qualification and this patch. An independent reviewer should run these checks before broader adoption. No production or gate changes.

The tested code commit is b575a785c24fb9f70cb9761dec9c3cd3d734991f on #300 (30e276a0920e680a1c74b5940295a80a95109aa8). Later evidence and ownership commits should have no diff under tools, skills, tests, src or docs/foundry. Git pushes lacked credentials here. The GitHub connector published the same ownership message and tree using fast-forward updates with expected heads. Receipt and remote were reconciled locally. No force push.

## Results

* [Probe, test and replay records](checks.json). The original strict probes exited 1 with stale ranking, accepted different axe rule, accepted changed zoom and missing Chromium reported available. On Linux x64 Node 22.24.0 and 24.24.0 the candidate reported zero gaps and 28/28 tests passed on each, zero skips. The candidate flag requires clean exact HEAD and ancestry. The original branch retains its historical pin. The new fixture isolates rule ID alone. Additional tests mutate targets, counts, selector order, incomplete findings, pass totals and version. Reordering rules or independent nodes passes. Historical captures with incomplete targets require fresh evidence.
* The legislative overcount replay reproduced on both runtimes. Offline only checked consistency. Each digest binds a specific manifest including task ID. Re-running the workflow creates a new receipt. Use a separately trusted ledger and reviewed code. No file hash establishes authorship. Preflight and same-worktree resume succeeded on a local throwaway origin. A different owner failed. Scoped checkpoint, push, verify and release succeeded there.
* [Controls](controls.json). All 16 held on Node 24. V5 previously reported success on “Wrong or stale task”. Now it first reads the exact same plan, bytes and digest, substitutes a link and requires a linked-file refusal, then restores and inspects again. V8 changes only the receipt. V3 first creates and reproduces a live election capture, then alters the funding position and regenerates the summary, gallery and hashes. The fixture directory then contains deliberately invalid evidence. The original capture receipt records the positive run only. B2 requires zero sources, zero skills and the no-match notice. S1 requires correct and incorrect totals on both arms. E1 checks eight actual failed CLI calls. Any gap exits nonzero.
* [Retrieval](retrieval.json). Two passes per checkout in base/candidate/candidate/base order preserved every ordered top-four list on the frozen 24 CH17 tasks. Mean recall 57.64%, any hit 16/24. Median brief times were 33.55, 35.26, 35.97 and 33.49 ms respectively on this shared host during visual testing. Freshness adds reads and hashing on each query. Only one corpus is retained. Concurrent writes during a query can still race. Use a stable checkout. No new holdout, human productivity estimate or agent trial.
* Six lesson revisions now reference content commits. All listed paths existed at those revisions. Historical paths can drift from the current game. The doctor checks file presence and permissions only. An executable wrapper can still fail to launch. Browser execution was tested separately under Linux with Playwright 1.62.1, temporary Chromium 158.0.8127.0 and axe-core 4.14.1. No native Windows or macOS results are inferred. Windows file symlinks require privileges. No history scan or release certification.

## Repeat

Use full, clean, trusted disposable worktrees BASE and NEXT at the commits above. Fetch historical commits listed in tools/foundry/index.js and docs/ch17/probes.cjs if absent. Use reviewed QA dependencies, a trusted CHROME and a new external output path. Run one capture at a time.

~~~sh
# In BASE
node docs/ch17/probes.cjs --strict
# In NEXT under Node 22 and 24 with distinct IDs
node --test --test-concurrency=1 tests/foundry.test.js tests/foundry-hardening.test.js
node docs/ch17/probes.cjs --strict --candidate=b575a785c24fb9f70cb9761dec9c3cd3d734991f
node tools/foundry demo defect law-24
node tools/foundry check-demo defect law-24 RECEIPT
node tools/foundry check-demo defect law-24 RECEIPT --offline
node tools/qa/secret-scan.js
# Once in a fresh NEXT worktree
node tools/foundry/eval/negative-controls.js . ../new-controls.json
# From the evidence checkout
node docs/ch21/retrieval.cjs BASE NEXT
~~~

Next reviewer should check the six portability jobs for the exact PR head, repeat the symlink controls on a capable Windows host, independently mutate one additional accessibility target and compare fresh captures under a pinned browser. Keep the separate blind study pending.
