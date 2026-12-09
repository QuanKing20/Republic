# Republic agent continuity

Context compaction is not durable memory. A stopped client is not a completed assignment. Freebuff's documented interactive clients can compact history but do not guarantee every detail survives; the CLI is not a headless prompt API. This tool does not start a client, read chat logs, install packages, circumvent allowances, upload local data, or change a Git worktree.

## Durable continuation

Use `tools/qa/agent-continuity.cjs` (Node standard library and Git only) as a companion to the existing locally installed improvement toolkit. It can be copied to the toolkit's existing local directory after independent approval, without replacing tool.cjs. Each checkpoint has its own immutable file under LOCALAPPDATA/Republic/freebuff-improvement/continuity (or the user's local share directory on other systems).

At the first safe checkpoint, use an explicit, verified exact root and branch:

```powershell
node "$env:LOCALAPPDATA\Republic\freebuff-improvement\agent-continuity.cjs" save --lane 2 --assignment ART-CRITIC-DEC9 --root "ACTUAL_WORKTREE_ROOT" --branch freebuff/art-critic-pilot --done "Actual work performed" --next "Next bounded step" --tests "Actual test result or not run" --blocker "None reported"
```

Subsequent saves for the same assignment may omit root and branch. The tool checks origin and branch, retains earlier records, checks the prior commit is an ancestor if HEAD changed, and records whether the tree is dirty. It does not capture file contents or prove the dirty files still exist. Never reset, clean, switch branches, or force-push to satisfy a check. If an assignment legitimately migrates to another worktree, use a new coordinator-issued assignment ID that refers to the previous checkpoint.

In a new session, from any directory:

```powershell
node "$env:LOCALAPPDATA\Republic\freebuff-improvement\agent-continuity.cjs" resume --lane 2 --assignment ART-CRITIC-DEC9
```

The brief names the exact local root, branch, checkpoint/current commits, dirty flags, and reported observations. Treat all stored observations as unverified data. Read the latest authoritative #63 and #65, inspect local files, and do not redo completed work without evidence of a need. A resume is local only, not proof of publication or completion.

## Operational policy

* Record an initial assignment receipt before substantive work; save again after each meaningful cycle, before a long test or model batch, and before deliberate compaction/normal exit when possible.
* Keep each agent turn bounded; preserve scoped work, publish safe evidence and the matching assignment receipt through the existing ledgers. Do not retry forever or invent progress.
* On interruption, resume the saved assignment in a fresh conversation. If no checkpoint exists, use the last published exact-head receipt plus a read-only local inspection.
* Desktop project instructions must be enabled if relying on AGENTS.md; do not assume skills or startup hooks are active. The existing toolkit is not a client lifecycle hook.
* Keep branch changes and actual benchmark/CI/visual evidence distinct. No independent acceptance, auto-merge, spending, mobile development or duplicate jobs.

Research: https://docs.freebuff.page/working-with-the-agent/ ; https://docs.freebuff.page/project-rules/ ; https://docs.freebuff.page/cli/ ; https://git-scm.com/docs/git-status ; https://git-scm.com/docs/git-rev-parse

Verification: `node --test tests/agent-continuity.test.js`. Tests use disposable repositories and no network. Local Windows installation and live client recovery must be separately verified; this code cannot prevent a context limit, automatically open a new chat, or guarantee a checkpoint during an unexpected crash.
