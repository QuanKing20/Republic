# CH58 — cross-screen graphical finish (V8.4.2 comparison overlay)

Internal review package. **No production merge, owner acceptance or spending.** Branch `claude/chamber-cross-screen-finish-1217`, base `4be6ae7b6ee295b6a850dc3d3d3dc9652393edfa` (CH51 V8.4.1). Production `src/`, `index.html` and every V8.4.1 file are untouched. Fixes defects D4, D5, D9 and D10 from the independent audit (#341, `docs/ch55/defects.json`).

## What it adds

`tools/qa/comparison-v8_4_2/` holds one stylesheet and one script, layered over the verified V8.4.1 build by `build.py` (run `python3 tools/qa/comparison-v8_4_1/build.py` first, then `python3 tools/qa/comparison-v8_4_2/build.py`; output `dist/ChamberV842/Game`).

**Default off.** Nothing changes unless you open the game with `?ch58=on` (for example `Game/index.html?look=dusk&ch58=on`) or press Alt+Shift+F in the game. Every CSS rule is scoped to `html[data-ch58="on"]`. The script reads game state only: no `G`/`NG` writes, no `rnd()`, no `Math.random`, no people created, saves and storage untouched.

| Defect | Before (measured) | After (`?ch58=on`) |
| --- | --- | --- |
| D4 Creator 200%: "Profession" breaks to "Professi/on"; Background / Home state / Review touch (0 px gap) | `dt` wrapped at 1440×900@200% and 1280×720@200%; 5 touching step buttons at every size | label never wraps (value wraps under it if needed); step bar is a grid with a 10 px gap that goes to two rows only when too narrow; 0 touching, 0 wrapped labels |
| D5 Press "In this edition": ordinals `01 03 04…` wrap to two lines | 6–7 of 10 ordinals two lines at all four sizes; widths 8–21 px | 0 wrapped; one fixed width per size (14.5 px, 19.3 px at 2560), tabular figures, smaller muted ordinal so the headline leads |
| D9 Executive "Before the court": `…State of OHTaxpayers…` | one `<p>`, names concatenated | one list item per case; count unchanged; "+N more" when the count exceeds the two shown; 0/1/2/3-case tests |
| D10 Drafting: Analyze bill row under the footer | bottom 872 vs footer top 851 at 1440×900 (894 vs 671 at 1280×720) | action row sticks above the footer at first paint (bottom 822 vs 851; 642 vs 671); editor height follows the viewport |

## Evidence

- `docs/ch58/screens/` — before/after screenshots at 1280×720, 1440×900, 1920×1080 and 2560×1600 for Press, Executive, Drafting and the creator Review step, plus creator `-bottom` captures and 200% captures. `before-*` is the same build with `?ch58=off`.
- `before-measurements.json`, `after-measurements.json` — geometry per screenshot.
- `verify.json` — axe (all severities, scoped to the screen's main region) on creator, Press, Executive and Drafting at the four sizes plus 200%@1440 and 200%@1280 (creator): **0 violations with the overlay on**. Keyboard focus rings: 0 missing on creator and Drafting. Real mouse clicks at pixel coordinates (with the footer fixed): creator step button hit-tested and navigates, Press story selects, Drafting Analyze is the topmost element at first paint and produces an analysis. Executive 0/1/2/3 case fixtures.
- `tests/chamber-ch58-cross-screen.test.js` — 5 contract tests (scoping, purity, default-off, split logic for one/empty/unknown/many, package separation).
- Harness: `tools/qa/ch58/` (`shots.cjs`, `verify.cjs`; axe-core needs `npm i axe-core` in a scratch folder and `NODE_PATH`).

## Limitations (stated plainly)

- 200% is **device-scale-factor emulation** (720×450 and 640×360 CSS px at 2×) in headless Chromium on Linux, not real browser zoom; 125% and 150% were not run. Fixture states, one seed (OH, seed 5), one machine; no human assistive-technology session; Firefox/Safari not tested.
- axe was scoped to each screen's region; the inherited shell `button.dec` label-content-name-mismatch and the Designs preset contrast (1.37:1) from #337 are **not** touched here and remain open.
- In the creator the step bar still comes after Back / Begin in DOM order, so keyboard Tab reaches it last (pre-existing; verified reachable, not reordered).
- The creator's two-row step bar at very high zoom uses more height, so the middle column scrolls a little earlier.
- Only the default creator "C Chamber" was tuned; `?ch42=A|B` get the generic preview-fact fix only.
