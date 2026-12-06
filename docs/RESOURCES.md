# Development resources on one machine

Republic is developed on a single laptop that also generates artwork and runs local models, so test runs, artwork
batches and visual QA compete for 16 threads, 16 GB of memory and one 8 GB GPU. This page describes the tooling that
decides how much of the machine each job may use, what it measured, and what it deliberately refuses to do.

Nothing here is part of the game. The tools live in `tools/dev/`, write only to the resources directory, and are never
loaded by `index.html`.

## Where things go

| Path | Contents |
|---|---|
| `D:\Documents\Republic\Republic-Resources\reports` | benchmark JSON and Markdown, `summary.md` |
| `...\logs\jobs.jsonl` | one redacted record per timed job |
| `...\locks` | the test lock and the GPU lease (advisory) |
| `...\cache\runs.json` | fingerprints of suites that already passed on an unchanged tree |

If `D:\` is absent the tools use `<project>/resources`; `REPUBLIC_RESOURCES` overrides both. Caches, checkpoints and
generated images stay where they are today, on D:, and are never deleted by this tooling.

## One launcher

```powershell
.\Republic.ps1 status     # what the machine is doing now, and how many test workers it can afford
.\Republic.ps1 test       # full suite at the planned worker count; skips a duplicate of an unchanged run
.\Republic.ps1 quick      # 12 slowest files, same planning and logging
.\Republic.ps1 bench      # 4 / 8 / 15 workers on the identical suite
.\Republic.ps1 qa         # interaction audit, holding the GPU lease
.\Republic.ps1 art -- python comfy_batch.py   # take the GPU, run the batch, hand the card back
.\Republic.ps1 gpu        # who holds the card and what Ollama is keeping loaded
.\Republic.ps1 report     # aggregate timings into a shareable page
.\Republic.ps1 sweep      # remove a stale lease, list stray test processes (never kills them)
```

The npm equivalents are `npm run test:auto`, `test:quick`, `bench`, `dev:status`, `dev:gpu` and `dev:report`.
`npm test` itself is unchanged so CI and other contributors keep the plain command.

## How many test workers

`tools/dev/plan.js` computes the figure from a live snapshot (available memory, thread count, whether ComfyUI or Ollama
is running, GPU utilisation):

1. `(available MB - 2560 MB reserve) / 384 MB per worker`
2. capped at `threads - 1`, so one thread stays free for the system
3. capped at **4 while artwork generation is running**
4. capped at 2 above 92% memory use, forced to **1** above 96%, never below 1

The reserve keeps the OS, the artwork server and a browser alive; a run that pushes the machine into paging is slower
than a smaller run and also drags down whatever else is running. `--preferQuiet` caps at 8, where the measured curve
flattens.

## Measured: identical suite at 4, 8 and 15 workers

79 files, 766 tests, same file list in every arm, artwork generation running throughout (RTX 5070, 16 threads,
15,805 MB). Numbers from `reports/bench-2026-12-06T05-07-31.json`:

| workers | wall | peak private (test tree) | per worker | peak paging | peak processes |
|---:|---:|---:|---:|---:|---:|
| 4 | 156.2 s | 1,256 MB | 314 MB | 3,342 pages/s | 9 |
| 8 | 119.7 s | 1,939 MB | 242 MB | 702 pages/s | 13 |
| 15 | 95.8 s | 3,017 MB | 201 MB | 8,307 pages/s | 19 |

Reading: 4 to 8 workers buys 36 s for 0.7 GB; 8 to 15 buys another 24 s for 1.1 GB and a paging burst six times larger
than at 8. Four workers leave roughly 4 GB of headroom under ComfyUI, which is why artwork runs are capped there, and
6-8 is where normal development sits. The earlier 512 MB per-worker planning figure was about 1.6x the measured
4-worker tail; it is now 384 MB, the measured tail plus about a quarter.

The benchmark is reproducible: `npm run bench`, then read `reports/bench-*.md`. The sampler records system commit,
pages/sec and the private bytes of the run's own process tree once a second; it reads counters and changes nothing.

## No duplicate work

* A single lock (`locks/tests.lock`) means a second `run.js test` refuses to start while one is running, naming the
  holder and its start time. `--wait=120` queues instead. A lock whose owner has died is reclaimed automatically.
* `--cache` reuses a pass only for the identical command on an identical tree (HEAD plus `git status`). Anything
  uncommitted changes the fingerprint; CI never passes `--cache`.
* Processes started outside this tooling are reported, never killed. `.\Republic.ps1 sweep` lists them.

## GPU coordination

`tools/dev/gpu.js` holds an advisory lease (`locks/gpu.json`: job, pid, expiry) so two Republic jobs cannot share the
card. Before taking it, it reads the driver's compute-process list, the ComfyUI process, Ollama's loaded models and
utilisation; a card that is genuinely in use is never taken. `art` and `qa` release the lease when they finish, and the
art batch additionally asks Ollama to unload its models (`keep_alive: 0`), which frees VRAM immediately while leaving
the weights cached on disk, so the next batch reloads instead of downloading.

ComfyUI itself is not stopped: it may be the owner's session, and stopping it is the owner's decision.

## Reporting without leaking the machine

`.\Republic.ps1 report` writes `reports/summary.md` with thread count, RAM size, GPU model, benchmark table and the last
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
