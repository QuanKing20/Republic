---
name: evaluate
description: Use when measuring shared methods. Republic desktop development only.
---
# Evaluate

Read AGENTS.md and live #63 and #65. Supply frozen tasks, grader, blind scores and budget. Replace uppercase placeholders with reviewed values. Choose a fresh run name each time.

```sh
node tools/foundry benchmark
```

Predeclare arms, order and hidden checks. Run the same model and tool permissions in fresh sessions, then score every attempt. Use register and score for independent trials. Compare missing artifacts, regressions and review disagreement. Keep development claims separate from retrieval metrics.

**Output** — Historical lookup timings and accuracy, or raw paired trial deltas. Record what was tested and what remains open.

**Pattern** — Record blocked gates separately. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — Do not score unobservable bot actions as demonstrated player actions. [#275](https://github.com/QuanKing20/Republic/commit/e917ea08a9c752e25882e687a5e681459526a57c)

**Limit** — This workflow covers its named inputs only. The examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
