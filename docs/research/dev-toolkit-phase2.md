# Development toolkit phase 2 — research note

Date: 2026-12-14. Scope: development tooling only. No player-facing code, save shape, dependency, package or CI policy
changes. This note records what was read before the work and how each claim is measured.

## 1. Scope-aware reading instead of a parser

Federalis's scripts share one global scope, so a name can be both a global symbol and a local binding. JavaScript resolves
an identifier through the scope chain: a `const`, `let`, `var`, parameter, function/class declaration or `catch` binding
in an enclosing scope shadows the global for that region. This is lexical, not dynamic (except `with` and `eval`, which
this codebase does not use; checked with the dependency map: no `with (` and no `eval (` in `src/`).

Sources: MDN "Grammar and types — scope" <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Grammar_and_types>,
MDN "Closures" <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures>, ECMA-262 §9.1 (Lexical
Environments) <https://tc39.es/ecma262/#sec-lexical-environments>. Acorn <https://github.com/acornjs/acorn> and
`web-tree-sitter` <https://github.com/tree-sitter/tree-sitter/blob/master/lib/binding_web/README.md> were re-checked as
the parser options; both remain dependency changes, which this lane forbids.

The implementation is a boundary analysis on the existing scanner: brace ranges, function headers (declarations,
expressions, methods, arrows with and without parentheses), parameter patterns (including destructuring), `const`/`let`
per block, `var` hoisted to the nearest function, `catch` bindings. It is deliberately approximate: no `with`, no `eval`
alias, no computed global access, and a name is treated as local when any enclosing scope declares it. The measured use
is caller attribution, where the analyser can only remove links, never invent one.

Measured: on 12 sampled symbols the lexical map counts 1,223 call sites, of which 159 (13.0%) are calls to a local binding
of the same name. `add` is the extreme case: 178 lexical callers, 25 real ones, because `add` is a local arrow inside
several functions and a global in `almanac.js`. Tree-wide, 1,289 call sites are local and cross-file references fall from
49,023 to 38,936 (−20.6%). Symbol ranking is unchanged on the same queries. Cost: index 597 → 889 ms (+48.8%, and
461 → 797 ms on an idle machine) and about +41 MB heap. Revisit `web-tree-sitter` if a task needs object properties or dynamic calls resolved; the lexical default
stays because it is 73% cheaper and its result is what the briefing and tests use.

## 2. Independent evaluation instead of author-written cases

The phase-1 task set was written by the same person who chose the expected files, so it could not show a real gain. The
phase-2 set is harvested from the repository's own history: the task text is the commit subject written by that change's
author, and the expected files are the `src/` files that same commit changed. No merge, checkpoint, release or bookkeeping
commit is included, and every expected file must still exist at HEAD. 24 cases were kept, each with the commit SHA, so the
test can re-verify the ground truth with `git show --name-only`.

This is independent of the toolkit author but not a random sample of user tasks: commit subjects tend to name the concept
the change touched, and some commits are process work ("apply patch 2-4/7") where no lexical tool can help. The reported
rate is therefore a lower bound for realistic wording, and the per-case table is published so the failures can be read.

## 3. Coordinating test, browser, model and image work

The four workloads differ in what they consume, not only in how long they take:

| Workload | Typical cost | Constraint |
|---|---|---|
| Regression tests | ~700 MB per worker (measured by the existing pool), one core each | parallel within a RAM budget |
| Browser automation | Chromium, ~1 GB per instance, several cores while a page loads | one at a time, or the machine swaps |
| Local model (Ollama) | several GB of RAM/VRAM while a model is loaded | shares the GPU; must not run beside image generation |
| Image generation (ComfyUI) | the whole GPU and several GB of VRAM | exclusive; the owner's portrait job has priority |

Endpoints checked against the official documentation: Ollama serves `GET /api/tags` on `http://localhost:11434` (base URL
and endpoint: <https://docs.ollama.com/api>, <https://docs.ollama.com/api/tags>); ComfyUI serves `GET /system_stats` on
port 8188 by default (<https://docs.comfy.org/>, source <https://github.com/comfyanonymous/ComfyUI>). Both are read-only
health checks; the scheduler never starts or installs either service.

The scheduler reuses `tools/qa/lab/resources.js` for CPU load, free RAM, GPU state and the portrait-job check, and adds:
per-class limits, one exclusive image slot, a journal written atomically after each job, duplicate suppression by key and
input hash, one automatic retry after an interruption and no retry after a second, priority with queue-order tie-breaking,
and a class cap that falls on failure and rises on quick success. The design is AIMD-like (additive increase, multiplicative
decrease) but bounded by the measured governor, not by a timer. No resident process is added.
