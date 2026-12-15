---
name: package
description: Use when preparing an internal package. Republic desktop development only.
---
# Package

Read AGENTS.md and live #63 and #65. Supply clean independently selected SHA, separate browser profile. Replace uppercase placeholders with reviewed values. Choose a fresh run name each time.

```sh
node tools/foundry pack distribution-check HEAD_SHA
```

Run in a disposable clean checkout. Check the generated manifest and independent ZIP hash. Extract once into a fresh path containing spaces. Try START HERE.html offline in a new profile and test save, restart, reload and original assets. Reject hidden tools or nested archives.

**Output** — Portable internal archive, manifest and ZIP digest, structure only. Record what was tested and what remains open.

**Pattern** — Verify extracted bytes and every launch path. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — Original presentation still uses campaign fixes. Do not confuse graphics with game revision. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Limit** — This workflow covers its named inputs only. The examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
