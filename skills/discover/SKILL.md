---
name: discover
description: Use when starting a task, locating the source files, callers and tests behind a feature or bug, or scoping a change. Keywords: where, find, which file, impact, callers, scope.
---
# Discover

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — Task words, ideally including identifiers or screen names.

**Steps**
1. `node tools/foundry brief "TASK WORDS"` — ranked files with matched terms, declarations and tests (about 30 ms).
2. If it says NO SOURCE MATCH, retry with a function name, screen name or error text.
3. Confirm every file with `git grep -n -F "symbol(" -- src`; the ranking is lexical, not proof.
4. Need callers or load order? `node tools/dev/brief.js "TASK WORDS"` (slower, 0.2 s) or `node tools/dev/depmap.js "words"`.

**Output** — Ranked candidate files, each confirmed by a grep line, plus the tests that name the symbols. Record what was tested and what remains open.

**Pattern** — Follow the reason returned by setRun through render. [#267](https://github.com/QuanKing20/Republic/commit/bb75ba218fd497dfd9bb4330200fe9c8b09316b9)

**Pitfall** — Bot flags alone miss eliminated contests. [#275](https://github.com/QuanKing20/Republic/commit/e917ea08a9c752e25882e687a5e681459526a57c)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
