# CH87 — Courts and Justice civic workspaces (internal comparison candidate)

Branch `claude/ch87-judicial-workspaces-1219`, exact base #372 CH85 `0ce3a29edbfb34efae2e5b9f92701c0dca24b00f`.
**Internal comparison only. No production merge, default change, spending or release approval.** Default is off.

## Reproduction on CH85 first (before any change)

Real seeded games (seed 5, Ohio, governor start), Q1 and later quarters, 1440×900. All still present on the CH85 base:
- **Courts:** the painted hero banner, the facade strip and the nine justice portraits fill the first screen; the Docket (the meaningful part) starts below the fold at 1440×900 and at 1280×720 (original screens `shots/orig-*-Courts-*`).
- **Justice, Q1:** "Where Ohio stands" says "1st lowest of 1" and "The ticks are the other forty-nine", although only Ohio has justice data in the first quarter (the other 49 systems are created when the first quarter is advanced; after 13 quarters 50 of 50 exist). The history charts say only "The chart fills in as quarters pass", even though the current values exist.
- Empty history in a fresh career is real (0 recorded quarters at Q1), not a rendering fault. Nothing in the simulation was changed or judged wrong.

## What CH87 adds (package-only, opt-in, read-only)

Files: `tools/qa/ch87/judicial-ch87.js` (SHA256 `a29a4f9a06c555c4c3e515497b5175070bda6031c3145f3804031f5282f3e331`), `judicial-ch87.css` (SHA256 `342db2df8ab604a8040f29673af6f562f47cfafb8039b8302396a8e8e863c25f`), `build.js`, `verify.cjs`, `common.cjs`; tests `tests/ch87.test.js`. **No production source, index.html, asset, save code, manifest, historical pin, CH86 People/portrait layer, CH84 packaging or CH81 career tool was edited.**

- Activation: only the page `Game/judicial.html` loads the overlay, and only with `?ch87=1` (both), `?ch87=courts` or `?ch87=justice`. `Game/index.html` is byte-identical to production. `judicial.html` without the query is identical (same rendered HTML on 15 tabs, 2 scenarios).
- The overlay replaces only the two renderers `vCt` and `vJust` (and `nvJust`, so the National-screens preview also shows the Justice workspace). Every other screen keeps its production renderer. Selectors are scoped to `.c87` markup, so a later People/portrait layer (CH86) cannot collide.
- **Courts workspace:** one slim title and the real Federal/state switch; one count strip (seats, docket, decided, precedent, next ruling, decisions awaiting you); a real docket **table** (case, legal question, stage with progress pips, status/next step, filed quarter) with keyboard-operable expand buttons showing provisions and the published votes; decided cases table; compact one-line bench roster with real `openPro` profile links and vacant seats; real nomination cards (`xNom`) placed first when a seat is vacant; precedent by legal question. No hero, facade or painted art.
- **Justice workspace:** the production brief; a measures table (now, unit and denominator, starting level, recorded quarters) with a selectable chart that plots **only recorded quarters**: at Q1 it shows the single current value labelled "current value only … no trend is drawn"; later it draws the real recorded points. Comparison states the real sample ("1 of 50 states have justice data so far: only Ohio. No rank is shown"; later "50 of 50 states report justice data … 22nd lowest of 50"). The Compare-states table, "Who runs it", laws in force and the nine draft buttons (`jDraft`) are the production ones.
- No history, docket, forecast, rank or art is invented. Fixtures: **none**. Every scenario is a real action path (`newGame` + `tick`), so no fixture-only screenshot exists.

## Evidence (author-collected, Chromium, this container)

`node tools/qa/ch87/build.js --out <new dir>` then `NODE_PATH=<playwright> node tools/qa/ch87/verify.cjs <dir>/Game <out>` → `verify.json`, 66 JPEG screenshots in `shots/` (original = `orig-*`, workspace = `ch87-*`), four sizes, scenarios Q1, Q7 (state bench vacancy with 3 real nominees awaiting the governor), Q13 (pending federal and state cases), Q27 (12+ closed cases, precedent, matured histories).

### Courts: blocks completely above the fold (full / present), CH85-era original vs CH87

| Scenario | 1280×720 | 1440×900 | 1920×1080 | 2560×1600 |
|---|---|---|---|---|
| Q1 | 2/5 → **3/5** | 3/5 → **5/5** | 3/5 → **5/5** | 3/5 → **5/5** |
| Q7-vacancy | 2/5 → **3/5** | 3/5 → **5/5** | 3/5 → **5/5** | 3/5 → **5/5** |
| Q13 | 2/5 → **3/5** | 3/5 → **5/5** | 3/5 → **5/5** | 3/5 → **5/5** |
| Q27-matured | 2/6 → **2/5** | 3/6 → **5/5** | 3/6 → **5/5** | 3/6 → **5/5** |

### Justice: blocks completely above the fold (full / present), CH85-era original vs CH87

| Scenario | 1280×720 | 1440×900 | 1920×1080 | 2560×1600 |
|---|---|---|---|---|
| Q1 | 2/7 → **2/7** | 2/7 → **4/7** | 4/7 → **6/7** | 4/7 → **6/7** |
| Q7-vacancy | 1/7 → **2/7** | 2/7 → **4/7** | 3/7 → **5/7** | 4/7 → **6/7** |
| Q13 | 1/7 → **2/7** | 2/7 → **4/7** | 3/7 → **5/7** | 4/7 → **6/7** |
| Q27-matured | 1/7 → **2/7** | 2/7 → **4/7** | 3/7 → **5/7** | 4/7 → **5/7** |

Block = a titled panel (summary strip, docket, bench, nominees, precedent, decided; measures, brief, chart, comparison, who, laws, drafts) completely inside the viewport above the fixed bottom bar. "Present" differs because CH87 omits panels that would only say "nothing here" (e.g. the empty Nominees box when no seat is vacant). At 1280×720 the Courts gain is one panel and Justice at Q1 is unchanged; the improvement is mostly at 1440×900 and larger.

- Horizontal overflow and elements past the right edge: **0** in all 64 measured screens. Page errors/console errors: **0**.
- Keyboard and real clicks (verify.json `keyboard`): docket case opens with Enter, closes with Space, and **focus stays on the same case button after the re-render**; Federal/state switch by click and Enter; justice profile opens by click; a real nomination (`xNom`) by keyboard Enter removes the pending pick (1→0); Justice measure selector by keyboard; Compare states by click; Draft button opens the Drafting tab with the production bill text; 0 unnamed controls on both screens.
- Parity: default and opt-in-off pages equal production for all 15 tabs at Q1 and Q13; with the opt-in, the 13 tabs other than Courts/Justice are identical to production. Rendering all tabs leaves `JSON.stringify(G)` and the RNG state `R` unchanged in all three variants (state hash and `R` identical before/after).
- Saves: the overlay never touches storage (test enforces); verification used throwaway browser contexts with seeded games, never owner data.
- Tests: `node --test tests/ch87.test.js` 9/9 (source purity, off = production, courts/vacancy/nomination controls, escaping, honest sample/rank, one-point/line charts, render purity, builder identity/refusal). Full `npm test` result is recorded in the PR.

## Reproduce

```
node tools/qa/ch87/build.js --out dist/CH87            # repo production + overlay
node tools/qa/ch87/build.js --game <extracted CH85 Game folder> --out <new dir>   # overlay onto the CH85 package; copies a sibling LAUNCH.html verbatim
```
Open `LAUNCH-CH87.html`: Default (unchanged), Courts and Justice, Courts only, Justice only.

## Limits and open items

- The 28-mode CH85 launcher and the immutable CH85 ZIP (SHA256 b524f0a9…) are not in this repository, so I built on the exact CH85 source commit and did **not** verify against that ZIP; `--game` lets the owner apply the same overlay to the extracted package. The launcher this builder writes covers the four CH87 modes only; an earlier `LAUNCH.html` is copied untouched, not merged.
- The bench roster shows philosophy, age and appointment year inline; the appointer and judicial method are in the row tooltip and on the profile (production card showed them inline).
- Docket shows the 8 most recent decided cases (count stated).
- No simulation defect was found. One observation for the owner (not changed): other states' justice data only exists after the first quarter is advanced.
- Not independently accepted; human review and hosted checks outstanding.
