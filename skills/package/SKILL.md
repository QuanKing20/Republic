---
name: package
description: Use when building or checking a distributable ZIP: contents, hashes, launch, no nested archives. Keywords: zip, package, release, distribution, hash, offline.
---
# Package

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — The exact full commit SHA, checked out clean.

**Steps**
1. `node tools/foundry pack NEWID FULLSHA` builds in a temporary runtime-only tree and writes Republic.zip and manifest.json.
2. Set `PYTHON` if the interpreter is not `python` (the tool tries python, python3, py).
3. Open the ZIP in a fresh browser profile; run the standard browser, restore and offline gates separately.

**Output** — ZIP SHA-256, entry count, manifest, and the gates still to run. Record what was tested and what remains open.

**Pattern** — Verify extracted bytes and every launch path. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — Original presentation still uses campaign fixes. Do not confuse graphics with game revision. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
