# Integration-first workflow (Federalis)

Authoritative development baseline: `chatgpt/integrated-alpha`. Main is a separately validated release. Use existing issue #65 for scope, review and checkpoint evidence. No other worker may independently merge.

## Bootstrap (repository owner, once)

1. Independently review #113's exact revision and CI; only then merge to alpha. The first integration is a manual bootstrap because the gate is not installed yet.
2. In GitHub Settings > Branches, protect the exact branch `chatgpt/integrated-alpha`. Require a pull request before merging, require status checks `integration-required`, `test`, and `quick` (select the GitHub Actions source where offered), enable "Require branches to be up to date before merging", and "Do not allow bypassing the above settings". Disable force pushes and deletion. Preserve any stronger existing rules. Configure approvals according to actual independent reviewers; if every agent uses the same login, do not pretend GitHub self-approval is independent review. Do not add path-filtered Windows/career checks as globally required checks.
3. Verify the first alpha push workflow: integration-gate / integration-required and post-merge-baseline must actually succeed. A check name is not evidence of execution.
4. Run the controller only from an independently trusted, integrated checkout with authenticated GitHub CLI. Do not execute it from a candidate branch. It is read-only by default:
   ```sh
   node tools/ci/integration-controller.js --report
   ```
5. After an independent source and domain review, use the exact base, head and combined SHAs from the report:
   ```sh
   node tools/ci/integration-controller.js --merge-reviewed PR BASE_SHA HEAD_SHA COMBINED_SHA
   ```
   Substitute the actual numeric PR and the three reviewed 40-character hashes; this is not unattended auto-approval. The controller refuses unavailable protection, stale heads, missing evidence, failed/skipped mandatory jobs, previous unverified alpha, draft PRs and conflicting candidates. Never use --admin, force push, or a direct push to circumvent a blocker. A successful command still requires post-merge validation before proceeding.

## Evidence model

The pull_request workflow tests GitHub's synthetic merge commit, confirms both parents, and publishes proof bound to the run and attempt after required jobs finish. A new head or base invalidates earlier evidence. The controller verifies the latest run, exact proof, regression and quick jobs, relevant Windows/career jobs, and the current alpha's post-merge evidence. Domain review (artwork quality, historical preservation, actual natural gameplay, dependency licensing, cross-browser storage, security, and local hardware performance) remains separate. Do not certify an incomplete or blocked review as ready.

The local lock serializes one controller on one machine; strict server-side checks enforce current-base validation across machines. Do not use another merge writer concurrently. The tool does not automatically update branches, close historical PRs, or change protections. A lost/unavailable proof is a blocker, not a reason to bypass. If a conditional workflow did not run for a relevant path, repair its trigger or obtain the required exact-revision test rather than mark it passed.

## Queue and agent coordination

First validate #113, then #102 / #103, #104 / #110, #105 / #106, #112, and local hardware work #107 / #109 as dependencies allow. #108 and #111 target the separate diagnostics branch and require their own exact review. Numbers are initial prioritization only: reread current PR heads and dependencies. Reconcile historical PRs by actual ancestry, code and behavior before closure. No merge to main without release gates.

This controller has no paid dependencies. GitHub CLI, an administrator-authenticated read of branch protection, GitHub-hosted CI and independent human/agent review are prerequisites. Public personal repositories do not have GitHub's organization-only native merge queue. No access tokens are stored by this code.
