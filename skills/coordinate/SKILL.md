---
name: coordinate
description: Use when starting, resuming or handing off a lane: claim a branch, check ownership, compare two branches for overlap, release. Keywords: claim, owner, checkpoint, branch, base, release, overlap.
---
# Coordinate

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — Base SHA, new branch name and owner label from #65.

**Steps**
1. Confirm the assigned branch, base and owner on #65. Check git status and origin. Stop for a competing claim, unexpected tip or unrelated edits.
2. New writer on an existing unclaimed lane runs `node tools/checkpoint.js --claim=OWNER` (append `--new` only for an unpublished branch). Returning owners skip claiming and first run `node tools/checkpoint.js --verify --owner=OWNER` in the same worktree. Stop if verification fails. Preserve any pending edits for recovery.
3. On a clean claimed lane run `node tools/foundry preflight BASE BRANCH OWNER`. Inspect overlap with `node tools/foundry scope BASE HEAD OTHER` using full SHAs. Review semantic conflicts separately.
4. After reviewing paths, run `node tools/checkpoint.js --owner=OWNER --note="Describe verified progress" --files=a,b --push` with actual paths. Confirm with `node tools/checkpoint.js --verify --owner=OWNER`.
5. On a clean fully published branch run `node tools/checkpoint.js --owner=OWNER --release`. Verify the new remote SHA and report it on #63 and #65.

**Output** — Local revision, scoped changes and verified remote ownership. Record what was tested and what remains open.

**Pattern** — Marker-only commits can legitimately share a source tree. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — A stacked PR diff can include unrelated branches. Check exact base. [#270](https://github.com/QuanKing20/Republic/commit/b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
