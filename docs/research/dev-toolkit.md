# Repository intelligence and automatic debugging — research note

Date: 2026-12-14. Scope: development tooling only (T1 repository intelligence, T2 failure reproduction from
`docs/development-toolkit-expansion.md`). No player-facing code, saves, packages or dependencies change.

## Why a parser was considered

Federalis is 61 classic scripts in one global scope, loaded in the order `index.html` lists them, with no build step and
no npm dependency at runtime. The questions a developer needs answered are: *which file defines this name, who calls
it, what must load before it, which tests name it, and what is safe to change?* A real syntax tree answers these
exactly; a lexical scan guesses.

## Options, checked 2026-12-14

| Option | Licence | What it needs | Fit for this repository |
|---|---|---|---|
| `web-tree-sitter` (WebAssembly bindings) | MIT | a `.js` loader plus a per-language `.wasm` grammar; grammar can be downloaded from the release or built with `tree-sitter build --wasm` (wasi-sdk since v0.26.1) | Accurate, but adds two binary artifacts and a grammar version to track |
| `tree-sitter` (Node bindings, `node-tree-sitter`) + `tree-sitter-javascript` | MIT | native addon build (needs a C toolchain on Windows) or prebuilt binary; grammar package | Heaviest option for a dependency-free project |
| `acorn` (+ `acorn-walk`) | MIT | pure JavaScript, no build step, parses ES modules/scripts into an AST | Smallest real-parser option; still a dependency and needs scope analysis written by hand |
| Universal Ctags (`universal-ctags`) | GPL-2.0 | external binary, `--output-format=json`, 100+ languages | Fine for tags, but GPL binary in a dev lane and no call graph |
| Hand-written scanner (chosen) | project code | nothing | No dependency, no binary, works on file:// and in CI |

Sources:
- Web Tree-sitter readme and package metadata: <https://github.com/tree-sitter/tree-sitter/blob/master/lib/binding_web/README.md>, <https://www.npmjs.com/package/web-tree-sitter> (0.27.2 listed at the time of writing, MIT, 0 dependencies, `.wasm` grammar required).
- Tree-sitter introduction and binding list: <https://tree-sitter.github.io/tree-sitter/>.
- Node bindings: <https://github.com/tree-sitter/node-tree-sitter> (MIT).
- Acorn: <https://github.com/acornjs/acorn> (MIT).
- Universal Ctags: <https://github.com/universal-ctags/ctags> (GPL-2.0) and `ctags(1)` output formats: <https://docs.ctags.io/en/latest/man/ctags.1.html>.

## What the hand-written scanner has to get right

Strings, comments, regular-expression literals and template *text* are not code. In this codebase the trap is a
template that contains an apostrophe (`` `don't` ``): a naive scanner treats the rest of the file as a string and
silently loses declarations. The scanner therefore keeps template text blanked and returns to code at `${`, and decides
"regex or division" from the previous significant token. The first version got this wrong and lost 40% of the code; the
regression test `an apostrophe in template text cannot swallow the code after it` holds the fix.

Limits of a lexical map, stated in the tool's own output: locals are not promoted to global symbols (a `const` inside a
one-line function cannot be told from a global without a parser), property access through an object is not resolved,
and a name declared in two files is reported as a duplicate rather than merged.

## Decision

No parser dependency. The measured result does not justify one:

- **Symbol discovery:** 15 of 16 sampled symbols resolved to their declaring file at rank 1 (100% top-1, 100% top-3);
  `intel.js` from #243 also scores 100% on the same set, plain text search scores 46.7%. `chs` was skipped because it is
  not declared as a function.
- **Task briefs (8 author-written):** depmap 37.5% top-1 and 56% expected-file coverage, `intel.js` 37.5% and 38%,
  text search 37.5% and 75%. The task gain is modest and the set is small and written by the same author, so this is a
  sanity check, not an independent benchmark.
- **Cost:** index build 412 ms for the whole repository, 0.14 ms per query, about 6 MB retained heap.
- **Revisit when:** symbol top-1 falls below 90% on a set of 50+ symbols, or scope-aware analysis (shadowing, object
  properties, dynamic calls) becomes necessary for a real task. At that point `web-tree-sitter` + `tree-sitter-javascript`
  is the first candidate, because it needs no native build; acorn is the second.

## Failure reproduction

The minimiser from #243 is unchanged and now has a real adapter. The adapter boots the game's own scripts from its own
`index.html` into an isolated context (fake DOM, seeded game), runs a named action sequence, and returns a signature;
each run gets a fresh context, so reproducibility is a property of the harness, not luck. The signature is normalised
(absolute checkout paths and 4+ digit numbers reduced) so the same defect has the same name on different machines.

Reproduced on real historical sources (`docs/dev-toolkit/historical-repro.md`):

| Defect | Old sources | Signature | Minimised | Control |
|---|---|---|---|---|
| Federal statute counted as competing state law | `e496023aa` | `SIG:lg-context-counts-federal(2 of 2)` | 4 → 2 steps | clean at HEAD |
| Evidence weight capped at four competitors | `e496023aa` | `SIG:lg-conf-weight(0.33!=0.25 for 6 competitors)` | 4 → 2 steps | clean at HEAD |
| Twelve-quarter check promised and never made | `cf181b79b` | `SIG:twelve-quarter-check-missing(lgTwelve,npcLawTwelve)` | 1 → 0 steps | clean at the fix commit (`6a1d08801`, another lane) |

The third case's control is the fix commit itself, not this lane's HEAD: the fix lives on
`freebuff/desktop-experience-233`, which is not an ancestor of this branch. That is stated in the evidence table.

## What is not claimed

- No independent benchmark, no user study, no measurement of a developer's time saved.
- No Tree-sitter trial was run: installing a package would be a dependency change, which this lane forbids.
- Minimisation is single-deletion under the observed oracle; it is not proven globally minimal, and a signature about a
  missing feature can reduce to zero steps (the signature is about the build, not the actions).
- The replay adapter is development-only: it runs committed scenario modules, never arbitrary user input, and writes no
  save data.
