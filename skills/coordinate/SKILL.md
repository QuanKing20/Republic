---
name: coordinate
description: Use when starting, resuming or handing off a lane: claim a branch, check ownership, compare two branches for overlap, release. Keywords: claim, owner, checkpoint, branch, base, release, overlap.
---
# Coordinate

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — Base SHA, new branch name and owner label from #65.

**Steps**
1. Read #63 and #65 for an existing owner. If one exists, stop and coordinate.
2. `node tools/foundry preflight BASE BRANCH OWNER` — clean tree, ancestry and published ownership in one call.
3. `node tools/foundry scope BASE HEAD [OTHER]` — changed paths and overlap with another branch; overlap on disjoint-looking paths still needs a human look.
4. Claim with `node tools/checkpoint.js --claim=OWNER` (add `--new` only for an unpublished branch); checkpoint with `--files=a,b --push`; end with `--release` and post the final SHA on #65.

**Output** — Local revision, scoped changes and verified remote ownership. Record what was tested and what remains open.

**Pattern** — Marker-only commits can legitimately share a source tree. [#271](https://github.com/QuanKing20/Republic/commit/492597cce11ba748ed824009bbaba12601126968)

**Pitfall** — A stacked PR diff can include unrelated branches. Check exact base. [#270](https://github.com/QuanKing20/Republic/commit/b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
