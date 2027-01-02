# Integration and CI acceleration (phase 3)

Branch `freebuff/desktop-toolkit-integration-1214`, from the frozen `137ccd6cce3ee3b0eb7aaf5a7f44d0380dc8621d` (#246).
This phase integrates the phase-2 toolkit work onto that head, replaces the history check that failed on a hosted
runner, and uses the timing evidence the repository already collected to shorten the longest pull-request check.

Nothing here touches `src/`, the save shape, the playable package, dependencies, spending or another lane's branch.

## 1. Integration

Phase 2 was one work commit (`e0d267a4d`) on the #243/#245 lineage. It was cherry-picked, not merged: the whole-tree
difference between that lineage and #246 would have deleted #246's law-review work and its simulation timing schedule
(`tools/ci/simulation-times-242.json`, `tests/office-law-twelve.test.js`, `tools/qa/qa-law-twelve.js`). Only the
commit's own 33-file change was applied. `DEVELOPMENT.md` conflicted in the section it adds at the top and was kept in
full.

## 2. The hosted regression failure

`tests/dev-toolkit-brief-eval.test.js:17` ran `git show --name-only fcbb53a67…` for every case in the independent task
set. Run 49362840230 (job 151914494878, shard 1/4) failed with `fatal: bad object` because `actions/checkout` used
`fetch-depth: 1` there: the runner holds one commit and none of the 24 historical commits. The other three shards passed
because that file fell into shard 1 only.

The check is replaced, not removed:

- `tools/dev/eval/provenance.json` holds the file list each commit changed, read with
  `git show --name-only --format= <sha>`, plus a SHA-256 digest over `id | sha | changed files`.
- `tools/dev/eval/provenance.js` verifies the record's shape, coverage, duplicate ids, plausible paths, that every
  expected file is in the recorded list, and the digest. When the commit objects exist it **re-reads git and requires
  an exact match** with the record; a mismatch fails. When they do not exist it verifies the record and reports
  `mode: record, shallow: true` instead of pretending to have read history. Asking for `mode: "git"` in a shallow
  checkout throws and names the missing commits.
- `tools/dev/eval/verify-tasks.js` adds `--git`, `--record`, `--api`, `--all` and `--refresh`. `--api` reads each
  commit's file list from `GET /repos/{owner}/{repo}/commits/{sha}` with the workflow token: 24 metadata requests, no
  clone and no fetch. The `tests` workflow runs `--all` on shard 1, so the record is re-derived independently on every
  pull request without downloading the repository.
- `tests/dev-toolkit-evidence.test.js` keeps a real negative control: it builds a two-commit repository, clones it with
  `--depth 1`, and asserts that the automatic check uses the record there while a strict git check fails and names the
  commits. It also asserts a full clone uses the strong path (this workspace does).

Tampering is covered: an edited file list breaks the digest; a trimmed record fails coverage even with a recomputed
digest; a case naming a different commit fails; an implausible path fails.

## 3. CI: what the existing evidence shows

Wall times from the two runs of the current head (no new measurements were invented):

| Check | #242 head (`1696fce3`) | #246 head (`137ccd6c`) |
|---|---|---|
| tests, 4 shards | — | 4 shards, 4:05–4:44, `test` gate 0:05 |
| qa quick | — | 4:07 |
| integrated browser | — | 5:45 |
| full simulation, 4 shard jobs | 4 shards | 12:29 / 14:14 / 14:16 / **17:25** |
| simulation assembly | — | 2:36 |
| **pull-request critical path** | — | **17:25 + 2:36 ≈ 20 min** |

Per-case wall times from the case artifacts of run 49357142393 (109 cases, 11,524 s of measured work) show the shard
assignment was 27% off: shard 1 carried 3,677 s of work while shard 3 carried 2,405 s, because the profile had been
measured on `1696fce3` and per-case costs had moved.

## 4. CI: the change

- `tools/ci/simulation-times-1214.json` is a refreshed profile built by `tools/ci/ingest-simulation.js` from that run's
  four case artifacts (same 109 keys, same case digest, new wall times).
- `tools/ci/plan-simulation.js` models the gate offline with the planner the runners use (longest first, ties by key,
  onto the least loaded shard) and a per-shard worker model: 3 processes, dispatched in list order, no pre-emption. On
  the refreshed profile it predicts 987 s for four shards (measured 1,025 s, 3.8% off) and **670 s for six** with the
  same total work. `tests/ci-simulation-plan.test.js` holds the model to the measurement and the improvement.
- The workflow now runs six shards (`max-parallel: 6`), in preparation and in assembly, and passes the calibrated
  profile on **every** branch. Before this change only `work/desktop-next-1214` received it; every other branch ran
  with cold-start weights (300 s planner, 100 s otherwise).
- A profile that does not cover the current case inventory is ignored with a printed notice instead of aborting the
  gate. It only decides which runner gets which case; acceptance still reads every case result.

### Measured on hosted runners

Both schedules ran on this branch, with the same refreshed profile, the same 109 cases and the same acceptance:

| Run | Shard jobs (start → finish) | Worst shard | Assembly | Simulation critical path |
|---|---|---|---|---|
| #246, four shards, stale profile | 12:29 / 14:14 / 14:16 / 17:25 | 1,025 s | 156 s | **1,181 s** |
| six shards, refreshed profile (49377078792) | 8:16 / 9:47 / 10:45 / 14:02 / 14:50 / 15:35 | 935 s | 131 s | **1,066 s** |
| four shards, refreshed profile (49381053509) | 13:22 / 13:41 / 14:46 / 17:53 | 1,072 s | 136 s | **1,208 s** |

Six shards is 10% shorter end to end than the original four-shard run and 12% shorter than four shards with the same
profile. The model predicted 987 s for four (measured 1,072 s, 8.6% off) and 670 s for six (measured 935 s, 40% off): at
six jobs the per-case cost rises, so the model is optimistic exactly when more runners work at once.

The plan was balanced where it could be, but the runners were not: the six-shard plan gave each shard about 1,920 s of
recorded work, and the measured work per shard ranged 1,428–2,687 s. Per-case cost varies by up to 1.9× between hosted
runners, so shard count buys less than a fixed-cost model says. Six shards uses about 17% more runner minutes
(6 × ~700 s against 4 × ~900 s) for the 10–12% wall gain; on a public repository those minutes are not billed.

Six shards is kept because it measured the shortest critical path. Eight would predict 514 s but not be measured here; do
not claim it.

## 5. Resource contention, measured

`node tools/dev/bench-scheduler.js` now has a contention stage: 24 jobs, each allocating 300 MB and holding it, with
each job reporting its own RSS.

| Plan | Jobs | Wall time | Peak concurrent | Memory held at once (estimate) |
|---|---|---|---|---|
| Fixed width 8 | 24 | 2,236 ms | 8 | 2,726 MB |
| Scheduler, budget 4 | 24 | 3,299 ms | 4 | 1,363 MB |

The budget halves concurrent memory and costs 1.48× wall time. That is the trade it exists for: the machine stays
usable. The earlier CPU-only stage is unchanged (883 ms at width 8 versus 1,680 ms at budget 4).

## 6. Targeted mutation testing

`node tools/dev/mutations.js` plants six defects in `tools/dev/eval/provenance.js` and runs
`tests/dev-toolkit-evidence.test.js` for each. The first run killed 3 of 6: a swapped commit reference, a record that
covers only some cases, and an implausible path were all unguarded. Three tests were added for those cases; the second
run killed 6 of 6. Source files are restored after every run and checked by digest.

Limits: six hand-written mutants in one module; a killed mutant shows that a test failed, not that it failed for the
right reason; the tool rewrites the working tree between runs, so it must not run beside another test process.

## 7. Runtime memory profile

`node --expose-gc tools/dev/profile-memory.js`, Node v26.14.0, 16 cores, 15,805 MB:

| Structure | Retained heap | Build time | RSS after |
|---|---|---|---|
| dependency map (default) | +5.2 MB | 214 ms | 66 MB |
| dependency map (scope-aware) | +4.8 MB | 392 ms | 97 MB |
| 24 briefings | +0.1 MB | 39 ms | 115 MB |
| repository index (`intel.js`) | +3.8 MB | 262 ms | 122 MB |
| 24 locator queries | +0 MB | 65 ms | 123 MB |
| scheduler queue, 500 jobs | +0.6 MB | 11 ms | 124 MB |

Peak heap 18.5 MB, high-water RSS 125 MB for the whole process. The scope-aware map costs about as much as the default
one here (the earlier +41 MB figure came from a different measurement point in `bench-brief.js`; both numbers are
recorded, and neither was taken with a forced collection). No tool needs a resident process.

## 8. Package exclusion

`tools/package.js` copies `index.html`, `src/` and `assets/` only. `tests/release-package.test.js` now also adds
`tools/dev/eval/*`, `tools/dev/scope.js` and `tools/qa/lab/scheduler.js` as developer-only input and asserts that the
archive bytes do not change, and that no archive entry begins with `Federalis/tools/`, `Federalis/tests/`,
`Federalis/docs/` or `Federalis/qa-report/`.

## 9. Limits

- The six-shard change is measured once (1,066 s against 1,181 s at four on #246); the plan model over-predicts at six
  because per-case cost rises with runner load, so its numbers are a lower bound on wall time.
- The plan model assumes uniform per-case cost; the two hosted runs show per-case cost varying up to 1.9×, so it is an
  estimate for choosing a count, not a promise of wall time.
- The API check in CI is 24 requests per run against the `GITHUB_TOKEN` rate limit (1,000 per hour per repository); a
  failed request is reported and does not fail the step, while a mismatch does.
- Mutation and memory results are from this laptop, not a hosted runner.
- Deep browser QA was not run here: no Playwright installation in this worktree, and no `src/` or interface file changed.
