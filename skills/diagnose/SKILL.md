---
name: diagnose
description: Use when investigating a regression. Republic desktop development only.
---
# Diagnose

Read AGENTS.md and live #63 and #65. Supply frozen defect and fixed revision, scenario and intended invariant. Replace uppercase placeholders with reviewed values. Choose a fresh run name each time.

```sh
node tools/foundry demo defect law-audit
```

Declare the expected failure signature. Reproduce twice. Minimize using a fresh game per trial. Run the full and reduced sequences on the control. Inspect the earliest changed action and negative controls. Distinguish crash, inaccessible action, legal defeat and broken mechanic. Never tune seeds.

**Output** — Specific signature, stable full replay, reduced actions and clean controls. Record what was tested and what remains open.

**Pattern** — Compare paired action traces, balances and RNG. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — A final election count alone cannot establish a mechanical defect. [#275](https://github.com/QuanKing20/Republic/commit/e917ea08a9c752e25882e687a5e681459526a57c)

**Limit** — This workflow covers its named inputs only. The examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
