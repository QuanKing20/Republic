---
name: play
description: Use when asserting player-visible capability. Republic desktop development only.
---
# Play

Read AGENTS.md and live #63 and #65. Supply reproducible character, phase, screen, action and expected state delta. Replace uppercase placeholders with reviewed values. Choose a fresh run name each time.

```sh
node tools/foundry demo visual live-action
```

Use an isolated offline profile. Reach the intended phase through the game. Read eligibility, verify the visible named control, focus it, activate by keyboard and measure state. A simulator command is a separate evidence class. Repeat after new career, advance and reload when testing release readiness.

**Output** — Before and after state hashes plus action and accessibility observations. Record what was tested and what remains open.

**Pattern** — A reload comparison can expose save drift. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — Programmatic funding continued after the real UI closed. [#275](https://github.com/QuanKing20/Republic/commit/e917ea08a9c752e25882e687a5e681459526a57c)

**Limit** — This workflow covers its named inputs only. The examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
