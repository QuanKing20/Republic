# Second tranche: measured intelligence and replay (Freebuff `toolkit-intelligence-replay`)

Base: #243 at `8172feb76`, branch `freebuff/toolkit-intelligence-replay-1214`. No edits to #237, #241, #242 or #243, no
dependency, no spending. This note records what was built, what it measured, and what it did not achieve.

## T1 — repository intelligence

Built on the advisory locator in #243 rather than beside it:

- `tools/dev/depmap.js`: load order from `index.html`; definitions with file and line; call sites (a declaration is not
  a call); callers; cross-file references in load order; reverse-dependency `impact`; duplicate names across files;
  possible tests per symbol; a task search that ranks by coverage of the request, not by a single lucky name.
- `tools/dev/brief.js`: bounded task briefing (default 2400 characters) with the files to read, their lines, callers,
  dependencies, possible tests, flags (uses `rnd`, touches the save version, writes HTML without `esc`) and the project
  rule that binds the file.
- `tools/dev/bench-intel.js`: paired measurement against text search and the #243 locator on the same working tree.
- `tools/dev/intel.js` from #243 is unchanged; the new map is a second tool that answers different questions (callers,
  dependencies, impact, briefings). It does not replace the locator.

Measured (`docs/dev-toolkit/bench-intel.md`, revision `8172feb76`, Node 26.14.0):

| Query set | text search | intel.js (#243) | depmap |
|---|---|---|---|
| 15 symbols, top-1 file | 46.7% | 100% | 100% |
| 15 symbols, top-3 | 86.7% | 100% | 100% |
| 8 task briefs, top-1 | 37.5% | 37.5% | 37.5% |
| 8 task briefs, coverage | 75.0% | 38.0% | 56.0% |

Index 412 ms for 61 files and 4,137 definitions; 0.14 ms per query; ~6 MB retained heap. The task-brief set was written
by the same author who chose the expected files, so the task numbers are a sanity check, not an independent result. The
symbol result is the one that matters: 15 of 15 non-ambiguous symbols resolved to the declaring file at rank 1.

Two ranking defects were found and fixed while measuring, both real: local `const` names inside one-line functions were
being counted as global definitions (they buried the owning file under the view file that mentioned the concept most),
and a file whose definitions covered more of the request lost to a file that matched one word exactly. The first fix
moved symbol top-1 from 93.3% to 100%; the second moved task top-1 from 25% to 37.5%.

Parser research is in `docs/research/dev-toolkit.md`: `web-tree-sitter` (MIT, 0 dependencies, needs a `.wasm` grammar),
`tree-sitter` Node bindings (native build), acorn (MIT, pure JS), universal-ctags (GPL-2.0 binary). Decision: no parser
dependency, with explicit revisit criteria.

## T2 — failure reproduction

- `tools/dev/replay.js`: boots the game's own scripts from its own `index.html` into an isolated context (fake DOM,
  seeded game); a fresh context per run; stable signature or `null`; exceptions become `ERR:<name>:<message> <file:line>`;
  normalisation of checkout paths and 4+ digit numbers; `capture()` runs twice and records revision, Node version, source
  hash, boot time and stability; `materialize(root, rev)` replays an older revision's sources.
- `tools/dev/replay/scenarios.js`: committed scenario modules (four), so no captured JSON can execute code.
- `tools/dev/replay-capture.js`: capture a scenario, optionally on an old revision, optionally minimised.
- `tools/dev/historical-repro.js`: each historical defect on the sources that had it, minimised, then replayed on the
  control tree.

Measured (`docs/dev-toolkit/historical-repro.md`):

| Defect | Old revision | Signature | Steps → minimised | Control |
|---|---|---|---|---|
| Federal statute counted as a competing state law | `e496023aa` | `SIG:lg-context-counts-federal(2 of 2)` | 4 → 2 | clean at HEAD |
| Evidence weight capped at four competitors | `e496023aa` | `SIG:lg-conf-weight(0.33!=0.25 for 6 competitors)` | 4 → 2 | clean at HEAD |
| Twelve-quarter check promised, never made | `cf181b79b` | `SIG:twelve-quarter-check-missing(lgTwelve,npcLawTwelve)` | 1 → 0 | clean at `6a1d08801` |

Plus a synthetic fault injection that proves the crash path: stable `ERR:Error:injected budget failure`, 4 → 3 steps.

Exit criteria from the registry are **not** claimed: "90% replay success on eligible captured deterministic failures"
and "30% less discovery time" need a corpus of captures and a human measurement, neither of which exists. Three
historical defects is a demonstration, not a rate.

## Tests

`tests/dev-toolkit-intel.test.js` (7) and `tests/dev-toolkit-replay.test.js` (8), 15 total. They cover the scanner
traps (text, comments, regex, template apostrophes, division), duplicate declarations, callers versus declarations,
task ranking, briefing bounds, the real game booting from its own page, deterministic replay, defect and negative
control on a fixture pair, capture stability, minimisation, error signatures and refusal of an invalid oracle result.
They fail on `8172feb76` because the modules do not exist there; nothing in them is conditional or tautological.

## Limits

- Single-deletion minimisation under an observed oracle; not globally minimal. A "missing feature" signature reduces to
  zero steps because it describes the build, not the actions.
- A lexical map cannot resolve shadowed locals, object properties or dynamic calls; duplicates are reported, not merged.
- Old-revision replay needs git history; a shallow clone cannot materialise it.
- The benchmark is small, author-written and single-process; heap numbers are approximate (no forced GC).
- No Tree-sitter trial was run, because installing it would be a dependency change, which this lane forbids.
