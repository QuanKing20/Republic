# Federalis operations: phase 1

> [Permanent owner directive and team handbook](OWNER-DIRECTIVE.md) is the canonical cross-agent policy. This file describes the operating implementation and historical measurements; consult current reports for status. The handbook's cost, thermal, safe-checkpoint handoff and merge policies apply to all operations.

This branch adds an owner-invoked coordinator; it is NOT an installed background scheduler. No additional subscriptions, package installs, remote shell, automatic merges, or automatic updates to the game. See the existing QA lab dashboard for live diagnostics. The art launcher continues its existing verified GitHub-fetch workflow, with explicitly chosen batch boundaries.

## After review and merge

In PowerShell 5.1, from the clean main checkout:

```powershell
Set-Location "$HOME\Projects\Federalis"
git status --short
git branch --show-current
git pull --ff-only origin main
node tools/orchestrator/run.js plan --qa=full
node tools/orchestrator/run.js run --qa=full
```

The full QA stage includes adaptive worker selection, simulations, properties, performance and graphical checks. Install existing browser dependencies via scripts/windows/setup-qa-tools.ps1 if needed. The coordinator refuses to publish an earlier report if the current stage did not produce a fresh one. Findings are published even if the QA exit status is 1, provided the report is fresh. A publishing failure is a failed operation.

Optional combined queue (only after art review; example bounds, not a standing instruction):

```powershell
node tools/orchestrator/run.js plan --qa=full --art-start=11 --art-through=12
node tools/orchestrator/run.js run --qa=full --art-start=11 --art-through=12
```

Owner policy: always default to --max-temp=0, disabling only the portrait factory software cooling pauses. Never set a positive cap unless the owner explicitly requests it. Leave OEM/NVIDIA hardware protections intact.

The established Python environment and D:\Documents\Federalis\Run-Portraits.py launcher are reused. No GPU job is started by plan. Heavy QA and art run sequentially to avoid invalidating performance measurements. The QA lab selects the CPU worker count; no fixed override. Existing GPU work is checked before starting heavy stages, and the next stage is refused if RAM is low. These heuristics are not a guarantee against all competing work; avoid running another heavy program during the baseline.

## Progress and stopping

- node tools/orchestrator/run.js status prints the latest stage record.
- Create qa-report/orchestrator/PAUSE to stop before the next stage; remove it to run again.
- The active.lock directory prevents two coordinator instances from using the same checkout. If interrupted abruptly, verify all child processes have stopped before manually removing the stale lock. Do not remove a live lock.
- Re-running reuses exact-code QA job checkpoints and the portrait factory's valid raw images. It does not skip the fresh report generation and publication.
- This is a foreground process. It does not start at login, remotely take commands, or operate when the machine is off. Unattended scheduling, machine calibration, shared resource locks across worktrees, telemetry and dashboard integration remain later milestones.

## CI policy

The tests workflow runs on pull requests and pushes to main only. Superseded runs for the same PR cancel; separate PRs remain independent. QA's quick inspection runs separately, but the QA regression files are already covered by npm test. Require BOTH latest tests and qa to pass before merging. Preserve independent review; run full/long local QA for engine milestones. Do not enable paid GitHub Actions overages. No expected speedup is claimed before comparing actual run durations.

## Validation

New argument/plan tests are in tests/orchestrator.test.js. CI validates the branch. Actual Windows execution and GPU availability must be verified on the owner's machine. No automatic main merge.

## Public repository operating policy (owner directive, 2026-12-04)

The game remains the priority: benchmark against professional strategy/simulation titles, prioritize depth, meaningful consequences, believable independent NPCs, natural career progression, interface polish and long-term replayability. Do not trade any of these for faster green checks. Independent human-style playthroughs and controlled scenarios must be labeled separately. Automate repeatable work, not creative judgment.

- Additional paid subscriptions, cloud overages, larger paid runners and paid APIs: zero by default. Only consider an explicitly approved one-time purchase of at most USD 20 with demonstrated major benefit.
- Use standard public GitHub-hosted runners for legitimate project CI; avoid redundant or unrelated workloads. Keep billing budgets at zero. Local GPU artwork remains local, with software cooling pauses disabled by default (--max-temp=0); never disable hardware protections.
- Preserve the existing offline game, saves, approved assets and working local Python environment; never auto-merge or execute untrusted contributor code on the owner's laptop.
- Split independent tests between hosted runners. Required regression aggregate succeeds only when every shard passes; keep quick QA independent. Obsolete runs cancel. Deep integration runs once per relevant main-branch change, simulation and browser checks run in parallel, and performance baselines are isolated from GPU work. Retain manual full/long investigations.
- Use real wall-clock timing and complete test counts before declaring a speedup. Keep test coverage intact; compare equivalent commits, runner sizes and workloads when possible. Benchmark the game engine separately from test orchestration. Avoid permanent extra machinery without demonstrated benefit.
- Public branches, Actions logs and artifacts are visible to others. Use synthetic game data in cloud QA; never upload credentials, personal screenshots or private environment dumps. Use read-only workflow tokens, avoid pull_request_target execution of fork code and do not persist checkout credentials. Keep report artifacts small and short-lived; do not upload resumable job caches.
- Review all GitHub changes, publish actionable evidence, provide the next executable PowerShell 5.1 command without requiring the owner to coordinate every developer. ChatGPT owns artwork tooling, orchestration integration and independent review; Claude 1 owns game systems; Claude 2 owns QA engineering. Owner retains merge approval.

### Refresh the audit dashboard and retrieve a Windows package

Run `node tools/qa/lab/release-evidence.js --revision=<40-character-staging-SHA>` with an authenticated GitHub CLI. The collector updates the existing dashboard snapshot and retrieves only the package job for that exact staging push. Open `QA/Dashboard.cmd` and filter by requirement ID, owner, priority or status. The downloadable package can be exercised while other checks run. Release approval still depends on the applicable test and independent review gates.

For a zero-cost local legislative run, use an installed Ollama vision model with `node tools/qa/local-vision-playtest.js --model=qwen3.5:9b --strategy=targeted --action-protocol=choice --setup=legislator --steps=25 --expect-revision=<40-character-checkout-SHA>`. The fixture opens through the character wizard. Reports distinguish model actions, scripted route assists and recorded outcomes. Explicit `--publish` sends the sanitized report to the designated diagnostics branch. Benchmarks and screenshots stay local by default.

GitHub evaluates scheduled workflows on the default branch. Scheduled runs can be delayed or dropped under load. Check the run's event, expected revision and artifact before crediting a schedule. [GitHub schedule behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

### Measured regression baseline

PR #38 (single runner): 652/652 passing, test execution 1020.4 seconds. PR #39 (two shards): 289/289 in 471.44 seconds and 363/363 in 729.86 seconds; slower shard sets the critical path. Both passed, all 652 tests accounted for. About 28.5% less test execution wall time, excluding provisioning/aggregate gate; total shard execution was 1201.30 seconds, so speedup was not compute savings. The four-shard public configuration is a pilot, not a measured result yet. See Actions runs 47462052285 and 47464299079. Because runner sizing may change with repository visibility, do not attribute later gains entirely to sharding.

### Next milestones

1. Inspect four-shard results and identify file-level imbalance; only adopt more shards or historical-duration balancing when measured to help. Preserve complete coverage and stable merge check.
2. Validate Windows PowerShell smoke test on hosted Windows; owner's local GPU and publication still require real-machine verification.
3. Inspect integrated simulation and browser artifacts; fix real defects and retain targeted regressions. Profile slow simulation mechanisms before redesign.
4. Audit public branches, reachable history and security alerts; repository-wide historical credential safety is not established by a syntax scan.
5. Prefer cloud QA to repeated local full runs when equivalent reports are already available. Keep local GPU and measured hardware benchmarks distinct.
