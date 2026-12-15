---
name: coordinate
description: Use when starting or handing off a lane. Republic desktop development only.
---
# Coordinate

Read AGENTS.md and live #63 and #65. Supply base SHA, new branch and owner from #65. Replace uppercase placeholders with reviewed values. Choose a fresh run name each time.

```sh
node tools/foundry preflight BASE BRANCH OWNER
```

Start from a clean detached base, create the authorized lane and use node tools/checkpoint.js --claim=OWNER with --new only for an unpublished branch. Read #65 before editing. If an owner exists stop and coordinate. Verify again before committing. Never recycle another writer’s receipt.

**Output** — Local revision, scoped changes and verified remote ownership. Record what was tested and what remains open.

**Pattern** — Marker-only commits can legitimately share a source tree. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — A stacked PR diff can include unrelated branches. Check exact base. [#270](https://github.com/QuanKing20/Republic/commit/b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa)

**Limit** — This workflow covers its named inputs only. The examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
