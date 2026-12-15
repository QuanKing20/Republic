---
name: measure
description: Use when measuring performance, layout position, accessibility or memory of a screen. Keywords: latency, heap, render time, fold, contrast, overflow, 1280, 1440.
---
# Measure

Read AGENTS.md and live #63 and #65 first. Run commands from the repository root; replace NEWID with a fresh lowercase run name (2–49 letters, digits, hyphens) and BASE/HEAD with full 40-character SHAs.

**Inputs** — Screen, career setup, viewports and the numbers that decide success.

**Steps**
1. Fixed fixture: `node tools/foundry demo visual NEWID` captures four viewports with warm render median and p95, post-GC heap, pixel change, axe, keyboard action.
2. Other screens: copy the pattern in `tools/foundry/browser.js` or use `node tools/qa/visual-audit.js --game`.
3. Investigate any increase over 10 %; one headless machine is not hardware evidence.
4. Check contrast by hand where axe reports it incomplete.

**Output** — Numbers per viewport, the environment, and what the capture does not cover. Record what was tested and what remains open.

**Pattern** — Track actual poll coordinates. [#273](https://github.com/QuanKing20/Republic/commit/f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f)

**Pitfall** — A wide screenshot can conceal horizontal navigation clipping. [#268](https://github.com/QuanKing20/Republic/commit/fb858015070153dd48ec737e30707c445f654cdf)

**Limit** — Advisory. Examples confer no release or design approval. See docs/foundry/README.md for schemas, prerequisites and failure handling.
