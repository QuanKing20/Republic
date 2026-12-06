# QA workflow audit (issue #65, claude-qa lane)

Scope: the 19 workflows in `.github/workflows/` at head `9aef3d0`, read in full, plus the check results of `9b2655f` (the last head with every hosted check finished).
Question for each: can it be green without having done its job (silent skip, misleading success), is it outdated, does it duplicate another, where is the time spent.

Status of the facts below: **measured** = read from workflow files or hosted check data; **judgement** = my reading of the effect.

## What is sound (measured)
* Every `uses:` is pinned to a 40-character commit SHA; every workflow sets `permissions:` (read-only except where a job needs more); every job has `timeout-minutes`.
* The one `npm install` (exhaustive-system-audit, audit-only parser) is exact-pinned and `--ignore-scripts`; every other job uses `npm ci --ignore-scripts` against `package-lock.json`.
* Every `pip install` pins an exact version.
* `test.yml` declares `shell: bash` (which adds `-eo pipefail`), so `node --test … | tee log` fails when a test fails; the aggregate `test` check requires `needs.regression.result == success` and runs with `always()` so a cancelled or failed shard cannot read as success.
* `if: always()` appears only on artifact upload and summary steps, never on a step that decides the result. `|| true` appears only on summary appends.
* `exhaustive-system-audit` uses `set +e` but exits 1 if either ledger step failed.

## Findings
| # | Finding | Evidence | Effect | Action |
|---|---|---|---|---|
| 1 | **Branch- and label-gated jobs report "skipped", and a skipped check is not a failure.** `alpha-endurance` (2 jobs), `deep-graphics` (2), `exhaustive-system-audit` (1), `legislative-comparison` (1) run only when the pull request's head branch has one specific name; `qa.yml` `deep`/`integrated-*` and `qa-parallel-experiment` run only on a label, a push to `main` or a manual dispatch. | On `9b2655f` nine checks were `skipped` (interaction-inspector, matched-funnel, integrated-browser, deep, integrated-simulation, browser-endurance, graphics-inspector, full-history-ledger, active-career). | A pull request into `chatgpt/integrated-alpha` shows a green set of checks in which the browser endurance, graphics and funnel jobs never ran. The workflow rule "a passing workflow is insufficient if mandatory jobs were skipped" cannot be seen from the check list. | Proposed to ChatGPT (owner of the integration gate): one `gate` job per PR that lists each mandatory job as ran / skipped-by-design (with the reason) and fails if a job required for the files changed was skipped. Not implemented here because those workflows belong to other lanes. |
| 2 | **The authoritative baseline was not regression-tested after a merge.** `test.yml` ran on pushes to `main` and on pull requests only; `chatgpt/integrated-alpha` received `codeql`, `secret-scan` and `cross-browser-storage` on push but not the 892-test regression. | `on.push.branches: [main]` | With trunk-based development the combined revision is what matters; the PR check tests the merge with the base *at that time*. | **Fixed in this branch:** `test.yml` also runs on pushes to `chatgpt/integrated-alpha`. |
| 3 | **A failed shard listing could run the wrong set.** `mapfile -t FILES < <(node tools/ci/shard.js files …)` hides the exit status of the process substitution; an empty list makes `node --test` discover and run files by its own rule. | `test.yml` regression step | A broken shard planner would not fail the job; it would change what runs (the earlier `shard.js verify` step makes this unlikely). | **Fixed in this branch:** the step fails when the list is empty. |
| 4 | The regression shards are unbalanced: 207 s, 125 s, 130 s, 104 s (wall clock = the slowest). | check-run timings of `9b2655f` | The slowest shard sets CI latency; shard 1 is about 1.6–2× the others. | Re-measure with `node tools/ci/shard.js measure` and update the timing table; new `qa-*` tests were added after the last measurement. Not done: needs the measure run on a quiet machine. |
| 5 | The mandatory graphical jobs of `qa.yml` passed `--gui`, but when Playwright could not start the stage returned an *info* note and the job stayed green. | `tools/qa/qa.js` `guiStage`, reproduced by reading | A broken browser install turns "graphical QA passed" into "graphical QA did not run". | **Fixed in this branch:** explicit `--gui` makes it a high finding (tests/qa-fail-on.test.js). |
| 6 | `qa.js --fail-on` accepted any string; a typo meant "never fail". `static`, `gui` and `perf` ignored it. `qa.yml` validates its own input before calling; `qa-parallel-experiment.yml` passes a constant; local runs and any future caller had no check. | `tools/qa/qa.js` | Same class as #5. | **Fixed in this branch** (exit 2 on an unknown value, one shared `failsGate`). |
| 7 | Browser coverage: the career lifecycle ran on Chromium only (storage on three engines). | earlier state of `cross-browser-storage.yml` | Firefox and WebKit regressions in create/import/export/recovery were invisible. | **Done earlier in this branch** (4 configurations, run 47671332864, all green). |
| 8 | `career-interface`, `portrait-preview` and `windows-compatibility` are path-filtered. A change outside their paths correctly skips them; a change to a shared file they depend on but do not list would skip them wrongly. | `on.pull_request.paths` | Not shown to be wrong; listed because path filters are the usual source of silent skips. | Open: needs a dependency walk per workflow (which `src/*.js` the harness loads) to prove the filters cover them. `src/**` is already listed for the cross-browser jobs. |
| 9 | Duplicate work: `repository-audit`, `preview`, `portrait-preview` and `art-coherence-preview` each run `npm ci` and Playwright install (about 20–40 s each). | step lists | Small. CI minutes are free for this public repository. | No action; merging them would couple unrelated gates. |

## Not found
No `continue-on-error`, no `exit 0` that masks a failure (the one `exit 0` in `portrait-catalog-integration` is "nothing to commit"), no unpinned action, no unpinned pip package, no job without a timeout.

## Counts as of the last finished head (`9b2655f`)
Hosted checks: success 18 (including 4 of 4 regression shards, CodeQL for JavaScript and Python, secret-scan, windows, quick, real-interface, visual-atlas, preview, inventory), failure 0, skipped 9 (listed in #1).
