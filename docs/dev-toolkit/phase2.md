# Third tranche: independent accuracy, scope-aware callers, a real corpus and a work scheduler

Lane `freebuff/toolkit-resource-replay-1214`, branched from the frozen phase-2 head
`f26cc94675864a94b85f7cdcb094dc1c8be4aa82`. Development tools only: no `src/` change, no save shape, no package, no new
dependency, no spending, no merge. Every number below was produced on this revision; the commands are listed in
`docs/dev-toolkit/README.md` and the raw output is committed next to this note.

## 1. Briefing accuracy measured on other authors' tasks

Phase 1 reported 37.5% top-1 on 8 task briefs written by the author of the tool. That set could not show a gain, so this
phase uses 24 tasks taken from the repository's history: the task text is the commit subject written by that change's
author, and the expected files are the `src/` files that commit changed. The evaluator re-verifies every SHA with
`git show --name-only`.

| System | Top-1 file | Recall@4 | All expected files in top 4 |
|---|---|---|---|
| text search | 8.3% | 29.9% | 29.9% |
| `intel.js` (#243) | 12.5% | 26.4% | 26.4% |
| depmap before this phase (raw terms, no expansion) | 16.7% | 32.6% | 32.6% |
| depmap now (process words removed, caller expansion) | 12.5% | **37.5%** | 37.5% |
| depmap now, scope-aware callers | 12.5% | 37.5% | 37.5% |

Recall of the changed files rises 4.9 points in the paired comparison. Top-1 falls from 16.7% to 12.5%, which is one
case: `h19` ("Apply career progression patch 1/7…"), a bookkeeping commit whose subject names no module. On the 20
content tasks the top-1 count is unchanged. The cause of the change is the query clean-up (English process words dropped,
simple plural/past-tense stems so `saved` meets `saveText`, `letters` meets `letter`); a symbol query still passes every
term unchanged, and `record` was kept because it is a code concept, not a process word.

Caller expansion is now part of a briefing: after the best match, the files that call it fill the remaining slots and are
marked `— calls <file>` instead of listing invented definitions. Widening expansion to the top two matches was measured
and made recall worse, so only the first is used. The bound (default 2,400 characters, 4 files) is unchanged.

Files: `tools/dev/bench-brief.js`, `tools/dev/eval/harvest-tasks.js`, `tools/dev/eval/tasks.json`,
`qa-report/toolkit/bench-brief.{json,md}` (copied to this folder).

## 2. Scope-aware reading of call sites

`tools/dev/scope.js` adds block/function scopes, parameter and declaration bindings and a resolver to the existing
scanner, and `build(root, {scoped: true})` uses it to drop a call site when an enclosing scope binds the same name.
`depmap` without the option is unchanged, so existing tools and numbers stay comparable.

| Measure | Lexical map | Scope-aware map |
|---|---|---|
| call sites on 12 sampled symbols | 1,223 | 1,064 |
| call sites that are local | — | 159 (13.0%) |
| `add`: call sites | 178 | 25 |
| cross-file references | 49,023 | 38,936 |
| index time | 597 ms | 889 ms (+48.8%) |
| retained heap | — | +41.3 MB |
| symbol ranking | identical on the same queries | |

The `add` case is a real error, not a technicality: `src/beliefs.js` declares `add` as a local arrow inside `pvOf` and
calls it 153 times; the lexical map reported `beliefs.js` as a caller of the global `add` 153 times over. Hand-written
fixture expectations (destructuring parameters, arrows, catch bindings, block scoping) are in
`tests/dev-toolkit-scope.test.js`; the counts are published as counts, not as a proof that every removal is right.

Files: `tools/dev/scope.js`, `tools/dev/bench-scope.js`, `qa-report/toolkit/bench-scope.{json,md}`.

## 3. A corpus of real gameplay failures

The replay adapter now carries five defects that really happened in this repository, each with the revision that had it,
the revision that fixed it, a committed action sequence, a stable signature and a negative control on the fixed tree:

| Defect | Revision with the defect | Signature | Steps → minimised | Control |
|---|---|---|---|---|
| Federal statute counted as a competing state law | `e496023aa` | `SIG:lg-context-counts-federal(2 of 2)` | 4 → 2 | clean |
| Evidence weight capped at four competitors | `e496023aa` | `SIG:lg-conf-weight(0.33!=0.25 for 6 competitors)` | 4 → 2 | clean |
| Twelve-quarter check promised, never made | `cf181b79b` | `SIG:twelve-quarter-check-missing(lgTwelve,npcLawTwelve)` | 1 → 0 | clean at `6a1d08801` |
| Governor approval judged against a fixed national anchor | `f96da5f1f^` | `SIG:gov-anchor(mean 46.80 at national u 10)` | 3 → 3 | clean |
| Loading a save re-derived the player's district | `9639505b0^` | `SIG:load-rewrote-district(lv 4)` | 4 → 4 | clean |

5 of 5 reproduce with a stable signature on the sources that had them, 5 of 5 are clean on the control, and 3 reduce
(every step of the two new cases is required, so they stay at their original length). Median case 2.1 s. The synthetic
fault injection still proves the crash path but is excluded from the rate. This is a corpus, not a success rate: five
cases cannot support the registry's "90% of eligible failures" criterion.

Files: `tools/dev/replay/scenarios.js`, `tools/dev/historical-repro.js`, `qa-report/toolkit/corpus.{json,md}`.

## 4. One queue for tests, browser, Ollama and ComfyUI

`tools/qa/lab/scheduler.js` extends the existing resource governor instead of replacing it. It classifies work as
`test`, `browser`, `ollama` or `comfyui`, and enforces: one image job at a time and alone; one browser job at a time;
local model work never beside an image job; a worker budget from `resources.governor` (CPU, free RAM, GPU state, the
owner's portrait job); a journal written atomically after every job; duplicate suppression by key and input hash;
priority with queue-order tie-breaking; one recovery of interrupted work and no automatic retry after a second
interruption; a paused budget defers work instead of dropping it; and a class cap that falls to one on failure and rises
again on quick success. Corrupt journals are set aside, never obeyed.

Measured with 24 spawned 220 ms jobs (`qa-report/toolkit/bench-scheduler.md`):

| Plan | Wall time | Peak concurrent jobs |
|---|---|---|
| Fixed width 8, no scheduler | 1,969 ms | 8 |
| Scheduler, budget 4 | 3,784 ms | ≤ 4 |
| Scheduler, budget 4 → 2 | 3,820 ms | ≤ 2 after the drop |

This is a safety trade, not a speed-up: running eight jobs finishes sooner but uses twice the memory and ignores the
GPU and portrait work. The scheduler itself retained about 1.1 MB of heap; free RAM on this shared machine was 1.1 GB at
the start of the run, which is exactly the condition under which the queue stops starting new work. Duplicates: 24 submissions with 8 keys executed 8 jobs and joined 16; repeating the plan executed
0 and skipped 24 from the journal. Recovery: one interrupted entry re-executed once; a second interruption is marked
failed. Child RSS is not sampled on Windows (no `/proc`), so no peak-RAM claim is made there.

Command line (`tools/qa/lab/queue-cli.js`):

```
node tools/qa/lab/queue-cli.js --test=dev-toolkit-scheduler --browser=tools/qa/qa-ui.js --ollama --comfy
node tools/qa/lab/queue-cli.js --plan=qa-plan.json --workers=3
node tools/qa/lab/queue-cli.js --status
```

A missing Ollama or ComfyUI service is reported as "service is not running", not started and not retried.

## 5. Defects found in the toolkit and corrected while measuring

Each was found by running the new measurement, fixed, and covered by a test:

1. `search(..., {expand:true})` added caller files only when fewer matches than the limit existed, so the expansion did
   nothing in practice. Replaced with an ordered list: best match, then its callers, then the remaining matches.
2. `execRunner` passed arguments through a Windows shell and broke on `C:\Program Files\nodejs\node.exe` with
   `'C:\Program' is not recognized`. A shell is now used only when the caller asks for one.
3. `record` was on the process-word list, so the query "ledger record" covered one term and a phase-1 test failed. The
   word is a code concept and stays; the corpus test now pins both the ranking and the word list.
4. The scheduler returned no result for work left behind by a paused budget, so a paused job was lost instead of
   deferred. It now reports deferred work and keeps the journal entry `pending`.
5. A second interruption was retried again. Work with two interruptions is now reported as failed until an explicit
   `retry`, and the test proves the runner is never called.
6. Priority used the current queue index as a tie-breaker, which let a later job overtake an earlier one at the same
   priority. Queue order is now a stored sequence number.
7. The corpus runner counted a case as passed only when the minimiser shortened it, so two real defects whose every
   step is required were reported as failures although they reproduced, stayed stable and were clean on the control.
   Reduction is now a separate measure; the report shows 5 of 5 passed and 3 of 5 reduced.
8. `queue-cli.js --status` called the machine description without the probe it needs and crashed. It now passes the
   probe through.

## 6. Verification

- New tests: `tests/dev-toolkit-scope.test.js` (5), `tests/dev-toolkit-brief-eval.test.js` (4),
  `tests/dev-toolkit-corpus.test.js` (3), `tests/dev-toolkit-scheduler.test.js` (8); 20 pass.
- Existing toolkit tests still pass: `tests/dev-toolkit-intel.test.js` (7) and `tests/dev-toolkit-replay.test.js` (8).
- Full suite and secret scan at the published head: see the pull request and the ledger comments.
- `audit-m16.js` is not applicable: no `src/` or interface file changed, and this worktree has no Playwright install.

## 7. Not claimed

- No measurement of developer time saved, so "30% less discovery/setup time" stays open.
- No Tree-sitter trial: it is a dependency change. Revisit criteria and the measured cost of this scanner are in
  `docs/research/dev-toolkit-phase2.md`.
- The independent task set is 24 commits, not a random sample of user tasks; process commits are unwinnable for a
  lexical tool and are left in the table.
- Scope analysis does not model `with`, `eval`, shadowed object properties or dynamic calls.
- The corpus has five real defects; a rate over "eligible captured failures" needs many more.
- The scheduler reduces contention by bounding concurrency; it does not make work faster. Wall times include Node
  startup and a shared machine.
