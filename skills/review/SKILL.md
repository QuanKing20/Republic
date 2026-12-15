---
name: review
description: Use when judging screenshots or a gallery for hierarchy, legibility and critical evidence above the fold. Keywords: screenshot, gallery, compare, visual review, diff.
---
# Review

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — Two or more frames of the same state at the same size.

**Steps**
1. Open frames at native size; run `node tools/foundry demo visual NEWID` for the amber diff masks and numbers.
2. Ask whether the critical evidence (poll, action) is visible without scrolling at 1280×720.
3. Judgment stays with the owner; numbers never replace looking.

**Output** — Findings per frame, with measured positions. Record what was tested and what remains open.

**Pattern** — The shorter header moves polling higher. [#273](https://github.com/QuanKing20/Republic/commit/f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f)

**Pitfall** — A headline can be legible but push critical evidence off screen. [#270](https://github.com/QuanKing20/Republic/commit/b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
