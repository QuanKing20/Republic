---
name: review
description: Use when judging a graphical change. Republic desktop development only.
---
# Review

Read AGENTS.md and live #63 and #65. Supply reviewed commits with the Elections adapter and the same variant. Replace uppercase placeholders with reviewed values. Choose a fresh run name each time.

```sh
node tools/foundry demo visual election-audit
```

Read the unchanged simulation first. Compare baseline, candidate and mask at native sizes. Tab to actions and compare scroll position. Independently score decision visibility, hierarchy, legibility, identity and coherence. Use the existing visual-audit inspection pack for local models. Send no user data to a service.

**Output** — Paired PNGs, masks, four-size gallery, observations and external receipt. Record what was tested and what remains open.

**Pattern** — The shorter header moves polling higher. [#273](https://github.com/QuanKing20/Republic/commit/f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f)

**Pitfall** — A headline can be legible but push critical evidence off screen. [#270](https://github.com/QuanKing20/Republic/commit/b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa)

**Limit** — This workflow covers its named inputs only. The examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
