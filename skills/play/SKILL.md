---
name: play
description: Use when asserting that a player can actually do something: real UI path, state change, save intact. Keywords: playtest, click, keyboard, campaign, funding, new career.
---
# Play

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — Character, phase, screen, the real control and the expected state change.

**Steps**
1. Reach the state by the interface, not by calling functions, and write down the save hash before and after.
2. `node tools/foundry demo visual NEWID` shows the pattern: real Elections button, focus, Enter, save unchanged by inspection.
3. Reload and compare saves to expose drift; use `node tools/playtest.js` for broader flows.

**Output** — Action trace, state delta, save comparison. Record what was tested and what remains open.

**Pattern** — A reload comparison can expose save drift. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — Programmatic funding continued after the real UI closed. [#275](https://github.com/QuanKing20/Republic/commit/e917ea08a9c752e25882e687a5e681459526a57c)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
