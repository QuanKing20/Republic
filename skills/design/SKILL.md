---
name: design
description: Use when planning a screen, layout or visual alternative: hierarchy, first decision, competing designs, reference frames. Keywords: layout, hierarchy, banner, masthead, redesign, screen, mockup.
---
# Design

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — The screen, the player's first decision and the reference frames to beat.

**Steps**
1. `node tools/foundry atlas NEWID` writes nine approved-pending reference frames to `qa-report/foundry/NEWID/index.html`; open them at native size.
2. State the first decision the player must make on this screen in one sentence before drawing anything.
3. Make at least two alternatives with different hierarchies, not palette changes; keep the action the player needs above the fold at 1280×720.
4. Measure with the `measure` skill; the owner decides visual approval.

**Output** — Written first decision, two or more alternatives, measured fold position and owner decision pending. Record what was tested and what remains open.

**Pattern** — Broadcast places a real ballot alongside coverage. [#269](https://github.com/QuanKing20/Republic/commit/fe9540c76d124f816c214890d344476cb5b57707)

**Pitfall** — A prominent masthead can displace the action. [#270](https://github.com/QuanKing20/Republic/commit/b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
