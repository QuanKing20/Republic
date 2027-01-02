# Development resources on one machine

Federalis is developed on a single laptop that also generates artwork and runs local models, so test runs, artwork
batches and visual QA compete for 16 threads, 16 GB of memory and one 8 GB GPU. This page describes the tooling that
decides how much of the machine each job may use, what it measured, and what it deliberately refuses to do.

Nothing here is part of the game. The tools live in `tools/dev/`, write only to the resources directory, and are never
loaded by `index.html`.

## Where things go

| Path | Contents |
|---|---|
| `D:\Documents\Federalis\Federalis-Resources\reports` | benchmark JSON and Markdown, `summary.md` |
| `...\logs\jobs.jsonl` | one redacted record per timed job |
| `...\locks` | the test lock and the GPU lease (advisory) |
| `...\cache\runs.json` | fingerprints of suites that already passed on an unchanged tree |

If `D:\` is absent the tools use `<project>/resources`; `FEDERALIS_RESOURCES` overrides both. Caches, checkpoints and
generated images stay where they are today, on D:, and are never deleted by this tooling.

## One launcher

There is no second launcher. The existing QA entry point carries the development tasks, and the numbered
double-click files in `QA/` are the owner's interface to them:

```powershell
.\scripts\windows\qa-lab.ps1 status     # what the machine is doing, and how many test workers it can afford
.\scripts\windows\qa-lab.ps1 test       # full suite at the planned count; skips a duplicate of an unchanged run
.\scripts\windows\qa-lab.ps1 changed    # only the tests a local change can affect (never the merge gate)
.\scripts\windows\qa-lab.ps1 bench      # 4 / 8 / 15 workers on the identical suite
.\scripts\windows\qa-lab.ps1 gpu        # who holds the card, and what Ollama is keeping loaded
.\scripts\windows\qa-lab.ps1 perf       # the existing speed test, unchanged
```

`QA/10 Development status.cmd`, `QA/11 Run tests.cmd` and `QA/12 Benchmark workers.cmd` call the same three tasks, so the
owner still double-clicks one file. `npm run test:auto`, `test:quick`, `bench`, `dev:status`, `dev:gpu` and
`dev:report` are the equivalents for a terminal; plain `npm test` is unchanged for CI.

## How many test workers

`tools/dev/plan.js` computes the figure from a live snapshot (available memory, thread count, whether ComfyUI or Ollama
is running, GPU utilisation):

1. `(available MB - 2048 MB reserve) / 384 MB per worker`
2. capped at `threads - 1`, so one thread stays free for the system
3. capped at **8 while artwork generation is running**
4. capped at 2 above 92% memory use, forced to **1** above 96%, never below 1
5. default local runs also stop at 8 (`--full` lifts that); CI is unaffected

The reserve keeps the OS, this tooling and a browser alive; a run that pushes the machine into paging is slower than a
smaller run and also drags down whatever else is running. ComfyUI's own footprint is already counted as used memory, so
an open ComfyUI no longer forces a quarter-speed run. A missing memory measurement is not treated as plenty: it runs
one worker rather than guessing.

## Measured: identical suite at 4, 8 and 15 workers

Current alpha suite, 94 files / 881 tests, same file list in every arm, artwork generation running throughout (RTX 5070,
16 threads, 15,805 MB). `node tools/dev/bench.js --workers=4,8,15`, 2026-12-06:

| workers | wall | peak private (test tree) | per worker | peak paging | peak processes |
|---:|---:|---:|---:|---:|---:|
| 4 | 162.9 s | 1,216 MB | 304 MB | 433 pages/s | 10 |
| 8 | 111.9 s | 2,019 MB | 252 MB | 2,079 pages/s | 12 |
| 15 | 115.5 s | 2,941 MB | 196 MB | 159 pages/s | 20 |

Reading: 4 to 8 workers buys 51 s for 0.8 GB; 8 to 15 is 3.6 s **slower** while using another 0.9 GB, so 8 is the
ceiling that buys anything. The earlier 79-file suite showed the same shape (4/8/15: 156.2/119.7/95.8 s, with a
six-times-larger paging burst at 15). An end-to-end run at the planner's choice (7 workers, 95 files including the new
dev tools) passed in **118.4 s with a 1,744 MB peak** - 27% faster than the old 4-worker cap on the same machine. The
512 MB per-worker planning figure was about 1.6x the measured 4-worker tail; 384 MB is the tail plus about a quarter.

The benchmark is reproducible: `npm run bench`, then read `reports/bench-*.md`. The sampler records system commit,
pages/sec and the private bytes of the run's own process tree once a second; it reads counters and changes nothing.

## No duplicate work

* A single lock (`locks/tests.lock`) means a second `run.js test` refuses to start while one is running, naming the
  holder and its start time. `--wait=120` waits up to 120 seconds for release, then makes a new exclusive acquisition;
  it never steals a live lock. A dead owner's lock can be reclaimed under a separate recovery mutex.
  If a recovery process itself dies, inspect the owner before manually removing an orphaned `*.reclaiming` file.
* `--cache` reuses a local pass only for the same observed checkout, exact command (including worker count),
  runtime, environment, Git inventory, tracked raw bytes and bounded untracked/ignored inputs. On a stable hit
  the key is checked again; successful runs are cached only if their pre/post keys match. The runner's own
  untracked lock/cache/log outputs are excluded, not project evidence. An incomplete/oversized snapshot runs
  without reuse. CI and full release gates never rely on this local cache. See [cache integrity](tech-cache/README.md)
  for exact limits and remaining external/time-dependence caveats.
* Processes started outside this tooling are reported, never killed. `.\Federalis.ps1 sweep` lists them.

## Run only what changed

`tools/dev/select.js` maps a local change to the tests that can actually be affected and runs them through the same lock,
cache and sampler (`npm run test:changed`, `qa-lab.ps1 changed`). It is a convenience for the inner loop, never the merge
gate: `npm test` and every CI shard still run all files.

* A test file changed: run that test.
* A source file with a test named after it: run that test (`src/congress.js` -> `tests/congress.test.js`).
* Otherwise: run tests that changed in the same commit as the file **at least twice** in the recorded history. One
  co-change is noise; a repeat is evidence.
* A shared file (`tests/harness.js`, `src/util.js`, `src/data.js`, `src/sim.js`, `index.html`, `package.json`, the save
  code), an unclassified path, or a source with no mapping: run everything. It fails closed.
* Documentation and QA screenshots: no unit test, with the merge gate named in the output.

Accuracy is measured, not asserted: `node tools/dev/select.js --evaluate` rebuilds the map without each historical
commit and checks whether the tests that commit changed would have been selected. On this repository's last 250 commits
(23 commits touching both source and tests) recall was **97.4% (38/39)**, with 20 of those commits conservatively
falling back to the whole suite and none of the misses being silently skipped.

## Classify a failure

`node tools/dev/triage.js <tap-log>` groups failures by evidence - out of memory, missing module, timeout, assertion,
crash - and reports the likely source from the stack plus a one-file reproduction command. It does not guess from a test
name, re-run anything or edit a test. `tools/dev/run.js test` writes TAP when given `--reporter=tap`; pipe it to triage.

## GPU coordination

`tools/dev/gpu.js` holds an advisory lease (`locks/gpu.json`: job, owner pid, expiry, models present at acquisition) so
two Federalis jobs cannot share the card:

```powershell
node tools/dev/gpu.js run --job=art --ttl=3600 -- python comfy_batch.py   # take, run, hand back, unload our models
node tools/dev/gpu.js status
```

* The lease file is created exclusively, so two jobs starting at the same instant cannot both win; the loser is told who
  holds it. Ownership is a real long-lived pid: `acquire` refuses to run without `--pid`, because a one-shot command's
  pid dies with it and would leave a lease that is stale immediately.
* A lease is never stolen from a live process, even past its expiry; a lease from a dead pid is replaced.
* "Busy" is decided from evidence: a driver compute process holding at least 150 MB, a loaded Ollama model, a non-empty
  ComfyUI queue, or utilisation above 40%. An open but idle ComfyUI (empty queue) counts as free; an open ComfyUI whose
  queue cannot be read counts as busy, because it cannot be proven idle.
* On release, only models that appeared during the lease are unloaded: a model that was already resident belongs to
  another job. Weights stay cached on disk, so the next batch reloads instead of downloading.
* Releasing from a pid that does not own the lease is refused.

ComfyUI itself is not stopped: it may be the owner's session, and stopping it is the owner's decision.

## Reporting without leaking the machine

`.\Federalis.ps1 report` writes `reports/summary.md` with thread count, RAM size, GPU model, benchmark table and the last
jobs. Paths outside the project, the home directory, the account name and identifier-shaped strings are replaced before
anything is written, so the page can be pasted into an issue.

## What this does not do

* It never terminates a process it did not start; it never disables Defender, memory protection or any security
  setting; it touches no branch but its own.
* It does not tune the game's runtime. Test speed is a development concern; the shipped game is unaffected.
* Expensive release matrices still run on the existing GitHub Actions shards (`tools/ci/shard.js`, `test.yml`), which
  is free and does not compete with artwork locally.

## Cache and allocation notes

* `src/sim.js` serialises a save once (`saveText()`); text packing only happens above 1.5 MB, so the common path does
  not stringify twice.
* Visual QA reuses one browser context per run instead of launching Chromium per page (`tools/shots.js`, `tools/qa`).
* Benchmark runs reuse a single Node process per arm and one sampler process, not one per file.
