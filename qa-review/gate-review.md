# Independent review: integration gate and PR #137

Reviewer: claude-qa. Revisions: gate `e0a292f`, desktop QA policy #137 `5c9d87a`, merged for review as `82632e0`.

## Verdict

The `integration-required` step is correct. Every combination of plan result, plan outputs, job results and event
name (24,576 in all) was run through the real step text and compared with an independent oracle
(`tests/qa-gate-truth-table.test.js`). Three manual mutations of the step were each caught by the test when I tried them during the review; those
mutations are not kept in the suite, so they are a one-time check, not a standing one. A missing, skipped, cancelled or
failed mandatory job cannot authorize integration.

Two weaknesses lie outside that step. Neither is a defect in the step itself.

## G1. The gate is defined by the pull request it judges (medium)

`integration-gate.yml`, `tools/ci/integration-plan.js` and `tests/integration-plan.test.js` all arrive with the pull
request. `pull_request` workflows run the PR's own copy of the workflow. A PR can therefore weaken the planner, the
required-job list or the step, and the weakened gate then reports success on that same PR. There is no CODEOWNERS
file, so the repository does not even ask for a review of those files.

Evidence: `.github/CODEOWNERS` and `CODEOWNERS` do not exist; `plan` reads `tools/ci/integration-plan.js` from the
merge checkout.

Proposed correction (owner or ChatGPT decides; I did not change gate files):
1. Add `.github/CODEOWNERS` listing the workflow directory, `tools/ci/` and the gate tests, and require code-owner review.
2. Have `plan` also fetch `tools/ci/integration-plan.js` and the required-job list from the base revision and fail when
   the PR's copy differs, unless the PR is labeled as a gate change that a code owner approved.

## G2. The endurance job is triggered by path names alone (low)

`classify()` sets `endurance` when a changed path matches `save|storage|codec|idb|migrat|persist|compress|serialize|pool|history`
or sits outside `src/ assets/ tests/ tools/qa/`. A change to the save logic that lives in a file with another name
(for example `src/sim.js`, where `saveCore`, `loadText` and `MIGR` live) does not start the endurance job. My own
save-import hardening touched exactly that file.

Proposed correction: also trigger on content, that is, when the diff of any `src/` file touches `saveCore`,
`loadText`, `MIGR`, `SAVE_VER`, `sv(` or `ld(`. A test in `tests/integration-plan.test.js` should pin `src/sim.js`
diffs that name those symbols to `endurance:true`.

## G3. Documentation-only pull requests skip the heavy gate (no finding)

The planner's `safe` list lets `docs/*.md` and `tools/dev/*` skip `careers` and `integrated`. `tests/qa-diag.test.js`
reads `docs/BACKLOG.md`, but the separate `tests` workflow (`test.yml`) runs `npm test` on every pull request without a
path filter, so a broken backlog is still caught. The gate's own summary says as much.

## #137 desktop QA policy

My written verdict on #137 is in #65. Relevant to the gate: the paths it adds to the planner's `safe` list are
documents or developer scripts, and `grep -rn tools/dev .github/workflows` finds no workflow that runs them (only
`package.json` scripts and tests reference them).
