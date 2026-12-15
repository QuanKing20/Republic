---
name: integrate
description: Use when combining or reviewing candidates. Republic desktop development only.
---
# Integrate

Read AGENTS.md and live #63 and #65. Supply trusted base and head, allowed paths, receipt from a separate channel. Replace uppercase placeholders with reviewed values. Choose a fresh run name each time.

```sh
node tools/foundry scope BASE HEAD
```

Inspect conflicts and unrelated diffs. Compare actual trees and check controls before enabling an adapter. Run focused tests, scheduler and required integration gates. Check all security findings including SARIF. Record unrun checks. Update both ledgers and release through the ownership protocol. Never merge automatically.

**Output** — Changed paths, overlap and revision metadata. Record what was tested and what remains open.

**Pattern** — A scoped builder avoids replacing shared screens. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — A passing focused campaign test does not clear the holdout. [#275](https://github.com/QuanKing20/Republic/commit/e917ea08a9c752e25882e687a5e681459526a57c)

**Limit** — This workflow covers its named inputs only. The examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
