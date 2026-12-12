# Executive desk (preview) — polish, and the corrections to our own evidence

Two passes on one branch. The first polished the accepted L2 desk; its evidence was then found to be **94px too
generous** by an independent review, and two visibility defects were confirmed. This file records both passes and,
in its second half, exactly what the first pass claimed that was not true.

Runner: `node tools/qa/art-director/executive-parity.js` (baseline: `EX_TREE=.visual/base-exec EX_BASELINE=1`, on a
worktree at `b52bbe90`) · Comparison: `node tools/qa/art-director/executive-polish.js` · Tests:
`node --test tests/executive-polish.test.js`.
Evidence: `evidence-before.json`, `evidence.json`, `polish.json`, `polish.md`. Captures: `before-*.png` and `*.png` —
same fixture, same seed, four desktop sizes.

## The instrument, corrected

"Above the fold" now means **fully inside the area a player can see**: the dock's top edge (`.cmd`) minus the sticky
ribbon above the view (`.top`), in the same coordinates as every rectangle measured. The first pass compared
rectangles anchored 94px below the scroller's top against `main.clientHeight`, i.e. it counted the ribbon as room.
It also divided a *scaled* rectangle by an *unscaled* font size at 2560×1440, where the shell enlarges itself; the
measure now uses layout pixels and the fold uses the dock's edge.

| Instrument | 1280×720 | 1440×900 | 1920×1080 | 2560×1440 |
|---|---|---|---|---|
| Usable fold | 558 | 735 | 915 | 1221 |
| Ribbon above the view | 91 | 94 | 94 | 125 |
| Dock top | 649 | 829 | 1009 | 1346 |

## The three confirmed defects

1. **An emergency in force was invisible until the bottom of the page.** With `G.ex.em` set, the candidate drew the
   declaration after section 08 and named it nowhere at the top. Now: a **strip under the masthead** (kind, the
   quarter it runs to, what it changes about the pen, and a link to the orders it governs), its `id` is the anchor
   the record row points at, and the "On the record" list names it. It is the first thing read above the decisions.
2. **Every "in the fold" figure was overstated by the ribbon.** Corrected in the runner and in every goal; the
   claims below are re-measured, not restated.
3. **At 1280×720 the Governor's first option row was half under the dock** (628–664 against a dock at 649). The
   short-window composition (plate 72px, tighter strip and memorandum) now puts it fully clear, and the same holds
   for all four sizes.

## Measured, corrected instrument (candidate → this revision)

| Role @ width | Fold | First option y | Fully visible | Option rows fully visible | Matters named above the dock | Column height | Measure |
|---|---|---|---|---|---|---|---|
| President 1280 | 558 | 664 → **414** (−37.7%) | **no → yes** | 0 → **1** | 1 → **2** | 5674 → **4687** (−17.4%) | 53 |
| President 1440 | 735 | 644 → **472** (−26.7%) | yes → yes | 1 → 1 | 1 → **2** | 5461 → **4399** (−19.4%) | 72 |
| President 1920 | 915 | 557 → **413** (−25.9%) | yes → yes | 2 → 2 | 2 → **3** | 5308 → **4083** (−23.1%) | 74 |
| President 2560 | 1221 | 746 → **553** (−25.9%) | yes → yes | 2 → 2 | 2 → **3** | 5368 → **4172** (−22.3%) | 74 |
| Governor 1280 | 558 | 662 → **444** (−32.9%) | **no → yes** | 0 → **1** | 1 → **2** | 5854 → **4805** (−17.9%) | 52 |
| Governor 1440 | 735 | 642 → **478** (−25.5%) | yes → yes | 1 → 1 | 1 → **2** | 5512 → **4427** (−19.7%) | 72 |
| Governor 1920 | 915 | 685 → **419** (−38.8%) | yes → yes | 4 → 2 | 2 → **3** | 5569 → **4095** (−26.5%) | 74 |
| Governor 2560 | 1221 | 917 → **561** (−38.8%) | yes → yes | 4 → 2 | 2 → **3** | 5634 → **4186** (−25.7%) | 74 |
| Emergency 1280 | 558 | 664 → **457** | **no → yes** | 0 → **1** | 1 → 1 | 5820 → **4674** (−19.7%) | 53 |
| Emergency 1440 | 735 | 644 → **524** | yes → yes | 1 → 1 | 1 → **2** | 5570 → **4415** (−20.7%) | 72 |
| Emergency 1920 | 915 | 557 → **465** | yes → yes | 2 → 2 | 2 → **3** | 5417 → **4099** (−24.3%) | 74 |
| Emergency 2560 | 1221 | 746 → **622** | yes → yes | 2 → 2 | 2 → **3** | 5477 → **4188** (−23.5%) | 74 |
| Observer 1280/1440/1920/2560 | — | — | — | — | — | 893→1000, 895→1002, 1009→1009, 1010→1010 (its 84px band) | — |

**343 of 343 comparison goals pass**, including: the first decision's controls fully clear of the dock in both
offices at every size, one option row fully visible everywhere, two matters named above the dock from 1440, the 25%
first-option goal, the 12% height goal, a document measure of 52–74 characters (a 1280px window cannot hold 60
beside a 336px register), the two offices' documents at the same width, 0 repeated section names or labels, buttons =
the model's options and every button inside the desk, 0 text below AA, 0 sideways overflow, 0 unnamed controls, 0
missing handlers. All 16 view captures differ; capture volume +11.1%.

One honest trade-off: at 1920 and 2560 the candidate packed **four** option rows for a Governor by squeezing his
memo bodies to 151px (23 estimated characters); the corrected page fits **two** readable matters instead. The
review's own table found 4 → 3 with a different instrument; either way it is fewer rows of legible document, and the
comparison states it rather than hiding it.

## What the first pass claimed that was not true

| First-pass claim (evidence `7094d0a9`/`ddc9e013`) | Measured after correction |
|---|---|
| "2 option rows in the fold at 1440" for both offices | 1 row; the second memo's buttons straddled the dock |
| "options above the fold 1 → 2" at 1440 | 1 → 1; the real gain is that the **first** option moved 172px up and a second matter's title is now readable |
| First option "in fold" at 1440 | true, and it was true for the candidate too — that part was right |
| Governor 1920 body 23 characters | true, and the fix is real; the *measure* of the fixed page was reported as 74 only after the scale fix |

The first pass also shipped an emergency panel at the bottom of the page, which the review found at y≈2,700 of a
2,825px board. Nothing in this pass claims a visibility figure that the dock does not support.

## Verification on the polished files

- `node tools/qa/art-director/integration-optin.js` — rejects `[]`, errors `[]`: shipped screen by default, the switch
  persists to `rpsSet` and mounts by real pointer, President/Governor/observer at both original widths, the desk acts
  through `bSet`/`setAct`/`inboxAct`/queue/Courts, focus and column scroll restored across a re-render, quarter
  advance, office → out of office → office, save reloaded and re-saved byte-identically, switch off restores the
  shipped screen and clears `--exl2-top`.
- `node tools/qa/art-director/optin-resilience.js` — 5/5 injected failures restored the shipped page, 27/27 matrix
  (seeds 21/7/55 × OH/TX/NE × three roles), 0 contrast failures over painted plates, keyboard reaches the desk,
  signed and vetoed legislation through the real path, saves round-tripping identically.
- `node --test tests/executive-polish.test.js` — 13/13, including a negative control that compares the polished
  evidence with itself (must fail) and a doctored copy with the emergency block removed (must fail on the emergency
  goals).
- `node --test tests/executive-optin.test.js tests/executive-optin-resilience.test.js` — 22/22 on the regenerated
  evidence.

## Remaining weaknesses

1. One seed and one state per role; the resilience runner supplies the seed/state matrix for the interaction and
   contrast gates, not for these composition numbers.
2. Characters per line is a layout-pixel rectangle divided by a font-size factor, not a glyph count; it is used only
   to keep the measure in a document range.
3. The observer dossier describes the state administration only; a federal observer is still not separately designed.
4. The emergency fixture is a President with a declared flood at Q1; a Governor's emergency and an emergency that
   lapses during the quarter are exercised by the resilience runner's legislation, not visually captured.
5. Independent acceptance of this pass remains Freebuff 2's; the setting still defaults off and nothing is merged.
