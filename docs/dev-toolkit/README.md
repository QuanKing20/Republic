# Development toolkit: repository intelligence and replay

Development-only tools. They never ship in the packaged game, never change game state definitions, and never replace a
required check. Every output is advisory.

## Commands

```
node tools/dev/depmap.js --map                      # sizes, duplicates, per-file definitions and callers
node tools/dev/depmap.js "law ledger"               # ranked files with line numbers and possible tests
node tools/dev/brief.js "twelve quarter second reading"   # bounded task briefing (default 2400 chars)
node tools/dev/bench-intel.js                       # paired discovery benchmark against #243 and text search
node tools/dev/bench-brief.js                       # briefing accuracy on 24 tasks from other authors' commits
node tools/dev/bench-scope.js                       # scope-aware callers vs the lexical map
node tools/dev/eval/harvest-tasks.js                # rebuild eval/tasks.json from history (only on a frozen head)

node tools/dev/replay-capture.js injected-budget-crash --minimize
node tools/dev/replay-capture.js lg-federal-overcount --rev=e496023aa --minimize   # replay old sources
node tools/dev/historical-repro.js                  # every historical defect, its control, and the corpus rate

node tools/qa/lab/queue-cli.js --test=<name> --browser=<script> --ollama --comfy   # one bounded queue
node tools/qa/lab/queue-cli.js --status             # what ran, what is cached, machine budget
node tools/dev/bench-scheduler.js                   # concurrency, memory contention, duplicates and recovery, measured

node tools/dev/eval/verify-tasks.js --all           # re-derive the task set's file lists (git or the commit API)
node tools/dev/mutations.js                         # targeted mutants: a surviving one is a missing test
node --expose-gc tools/dev/profile-memory.js        # retained heap of every toolkit structure
node tools/ci/plan-simulation.js --shards=4,6       # predicted critical path of the full-simulation gate
node tools/ci/ingest-simulation.js --from=cases --run=<id> --tree=<sha>   # refresh the timing profile
```

## What the dependency map contains

- **Load order** from `index.html`, so "what must load before this file" is a fact, not a guess.
- **Definitions** (function declarations, assigned functions, classes) with file and line. A bare `const` inside a
  one-line function cannot be told from a global without a parser, so it is kept as an unpromoted value.
- **Calls** per file (a declaration is not a call), and **callers** of any symbol.
- **Cross-file references**, so `fileDeps(file)` lists the files it reads symbols from, in load order.
- **Impact**: who uses a symbol, two levels deep by default (`impact`).
- **Possible tests**: test files that name the symbol.
- **Duplicates**: names declared in more than one file (27 at this revision) — a real hazard in a shared scope.

## What the replay adapter contains

- `boot(root)` loads the game's own `index.html` scripts into an isolated context with a fake DOM and the seeded game.
  Each run gets a fresh context; two runs of the same code give the same state (`two runs from fresh contexts` test).
- `runSequence(scenario, {root, stepIds})` executes committed steps and returns a stable signature or `null`.
- Signatures: a scenario's `expect` returns `null` or a string; an exception becomes `ERR:<name>:<message> <file:line>`.
  Absolute checkout paths and 4+ digit numbers are normalised, so the same defect has one name everywhere.
- `capture()` runs the sequence twice and records revision, Node version, source hash, boot time and stability.
- `materialize(root, rev)` writes an older revision's `index.html` and `src/` to a temp tree, so a defect is replayed on
  the sources that had it.
- `minimize()` from #243 reduces a step list; the adapter supplies `run`, so a sequence of real gameplay steps is
  reduced with the same bounded, single-deletion algorithm.

Scenarios are committed modules (`tools/dev/replay/scenarios.js`), never JSON from a user's machine, so no arbitrary
code is executed from captured data.

## Scope-aware callers

`build(root, {scoped: true})` (or `tools/dev/scope.js` directly) resolves block and function bindings, so a call
shadowed by a local `const`, parameter, catch binding or arrow parameter is not reported as a caller of the global
symbol. The default map is unchanged. Measured on 12 symbols: 159 of 1,223 call sites are local; `add` keeps 25 of its
178 lexical callers. Index cost 461 → 797 ms, +36 MB heap; symbol ranking identical. Details:
`bench-scope.md`.

## Independent task evaluation

`tools/dev/eval/tasks.json` holds 24 tasks whose text is another author's commit subject and whose expected files are
the `src/` files that commit changed. On it: depmap 12.5% top-1 / 37.5% recall@4, versus 16.7% / 32.6% before this
phase, text search 8.3% / 29.9%, `intel.js` 12.5% / 26.4%. One bookkeeping commit accounts for the top-1 difference;
see `bench-brief.md` for every case.

## Evidence and CI

The task set's file lists live in `eval/provenance.json` with a digest. A full clone re-reads every commit from git and
requires an exact match; a shallow hosted checkout (one commit, so `git show <old sha>` fails) verifies the record and
says so, and `verify-tasks.js --api` re-derives it from 24 commit-metadata requests without downloading the repository.
Details, the CI measurement and the six-shard change: `phase3.md`.

## Work scheduler

`tools/qa/lab/scheduler.js` and `queue-cli.js` coordinate tests, browser automation, Ollama and ComfyUI: one image job
at a time and alone, one browser job, local model work never beside image work, a journal after every job, duplicate
suppression, one recovery of interrupted work, priority and an adaptive per-class cap. It reuses
`tools/qa/lab/resources.js` and starts no service. Measured: 24 duplicate submissions → 8 jobs; a repeated plan → 0
executions; a 24-job plan at budget 4 never exceeds 4 concurrent jobs (fixed width 8: 8, in less wall time — the
scheduler trades speed for a bounded machine). Details: `bench-scheduler.md`.

## Measured at `8172feb76` (Node 26.14.0, Windows)

See `bench-intel.md` and `historical-repro.md` in this folder:

| Query set | text search | intel.js (#243) | depmap |
|---|---|---|---|
| 15 symbols, top-1 file | 46.7% | 100% | 100% |
| 15 symbols, top-3 | 86.7% | 100% | 100% |
| 8 task briefs, top-1 | 37.5% | 37.5% | 37.5% |
| 8 task briefs, coverage | 75.0% | 38.0% | 56.0% |

Index 412 ms, 0.14 ms per query, ~6 MB retained heap. Historical defects: 3 of 3 reproduced with a stable signature,
each reduced, each clean on the control tree.

## Limits (not hidden)

- The 8 task briefs were written by the same author who chose the expected files; the sample has no statistical power.
- A lexical map cannot resolve shadowed locals, object properties or dynamic calls.
- Minimisation is single-deletion under the observed oracle, not a proof of global minimality. A "missing feature"
  signature can reduce to zero steps because it describes the build, not the actions.
- The benchmark runs text search and both maps in one process without forced GC; heap numbers are approximate.
- `materialize` needs git history. In a shallow clone an old revision is simply unavailable, and the tool says so.
- The independent task set is 24 commits by other authors, not a random sample of user tasks; bookkeeping commits are
  unwinnable for a lexical tool and stay in the table. It can show a gain cannot be manufactured by choosing the cases.
- Scope analysis does not model `with`, `eval`, object properties or dynamic calls; a name is local when any enclosing
  scope declares it. Numbers are call-site counts, not proof that every removal is correct.
- The corpus has five real defects. That is a corpus, not a rate over "eligible captured failures".
- The scheduler bounds concurrency; it does not make work faster. Wall times include process startup and a shared
  machine. Its memory figure is each job's self-reported RSS times peak jobs, not a system measurement.
- Mutation testing covers six hand-written mutants in one module; a killed mutant shows a test failed, not that it
  failed for the right reason.
- The plan model for the full-simulation gate uses recorded durations; the six-shard schedule it predicts has not yet
  run on a hosted runner.
