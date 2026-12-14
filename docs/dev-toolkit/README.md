# Development toolkit: repository intelligence and replay

Development-only tools. They never ship in the packaged game, never change game state definitions, and never replace a
required check. Every output is advisory.

## Commands

```
node tools/dev/depmap.js --map                      # sizes, duplicates, per-file definitions and callers
node tools/dev/depmap.js "law ledger"               # ranked files with line numbers and possible tests
node tools/dev/brief.js "twelve quarter second reading"   # bounded task briefing (default 2400 chars)
node tools/dev/bench-intel.js                       # paired discovery benchmark against #243 and text search

node tools/dev/replay-capture.js injected-budget-crash --minimize
node tools/dev/replay-capture.js lg-federal-overcount --rev=e496023aa --minimize   # replay old sources
node tools/dev/historical-repro.js                  # every historical defect + its negative control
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
