# CH59: differentiated analytic layouts and truthful sparse states (V8.4.3 comparison overlay)

Internal review package. **No production merge, owner acceptance or spending.** Branch `claude/chamber-analytic-layouts-1218`, base #345 `a78f29c4c2ed89e3c5971a58f9f09607d7660eee`. Production `src/`, `index.html`, saves and every V8.4.2 file are untouched. Addresses D6 and D7 of #341.

## What it adds
`tools/qa/comparison-v8_4_3/` (css, js, `build.py`). Build order: `comparison-v8_4_1/build.py`, `comparison-v8_4_2/build.py`, then `comparison-v8_4_3/build.py` (output `dist/ChamberV843/Game`). **Default off:** `?ch59=on` or Alt+Shift+G. All CSS is scoped to `html[data-ch59="on"]`. The script reads `G` and the page, writes no state, no `rnd()`, text via `textContent` only. All existing controls stay in the DOM in source order.

| Screen | Lead composition (was: banner + six-cell strip + cards) | Primary action / data kept |
|---|---|---|
| Justice | **Docket board**: a ledger rail of the six measures (value, basis, trend) beside the quarter brief; the nine "Draft a justice bill" actions move up as a two-column action list; crime charts follow | Draft buttons, Compare states, all charts |
| Economy | **Market tape**: one thin indicator tape, the growth/prices/jobs chart as the lead, one-year change as a side table | The nation / Your state / Federal budget, all charts |
| Energy | **Control room**: generation chart leads; the six measures become status lamps (red edge when flagged) beside it; the five plants' identical capacity warning is printed once ("5 projects share one constraint") instead of five times | Your grid / Nation / Policy, plant list |
| History | **Chronicle**: career timeline leads on the left, service record is a side sheet, then votes, sponsored laws, allies | Vote search and filter, tabs |
| Stories (sparse) | The empty message is followed by facts read from the game (bills before the legislature, actions available, next election) and three real routes: Chamber, Drafting, People. The three "Nothing in this paper yet." blocks become one sentence naming the three papers. | Nothing invented |
| Laws (sparse) | "The lawbook is empty", what appears here once a law is enacted, current bill count, Drafting and Chamber buttons; the legend (and its broken half-circle glyph) is hidden until there is a law to explain | Nothing invented |

The header band and its repeated reporting-period badge are replaced on the four analytic screens by a one-line dateline (the `h2` stays for screen readers). Below 1100 px of content width every screen falls back to one column.

## Evidence (all headless Chromium on Linux, one seed OH/5)
- `screens/`: before (`?ch59=off`) and after (`?ch59=on`) at **1280×720, 1440×900, 1920×1080, 2560×1600**, dense (governor, 13 quarters) and sparse (fresh state representative), six tabs: 96 captures. Measurements in `*-measurements.json`.
- `verify.json` (`tools/qa/ch59/verify.cjs`): **axe 0 violations** on all 12 tab/state pages with the overlay on; **state parity** (serialized `G` and next `rnd()` identical on and off) on all 12; **controls parity** (every control present with the overlay off is present with it on) 0 missing; **keyboard**: the new "Draft a bill" buttons are reachable by Tab, show a focus ring, Enter opens Drafting (Stories and Laws); zoom: horizontal overflow of the main column ≤ 2 px for all six tabs at 125%, 150%, 200%@1440 and 200%@1920 (**emulated** with device scale factor, not real browser zoom).
- `tests/chamber-ch59-analytic-layouts.test.js` (6 tests: scoping, distinct compositions, purity, sparse facts, build separation).
- `ch57-age-review.md`: independent review of the CH57 age stages (54 accept, 5 uncertain, 1 reject), labeled as reviewer not author.

## Limits (stated plainly)
- Real 125/150/200% browser zoom was not available; emulated only. One seed, one machine, no human assistive-technology or visual approval. Nothing here is certified by the author.
- **Not done:** the shell `button.dec` accessible-name mismatch and the Designs preset contrast were not touched (not reproduced inside this overlay's scope), they remain open.
- Courts, State, Executive and People keep their current composition. Energy's "The nation" and "Policy" sub-tabs and Economy's "Your state" and "Federal budget" sub-tabs inherit the same overlay rules but were not individually reviewed.
- CH52 docket-first (Courts) is not duplicated here.
