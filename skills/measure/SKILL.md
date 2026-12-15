---
name: measure
description: Use when evaluating a layout or runtime change. Republic desktop development only.
---
# Measure

Read AGENTS.md and live #63 and #65. Supply browser version, viewport, DPR, scale, save and baseline. Replace uppercase placeholders with reviewed values. Choose a fresh run name each time.

```sh
node tools/foundry demo visual desktop-profile
```

Use one browser at a time. Test offline and inspect real keyboard actions. Compare warm median and p95 with heap after GC. Investigate increases above 10% by repeating under equivalent load, checking state and isolating changed subtrees. Review all incomplete contrast results manually.

**Output** — Measurements and open review items for each viewport. Record what was tested and what remains open.

**Pattern** — Track actual poll coordinates. [#273](https://github.com/QuanKing20/Republic/commit/f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f)

**Pitfall** — A wide screenshot can conceal horizontal navigation clipping. [#268](https://github.com/QuanKing20/Republic/commit/fb858015070153dd48ec737e30707c445f654cdf)

**Limit** — This workflow covers its named inputs only. The examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
