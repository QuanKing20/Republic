---
name: evaluate
description: Use when comparing two methods, tools or agents fairly: plan, register, score, report uncertainty. Keywords: benchmark, A/B, trial, compare, score, holdout, evaluation.
---
# Evaluate

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — A frozen plan: model, budget, tasks with prompt and key digests, repeats, reviewer.

**Steps**
1. Use unseen tasks balanced between kinds, at least four, two repeats; keep keys outside participant clones.
2. `node tools/foundry register plan.json` and publish the digest before work.
3. Score with `node tools/foundry score plan.json PLAN_HASH scores.json SCORES_HASH`. Completion requires every check, proof, regression test AND every claim correct.
4. Report the task-clustered interval and the warnings the scorer prints; with fewer than eight tasks a win count is not evidence.
5. `node tools/foundry benchmark` and `node tools/foundry/eval/holdout.js` measure retrieval; keep their corpora out of developer trials.

**Output** — Paired deltas with interval, failures and timeouts kept, warnings reproduced. Record what was tested and what remains open.

**Pattern** — Record blocked gates separately. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — Do not score unobservable bot actions as demonstrated player actions. [#275](https://github.com/QuanKing20/Republic/commit/e917ea08a9c752e25882e687a5e681459526a57c)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
