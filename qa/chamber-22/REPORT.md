# CH22: national intelligence visual refinement (successor to #306)

Branch `claude/chamber-national-refine-1217`, from the head of #306 (`b0e8203`). Isolated: the FB1 integration branch is not touched. Files: `src/natview.js`, `src/natview.css`, `tests/natview-hardening.test.js`, `tools/qa/chamber-19/interact.cjs`, `tools/qa/chamber-16/a11y.cjs`, `qa/chamber-22/`.

## Changes
- **Economy.** The wide layout (1500 px and up) puts the chart beside the briefing instead of a 960 px chart floating in empty space. End labels were clipped at the right edge at 1920 ("Mortgage 7.8"), so the gutter is wider. Bars print their values and leave headroom under the panel title, so a value never touches it.
- **Justice.** New "Of every 100 offenses" table: arrested, convicted and sent to prison per kind and overall, from the same yearly counts as the flow (per-kind prison split is estimated, as the caption says).
- **History.** The timeline is one tab stop with arrow-key, Home, End and Enter navigation, and the focus follows the selection. The event card has Earlier/Later buttons and "Event n of N shown". Dots no longer run over the lane label, quarter labels carry the year, and the year gridline stops above the labels.
- **Nation.** The tile map is capped at 860 px and centered, the ranked strip is shorter (no 250 px bars at 1920), and the highest/lowest lists are narrower.

## Evidence
- Before/after screenshots: `qa/chamber-22/before/` (1440, 1920) and `after/` (1280, 1440, 1920, 2560) for Economy, Justice, Nation (tile variant) and History.
- Pixel contrast (`tools/qa/chamber-19/audit.cjs`): 120 frames, about 13,000 text boxes, 0 findings (worst 3.3:1, a 3:1 swatch); 0 SVG text overlaps; render at most 17.5 ms.
- Interactions (`interact.cjs`): 13/13, including arrow keys, End, the Earlier button, roving tab stop and a before/after comparison of the game state while navigating History.
- Keyboard and 200% zoom (`a11y.cjs`): 17/17. The check now accepts a roving tabindex (one stop per group) as keyboard-reachable.
- Tests: `tests/natview.test.js` and `tests/natview-hardening.test.js`, 22/22 (3 new). The full suite was not rerun locally; hosted CI is reported on the PR. The 6 base failures listed in the #306 report are unrelated.
