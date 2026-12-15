---
name: diagnose
description: Use when investigating a regression or defect: reproduce it, reduce it to the fewest actions, prove a fix on a control. Keywords: bug, regression, wrong number, crash, replay, minimize.
---
# Diagnose

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — A frozen defective revision, a fixed revision, a committed replay scenario and the invariant that should hold.

**Steps**
1. Pin the failure first: `node tools/dev/replay-capture.js SCENARIO --rev=DEFECTIVE_SHA --minimize` (scenarios live in `tools/dev/replay/scenarios.js`).
2. Require the same signature twice, then the reduced action list on both revisions; the fixed revision must be clean on full and reduced runs.
3. For a registered scenario `node tools/foundry run defect NEWID BASE HEAD VARIANT` records it, and `node tools/foundry verify defect NEWID BASE HEAD VARIANT RECEIPT` replays it again from the plan (use `--offline` only for a consistency check).
4. Worked example on the fixed historical fixture: `node tools/foundry demo defect NEWID`.
5. Keep bot failures, political losses and mechanics defects separate; never tune seeds.

**Output** — Specific signature, stable replay, reduced actions, clean controls, and what remains untested. Record what was tested and what remains open.

**Pattern** — Compare paired action traces, balances and RNG. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — A final election count alone cannot establish a mechanical defect. [#275](https://github.com/QuanKing20/Republic/commit/e917ea08a9c752e25882e687a5e681459526a57c)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
