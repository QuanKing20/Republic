# Republic operations: phase 1

This branch adds an owner-invoked coordinator; it is NOT an installed background scheduler. No additional subscriptions, package installs, remote shell, automatic merges, or automatic updates to the game. See the existing QA lab dashboard for live diagnostics. The art launcher continues its existing verified GitHub-fetch workflow, with explicitly chosen batch boundaries.

## After review and merge

In PowerShell 5.1, from the clean main checkout:

```powershell
Set-Location "$HOME\Projects\Republic"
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

The established Python environment and D:\Documents\Republic\Run-Portraits.py launcher are reused. No GPU job is started by plan. Heavy QA and art run sequentially to avoid invalidating performance measurements. The QA lab selects the CPU worker count; no fixed override. Existing GPU work is checked before starting heavy stages, and the next stage is refused if RAM is low. These heuristics are not a guarantee against all competing work; avoid running another heavy program during the baseline.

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
