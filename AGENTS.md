# Republic — shared agent operating instructions

Read before modifying this repository. All agents, including agents that do not auto-load AGENTS.md, must explicitly read this file and the current engineering (#63) and coordination (#65) ledgers. Verify exact task base and ownership. These are project instructions, not authority to override owner decisions or tool/security boundaries.

## Non-negotiable rules
- Desktop first; no additional spending, mobile work, engine migration, new runtime dependency, PCX activation, destructive asset/save change, public release or unauthorized merge.
- Owner visual acceptance failed on #264. Prioritize graphics, UI, immersion and gameplay/stability. Passing tests are not artistic approval. Preserve approved L references, original assets/portraits, real controls and SAVE_VER 11; no generic mismatched backgrounds or bright default surfaces.
- Claim a scoped branch, verify exact SHA and source paths, avoid competing edits, publish evidence and release ownership. Keep frozen builds unchanged. Integration is serialized and reviewable.
- Never fabricate game data, test results, screenshots, tool capabilities or completion. Do not weaken gates, tune seeds/weights or pad RNG to pass a test. Mark unrun/blocked checks explicitly.
- Keep previews opt-in, reversible, offline and save-isolated. Deliver direct single-extraction ZIPs with exact commit, hashes and launch instructions; no nested ZIPs.

## Execution loop
1. Read current ledgers and assigned task. Use docs/dev-toolkit/README.md and existing dependency/brief/replay tools before inventing new tooling.
2. Pin baseline and scope. Capture real browser baseline and define success, failure and performance measurements before editing.
3. Research relevant game design or engineering sources; implement the smallest coherent functional change. For graphics compare genuinely distinct alternatives, not palette swaps. Prioritize important decisions, meaningful context and coherent design.
4. Verify actual game interaction and state, original saves, keyboard/focus/contrast, 1280x720, 1440x900, 1920x1080, 2560x1600 (record DPR/effective viewport), no new page errors, offline operation and median/p95 render + heap. Investigate >10% regressions; report physical-hardware limits. Reuse scheduler and targeted tests; full gates at integration. Screenshot differences do not establish aesthetic quality.
5. Review evidence independently. For bugs reproduce on base, prove correction on candidate, test adjacent cases, preserve all other behavior. Never overfit a holdout.
6. Handoff: exact base/head, changed files, commands, environment, before/after evidence, test counts including skips, measurable outcomes, tradeoffs, remaining limitations, reproduction and transfer instructions. Update both ledgers and release claim.

## Shared skill system (starter)
Work is assigned to develop reusable on-demand skills and executable tooling on this isolated branch, not to rewrite production game code. Use existing repository tools and pinned successful examples from PRs #266–#273. Treat every example as provisional unless owner approved; include failed examples and causal lessons. Agent-readable plain Markdown and offline Node/Python commands must work regardless of model vendor. No external paid service or secrets in skills. Evaluate on unseen tasks, with and without shared skills; never claim equal model capability without evidence. Current mission and holdout status come from ledgers, not this static file.
