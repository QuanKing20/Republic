---
name: design
description: Use when planning a screen or new alternative. Republic desktop development only.
---
# Design

Read AGENTS.md and live #63 and #65. Supply player role, next decision and existing screen. Replace uppercase placeholders with reviewed values. Choose a fresh run name each time.

```sh
node tools/foundry atlas design-review
```

List the first three decisions. Sketch two different reading orders. Use meaningful portraits, one restrained identity, a readable type hierarchy and the accepted assets. Compare at actual size. Record what moved below the fold. Pair one primary reference with a counterexample.

**Output** — Offline reference index and image provenance. Record what was tested and what remains open.

**Pattern** — Broadcast places a real ballot alongside coverage. [#269](https://github.com/QuanKing20/Republic/commit/fe9540c76d124f816c214890d344476cb5b57707)

**Pitfall** — A prominent masthead can displace the action. [#270](https://github.com/QuanKing20/Republic/commit/b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa)

**Limit** — This workflow covers its named inputs only. The examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
