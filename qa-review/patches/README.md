# Source patch from the QA recovery tree

`src-hardening-and-keyboard.diff` is the `src/` change set (plus the tests and tools it needs) from the claude-qa
recovery tree `301c968`, written against `82632e0` (gate `e0a292f` + #137 `5c9d87a`). It is data only: nothing here is
applied, merged or run by CI.

What it holds: save-import hardening (`saveShape`, `parseSave`), `esc()` at 15 sinks, a skip link, an accessible name for
the relationship bar, the election-night dialog as a modal layer, scroll padding that follows the sticky top bar, and a
History filter that wraps at large text; with `tests/qa-save-import-security`, `qa-save-xss`, `qa-save-taint`,
`qa-keyboard`, `qa-damaged-slot`, and `tools/qa/security/taint-save.js` and `tools/qa/keyboard-audit.js`.

Apply check on exact heads (`git apply --3way`):

| Head | Result |
|---|---|
| #113 `235ed5f` | applies cleanly; the six test files and `a11y.test.js` pass (31 tests); keyboard audit at 1440x900: 0 covered, 0 unnamed, 833 stops; rest of the regression passed (1092 of 1093; the one failure was this patch applied without `taint-save.js`, since added) |
| #141 `a76d085` | conflicts in `src/almanac.js` and `src/ui3.css`; needs a hand merge by whoever owns those files |

Apply with: `git apply --3way qa-review/patches/src-hardening-and-keyboard.diff`

## `codeql-55-on-89c3ee7.patch` (Dec 7)

Corrections for the 55 CodeQL results on the staged candidate #141 `89c3ee7` (all in `tests/` and `tools/`; see `qa-review/security-inventory.md`).
Built with `git format-patch` on a detached review worktree of `89c3ee7`; applies on that commit. Full regression on the patched tree:
1127/1127; `node tools/qa/secret-scan.js --history`: 0 findings, 2 excused. The same corrections are already on this branch (`cc709e7`, `83179df`).
Apply with: `git am qa-review/patches/codeql-55-on-89c3ee7.patch`

## `codeql-4-on-ff5dc4f.patch` (Dec 7)

ChatGPT integrated my security commits (`15094e9`, `7ce301a`) into #141. On the newest head `ff5dc4f` the `analyze (javascript-typescript)` job reports **4** results (was 55 on `89c3ee7`),
all `js/bad-code-sanitization` in tooling: `tools/qa/lab/planner.js:19`, `tools/sim-achievable.js:20`, `tools/sim-profile.js:14`, `tools/sim-verify.js:78`.
The patch binds their data through `__qaData` (same mechanism as the other 51) and applies with `git apply` on `ff5dc4f`. Checks: `qa-lab`, `qa-advisor`, `office-loss-budget` tests 42/42;
`sim-achievable --quick`, `sim-verify --quick --only=filing` and `sim-profile` produce the same results as the unpatched tree (only the timings differ).

## `test-times-for-ff5dc4f.json` (Dec 7): shard rebalancing for #141

Hosted shard times on #141 `ff5dc4f` were 109, 150, 166 and **337 s** (shards 1, 2, 4, 3). The recorded durations in `tools/ci/test-times.json` were stale: replaying the current assignment against the durations ingested from those four hosted logs
(`node tools/ci/shard.js ingest <logs>`) puts **814 s of work** in shard 3 (govterms 159, mind 129, qa-diag 119, m14b 67, npc-governor-calendar 66, m14b-plants-nuclear 56) against 240, 380 and 423 s in the others, which accounts for the 337 s.
Refitted file (copy it over `tools/ci/test-times.json` on #141): predicted critical path **159 s against about 271 s** (814 s / 3 parallel files), with the ideal also 159 s because `govterms.test.js` alone takes that long. `node tools/ci/shard.js verify --of=4` and `tests/ci-shard.test.js` pass with it.
Not applied to #110: that branch's shards are already balanced (135-176 s at `83179df`) with its own file set. Splitting `govterms.test.js` (one test loops three seeds for 100 quarters) would lower the floor further but the test aggregates a maximum across the seeds, so I did not split it.
