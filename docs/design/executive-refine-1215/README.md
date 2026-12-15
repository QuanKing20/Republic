# Executive refinement (Graphics Recovery 09), 2026-12-15

Branch `claude/graphics-executive-refine-1215` from the released #272 head `0f873ceee2dbef4580e3a1486b497d3618a64c60`. Successor of
[`../executive-reset-1215/README.md`](../executive-reset-1215/README.md); both layouts and the shipped screen are preserved. Off by default, no change to
`index.html`, `src/menu.js`, `tests/harness.js`, saves (SAVE_VER 11), assets or the design lock. No merge.

Try it: open `executive-preview.html` (A by default; the bottom switch or Settings chooses A, B or Original).

## What was wrong in #272 (measured, not assumed)
1. **The page was drawn twice.** The adapter let the shipped Executive screen render, then replaced `main.view` with the preview. Builder time was tiny
   (0.1-0.3 ms); the cost was building and swapping the whole page: render() was 70-90% above the shipped screen for A (15.0 vs 8.8 ms governor).
2. **Collapsed levers were built eagerly** and then hidden (`xgLevBody` ran `progH`, `budH`, `ordCatH`, `ordsH`, `probesH` on every render).
3. **Repeated scans**: the inbox was filtered 3 times, the 50 states were scanned per agency for the President.
4. **Silent failure**: `xgLevBody` caught every builder exception and returned an empty string, so a broken section just vanished.
5. **Repetition and waste**: "has not dealt with you" and "close to your politics" on every cabinet row, "Steady" on healthy rows, the slot count (already in
   the top bar) and the decision count (already in the section title) repeated in the hero, a 1240 px column on a 2560 px window.
6. The earlier "+3.5 MB heap" for A was garbage-collection noise: after a forced collection the three layouts hold the same heap.

## What changed
- **One draw.** `vX` (the shipped Executive builder, which the shell calls for the tab on every render) and `banner` are wrapped, so with a layout
  chosen the shipped Executive markup is never built and nothing is swapped in afterwards. The adapter that wrapped `render` is reduced to three cheap steps
  (the Settings row, a body flag, tab focus). Failure path: if the layout throws, the shipped screen is returned with a visible alert and the failure is counted.
- **One pass over the state** (`xgCtx`): inbox, bills, nominees, probes, effects and cabinet rows are read once per render and passed down. B draws only the active tab and the selected department.
- **Lazy levers.** A closed lever stores its builder and draws nothing; opening it builds that body once (`ontoggle`). Tests prove no shipped builder is called while closed and exactly one when opened.
- **Visible errors.** `xgSafe` replaces every swallowed exception: an inline `role="alert"` says which section could not be drawn and why, `console.error` logs it, `XGVIEW.state().errors` counts it. Verified by injecting a failing builder and a failing layout.
- **Hierarchy and density.** Sign and Veto sit directly under a bill's title, its desk notes below. Standing with you appears as a column only when someone has history with you (otherwise one footnote). Watch shows only real flags. The hero status line now carries facts shown nowhere else (orders in force, cases before the courts, budget). On windows 1500 px and wider, A puts the levers in a sticky right rail and widens the column to 1560 px.
- Choosing a layout switches the older Executive desk preview (`ex2`) off, because that one draws after the page and would cover this.

## Benchmarks (`node tools/qa/executive-reset/bench.js`, real Chromium, 1440x900, layouts interleaved in one page, 8 rounds x 40 renders)
Median render() in ms. "vs shipped" is the same-run difference from the shipped screen; the 272 column is the previous preview measured the same way (`benchmarks-272.json`).

| Role | Layout | Shipped | PR 272 | Refined | Refined p95 | View nodes | View HTML |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Governor | A | 6.8 | 15.0 (+70%) | 5.9 (-13%) | 8.6 | 342 → 229 | 20 → 13.8 KB |
| Governor | B | 6.8 | 9.9 (+13%) | 3.0 (-56%) | 5.0 | 39 → 39 | 3.4 → 3.4 KB |
| President | A | 9.7 | 13.3 (+90%) | 6.8 (-30%) | 13.1 | 346 → 236 | 20.4 → 14.1 KB |
| President | B | 9.7 | 9.3 (+33%) | 3.4 (-65%) | 7.1 | 38 → 38 | 3.4 → 3.4 KB |
| Legislator | A | 5.1 | 7.8 (+73%) | 5.0 (-2%) | 7.9 | 205 → 194 | 12.2 → 11.9 KB |
| Legislator | B | 5.1 | 7.0 (+56%) | 4.4 (-14%) | 7.4 | 145 → 144 | 11 → 10.6 KB |

Heap after a forced collection is 9.7 MB (governor/president) and 8.4 MB (legislator) for all three, and 400 further renders grow it by 0.0-0.05 MB (no leak). Target (at most 10% above the original) is met for every role and layout in this run, with A and B at or below the shipped screen. Timings are headless on a shared machine; run-to-run spread is several percent, so treat differences under about 10% as noise.

## Verification (`node tools/qa/executive-reset/verify.js`)
- 3 roles x 1280x720, 1440x900, 1920x1080, 2560x1600 x shipped/A/B at **DPR 1 and DPR 2** (effective viewport and DPR are asserted per capture): hero and plate rules, no horizontal scroll, 12 px text floor, 4.5:1 on flat backgrounds, 24 px controls, no page errors, render leaves `G` and the random stream unchanged.
- Real controls in both layouts: order signing, Sign/Veto, Replace, Nominate, budget step, arrow-key tabs, save/load identity; lazy open once; injected builder and layout failures; eight quarters of play with rendering between give a byte-identical game with the layout off, A and B.
- `tests/exgov.test.js` (12) plus the pinned Executive evidence tests; default-screen design lock `tools/qa/executive-design/browser-lock.js` passes.
- Independent challenge, defects found and fixed in this pass: the first rewrite wrapped a non-existent `V.Executive` (the screen silently stayed the shipped one and every check failed, which the verifier caught); the verifier's own random-stream probe advanced the stream (fixed to read `R`); the first benchmark compared non-interleaved runs and showed the heap difference that was only collection noise.

## Not done, plainly
Screen readers and Windows were not run. No legacy-version save fixture was loaded (the preview adds no saved fields and reads only existing ones; a current-version round trip is verified). Three seeded scenarios, not many careers. The legislator screens keep the large chamber banner because the lock requires two plates. Heap and timings are one headless machine.

## Transferable changes for Work
Same two `index.html` lines and `ORDER` entry as in the #272 report, plus nothing else: `src/exgov.js`, `src/exgov.css`, tests and tools are additive. Because the adapter now wraps `vX` and `banner`, it must load after `govui.js` and `menu.js` (it does in the preview entry). Do not wrap `render` for the same purpose elsewhere: wrapping the screen builder avoids the double draw.
