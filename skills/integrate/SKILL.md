---
name: integrate
description: Use before merging or handing a candidate to review: exact heads, stale evidence, combined tree, tests that apply. Keywords: merge, integrate, handoff, stale, candidate, conflict.
---
# Integrate

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — The candidate head, its base and the evidence you are relying on.

**Steps**
1. `node tools/foundry scope BASE HEAD` and compare with every other open branch's paths.
2. Re-verify each receipt you rely on: `node tools/foundry verify … RECEIPT` replays it; a receipt from an older tool revision is rejected as stale, which is correct.
3. Run the tests that apply to the combined tree, not only the branch's focused ones.
4. Record head SHA, tree SHA and results on #63 and #65; never merge without an explicit gate.

**Output** — Exact head and tree, applicable tests with counts including skips, open items. Record what was tested and what remains open.

**Pattern** — A scoped builder avoids replacing shared screens. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — A passing focused campaign test does not clear the holdout. [#275](https://github.com/QuanKing20/Republic/commit/e917ea08a9c752e25882e687a5e681459526a57c)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
