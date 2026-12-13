# Courts and Justice: three interface directions on the passing #215 candidate

Status: measured, committed and published for owner selection on draft PR **#216** (branch
`freebuff/courts-visual-alternatives`). Nothing under `src/`, `assets/` or `index.html` is changed by this lane, so
every capture is the passing candidate exactly as it ships, with one CSS overlay applied and thrown away.

Baseline: `claude/justice-baselines-201` at `c73cde1e2a3ac2284d4fab1498f1b845867e702c` (PR #215). Its hosted checks
pass — regression shards 1–4, careers 1–8, endurance, integrated, integration-browser, integration-required,
inventory, lock, real-interface, scan, analyze, CodeQL — and it is `MERGEABLE` / `CLEAN`. It is used as the
functional baseline and is **not** modified.

## The question

The Courts and Justice screens work. They are also two long dark pages where the docket — the thing a player comes
to act on — starts below the fold (1,751 px down at 1440), the bench takes three rows of nine cards, and every
pending lawsuit repeats four full-width argument buttons. This lane asks a narrow question: with the same markup,
the same mechanics and the same artwork, what three substantially different professional courtrooms are possible,
and do they hold up at every desktop width?

## Method

| Channel | What it does |
|---|---|
| `tools/qa/art-director/courts-visual.js` | Serves the tree from `file://`, boots one deterministic career, opens the four workspaces through the game's own tabs, injects one overlay from `tools/qa/art-director/courts-variants/`, and captures the **whole** workspace at 1280 × 800, 1440 × 900, 1920 × 1080 and 2560 × 1440. The game frame scrolls inside `main`, so the frame is unfolded into one document for the capture only; the fold is measured before that. |
| Defect scan (in the page) | Sideways overflow of the document and of `main.view`; a control or a leaf of text pushed off the canvas; text clipped by its own box; a target under 24 × 24; two controls overlapping by more than 20 %; text under the AA floor at its own size (4.5 : 1 body, 3 : 1 large); an unnamed control; an `onclick` that names nothing; an image drawn more than 1.8 × its own pixels. |
| `tools/qa/art-director/features.js` | The repository's frozen 18-measurement vector and the declared-material coverage, computed in Node from each PNG. |
| `tools/qa/art-director/criteria.js` | Typography from the rendered DOM (type steps against the measured body size, families, line length, contrast floor), subject relevance against the tab's lexicon, institutional identity against material coverage. |
| `tools/qa/art-director/courts-gallery.js` | Builds the blinded studio (`studio.js`) and the labelled contact sheet from the record alone. |

The fixture is one career, sixteen quarters, a governor-turned-president, a federal bench of nine with one vacancy
and a nominee waiting, five open cases at three stages on two benches, two decided cases and a doctrine register of
three. Every case is created by the game's own `ctOpen`, so the names, provisions and claims are the shipped ones;
the stage and the ruling are stated rather than simulated, because sixteen random quarters produce a different
docket on every run and a review needs one repeated page.

## The three directions

| Direction | Bet | Hierarchy | Identity | Artwork | Interaction |
|---|---|---|---|---|---|
| **`bench-ledger`** | A court is a public record. | Docket first, numbered; bench reduced to one compact panel below it; precedent as a register. | Warm paper, printer's ink, brass rules, double-rule letterhead, serif display, drop cap in the Justice lead. | The painted chamber becomes a plate at its native 1024 px, sepia, faded into the letterhead. Portraits are small engraved plates. | Secondary keys are printed keys with a hard edge; the nine bill buttons keep their click target and gain a ruled list. |
| **`chamber-marble`** | A court is a building. | A 210 px elevation carries the court's name; engraved counts; nine plaques in one row; the docket is a processional spine with a brass marker per case. | Slate and brass, monumental capitals, letterspaced kickers, a cartouche for the reporting period. | The chamber is a native-width plate anchored to the porch, with a vertical mask into the header. | Option keys become outlined brass keys; the funnel is a gauge with a fixed track. |
| **`docket-console`** | A court is a queue. | The masthead shrinks to one status line, so the docket starts 347 px down; the count rail is monospaced; the bench becomes a chip strip. | Graphite, steel blue, amber, tabular numerals, 8 px letterspaced labels — a clerk's terminal, not a monument. | The banner is dropped from the layout (the asset is untouched); portraits are 26 px chips. | The docket reads as a table; stage chips are a segmented control; the Justice brief becomes two columns. |

## Results

Every number below is from `QA/screenshots/courts-visual/courts-visual.json` at `c73cde1e` (tree clean at capture
time), Chromium 159.0.8154.6, 64 captures.

| Measure | shipped | bench-ledger | chamber-marble | docket-console |
|---|---|---|---|---|
| Layout defects, all four widths | 2 | 0 | 0 | 0 |
| Defects at 1280 / 1440 / 1920 / 2560 | 0 / 0 / 0 / 2 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| Worst body contrast, when one was found | none | none | none | none |
| Type steps per capture | 6–8 | 7–9 | 7–10 | 7–9 |
| Docket in the first screen (1440) | no — 1,751 px | **yes — 599 px** | no — 1,628 px | **yes — 347 px** |
| Courts page height (1440) | 3,162 px | 3,002 px | 3,446 px | 3,005 px |
| Mean warmth / luminance | 0.481 / 0.148 | 0.489 / 0.157 | 0.469 / 0.120 | 0.486 / 0.121 |
| Declared-material coverage | 80.7 % | 80.6 % | 75.1 % | 89.2 % |
| Captures identical to the shipped screen | — | 0 | 0 | 0 |

The only defect on the baseline is real and shared: at 2560 the painted chamber (1024 × 576) is drawn 2,111 px wide,
2.06 × its own pixels, so the picture softens. All three directions place it at its native width and each records
zero. That is the one defect this lane found on the passing candidate and did not need to change to fix.

## Defects found and corrected during the work

These were found by the scan, not by the eye, and each one is why a rule exists in the overlay:

1. **Paper lost the cascade.** `ui3.css` paints every information card through
   `.shell .view[data-screen] .c:not(.career-brief):not(.policy-outcome)` — five classes — so an overlay written
   `.view[data-screen="Courts"] .c` never won. 93 low-contrast runs (worst 1.09 : 1) were light text on a dark plate.
   Fixed by raising every rule to `.shell .view[data-screen=…]` and asserting the paper's ink in one block at the end.
2. **The dark plates under the text.** `.it` (the inbox card), `.stg span` (stage chips), `.viz-chart` (the chart
   body), the `button.s` keys and the comparison table's `th` each carried their own dark fill. Each is now either
   cleared or re-set on the sheet.
3. **The chart labels vanished.** `300`, `Change: +5` and the quarter labels were dark ink on the dark chart plate:
   1.03 : 1. The plate is cleared, the axis is re-inked, and the grid line is a paper rule.
4. **The console broke a case title.** A `display: contents` head turned the title into a 26 px column and stacked
   one word per line. Replaced with an absolutely positioned docket number and a normal flex head.
5. **Small targets.** Judge names measured 24 × 102 px before padding — under the 24 px floor — in two directions.
6. **A missing stage contrast.** `chamber-marble`'s "on" chip was 1.04 : 1 and its dim stages 2.79 : 1; the chip
   now clears the floor at 8.5 px.

## Owner selection

- `QA/screenshots/courts-visual/gallery/index.html` — the blinded comparison studio. Twelve pairs, two at a time,
  the side drawn from a seeded shuffle, no direction named on the page. Answer with 1 / 2 / 3 / 0, then **Save my
  verdicts**; the file is `verdicts.json`.
- `QA/screenshots/courts-visual/gallery/compare.html` — the labelled contact sheet: four directions per screen at
  1440, with the measurements above.
- Import a verdict file with `node tools/qa/art-director/review.js --import=<verdicts.json>`. Until owner verdicts
  exist the preference head is `descriptive-only`, and this note makes no claim about which direction anyone will
  prefer.

## Reproduce

```bash
# the full matrix (64 captures, ~3 minutes)
node tools/qa/art-director/courts-visual.js --label=courts-visual

# one direction and one width, while iterating
node tools/qa/art-director/courts-visual.js --only=courts-federal --widths=1440

# the gallery, from the record alone
node tools/qa/art-director/courts-gallery.js

# the guard
node --test tests/courts-visual.test.js
```

On this Windows machine Playwright resolves through `NODE_PATH=C:/Users/dquan/Projects/Republic/node_modules`.

## Limits

- The overlays are CSS. They change what a screen looks like and how it is arranged; they do not add a chart, a
  filter or a shortcut a player does not already have, and no mechanic or asset is altered.
- Chromium only. Firefox and WebKit are not measured here; the save lane (#203) already shows how to run three
  engines, and this harness could be extended the same way.
- The defect scan is a layout and contrast reading. It cannot say whether a courtroom feels right; that is the
  owner's question and the studio is where it is asked.
- The fixture is one career. A screen with forty cases, a full bench and no vacancy will lay out differently.
- Times are absent on purpose: this lane measures structure, not speed, and a render time on this machine would not
  survive the trip to another.
