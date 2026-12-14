# Development toolkit expansion — owner authorization 2026-12-14

Scope: developer-only, zero new spending, desktop first, no engine migration, no packaged player dependencies or telemetry, no changes to saves or approved assets. Existing release gates remain mandatory. Use single-writer lanes and immutable input SHAs; do not duplicate active assignments.

## First tranche (experimental)
- `node tools/dev/intel.js election`: ranks lexical symbol locations and possible test files in the tracked working tree, reports revision, dirty state and omitted files. This is not AST parsing, a dependency graph, or proof of coverage. It excludes untracked files, assets and nested source/test paths; do not use it to skip required tests. Run from an actual clone with Git installed. Next: evaluate on identical task briefs versus current practice; consider Tree-sitter only if a measured benefit justifies it.
- `require("./tools/dev/replay-minimize").minimize(actions, run, {maxRuns:100})`: caller must restore the identical seed/state before each run and return the exact failure signature (or null). The helper rejects unstable baseline/final failures, preserves the original inputs, bounds attempts, and attempts single-deletion minimization, not globally minimal traces. No raw save collection, no arbitrary action execution from JSON, no automatic uploads. Next: connect to an existing deterministic simulation adapter and compare against previously reproduced defects before any integration.
- `node --test tests/toolkit-foundation.test.js`: focused synthetic tests. Full and hosted checks remain required.

## Workstream registry and measurable exit criteria
Targets are proposed pilot criteria; no achieved improvement is implied. Record baseline, environment, paired comparison, regressions, revision and independent review in #63 and #65.
| ID | Workstream | Implementation and evaluation |
|---|---|---|
| T1 P0 | Repository intelligence | Build on advisory locator; AST/dependency and dynamic test mapping, scoped task briefs, ownership and rejected experiment links. Compare paired tasks; target 30% less discovery/setup time. Never replace complete acceptance. |
| T2 P0 | Failure reproduction | Capture development-only seed, revision, action IDs and stable error signatures using existing harness; replay from clean state; minimize with budget and duplicate confirmation. Target 90% replay success on eligible captured deterministic failures. Keep private saves local. |
| T3 P0 | CI critical path | Read existing job timings and evidence manifests; identify queue versus execution time and redundant exact inputs; benchmark duration-weighted sharding and partial clones in isolated lanes. Aim toward 25-minute acceptance without weakening gates or cancelling frozen acceptance jobs. |
| T4 P1 | Rare-state exploration | Extend existing strategy bots; retain compact reproducible seed/action paths for novel reachable state signatures; compare unique rare-state coverage against equal CPU/time baseline. Target 2x coverage; reject unreachable fixtures or false novelty. |
| T5 P1 | Resource coordination | Extend existing resource planner/guard instead of replacing it; queue browser tests, simulations and GPU work with bounded retries, measured memory reserve, checkpoints and fair priorities. No new resident service by default; demonstrate less contention/paging. |
| T6 P1 | Visual studio | Extend existing gallery and scenario launcher; reuse production components and approved art; add repeatable seed fixtures, before/after views, contrast and performance metrics. Development-only packaging exclusion required. |
| T7 P1 | Artwork evaluation | Existing #241 lane owns this work; category-specific clean/defective holdouts, calibration separation, meaningful composition diversity, in-game evaluation, preference/defect separation. Preserve L-style and owner approval; improve both false approvals and false rejections. |
| T8 P2 | Mutation testing | On disposable clones introduce targeted changes to election, legislature, finances, saves and promises; prove tests catch them; report surviving non-equivalent mutations. Bounded run budget and no mutated production commits. |
| T9 P2 | Performance qualification | Existing recovery/performance work first; record baseline per-screen and long-career p50/p95 interaction/save latency, peak/retained memory, asset decode and package size; test offline and keyboard access. No hardware purchase or unmeasured runtime migration. |
| T10 P2 | Human playtest | Build a consent-first local feedback template and exact-revision packaged build after release/security gates; no recruitment or publication without a separate distribution decision. No mandatory telemetry; collect optional redacted diagnostics only. |

## Coordination
Existing assignments stay in force until verified handoff. Work handles #242 security correction; #237 gameplay and #241 artwork remain with their respective writers; Claude owns political experiment disposition. ChatGPT owns this isolated foundation branch only. After those checkpoints, coordinator may assign disjoint workstreams and integrate only after exact-head checks and independent technical review. Do not launch heavy simultaneous local workloads or repeat GPU qualification. Keep scope, evidence and accepted/rejected results in the existing ledgers.

## Second tranche (measured, 2026-12-14)

Freebuff lane `freebuff/toolkit-intelligence-replay-1214` from the frozen #243 head `8172feb76`. T1 and T2 only, as
assigned. Results, exact numbers and limits: `docs/dev-toolkit/second-tranche.md`; research and the Tree-sitter decision:
`docs/research/dev-toolkit.md`; raw evidence: `docs/dev-toolkit/`. The registry exit criteria above are **not** claimed
as met: there is no corpus of captured failures and no human timing study, so "90% replay success" and "30% less
discovery time" remain open.

## Third tranche (measured, 2026-12-14)

Freebuff lane `freebuff/toolkit-resource-replay-1214` from the frozen `f26cc9467`. T1, T2 and T5, as assigned.
- T1: briefing accuracy is now measured on 24 tasks taken from other authors' commits (task text = subject, expected files
  = the files that commit changed): depmap recall@4 37.5% vs 32.6% before this phase; scope-aware callers remove 159 of
  1,223 sampled call sites that were calls to a local binding (cross-file references −20.6%).
- T2: the corpus holds five real defects, each reproduced with a stable signature on the revision that had it, minimised
  and clean on the control (5 of 5; the synthetic injection is excluded). Five cases are a corpus, not a rate, so the 90%
  criterion stays open.
- T5: `tools/qa/lab/scheduler.js` extends the resource governor into one queue for tests, browser, Ollama and ComfyUI
  with a journal, duplicate suppression, one recovery after an interruption, priority and an adaptive cap. No resident
  service, no dependency; measured concurrency is bounded and duplicates are not executed twice.

Details and limits: `docs/dev-toolkit/phase2.md`; research: `docs/research/dev-toolkit-phase2.md`; raw evidence:
`docs/dev-toolkit/bench-*` and `corpus.*`. "30% less discovery time" and "90% replay success" remain unclaimed.
