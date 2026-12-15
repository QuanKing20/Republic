# GRAPHICS RECOVERY 05 — Elections refinement (branch `freebuff/graphics-elections-refine-1215`)

Base: `b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa` (released #270 review branch
`freebuff/graphics-elections-reset-1215`). Isolated review branch only: no merge, no selected final design,
no Work integration-branch edit, no gameplay/save/asset change, no new runtime dependency, no mobile or engine
change. Save version remains **11**. The default Elections renderer (`ST.el = 0`) and the shared shell are
untouched; the refinement stays inside the existing A/B/C review presentations.

## What changed in the refinement

- **Compact single-identity headers.** A, B and C each show one view heading and one candidate name line.
  The second header portrait/name/office/date block is removed; B keeps its four-figure folio, C its six-metric
  strip, A its cycle folio. View `h1`: A 24 px, B 25 px, C 22 px (was 34/36/32 px).
- **Gameplay first.** Polling, opponents and the campaign action console now lead the main column in all three
  designs. A's KPI card group, B's "At a glance" register and the old boxed action-card grids are removed.
  The campaign brief moves into a collapsed **Suggested priorities** `<details>` fold with its real controls
  intact. Polling, opponents, the ballot status panel and all 15 campaign action buttons are fully visible above
  the command bar at 1440×900 for A, B and C.
- **Quieter action console.** Action copy is shortened; A uses flat two-column rows, B an inline ledger title
  + copy + control row, C grouped two-column Money / Persuasion / Field / Schedule rows. All handlers remain
  the shipped ones: `fund`, `adBuy('rec'|'att', 0|1|2)`, `fieldBuy`, `appear('u'|'s'|'r')`, `outreach`,
  `prepDebate`, `openPro`, `hqHire`, `askEnd`, `cdOpen`, `cdAsk`, `jumpCamp` and the existing navigation.
- **No empty polling placeholder.** The "The chart fills in as quarters pass." empty state is omitted when the
  seed has no drawable two-point polling history; the real chart still renders when history exists. The polling
  caveat is one short sentence.
- **B ballot paper dimmed.** The near-cream ballot paper gradient `#efe6d3 → #e5dac3` is now archival parchment
  `#c7b89c → #b7a789`; selected office cards `#b4a384`; ink `#1d170d`, muted `#372d1f`, accent `#47330a`.
  Computed average: **#eae0cb → #bfb093**; relative luminance **0.7512 → 0.4402** (−41.4%). Active and open
  candidacy states both use the dimmed paper. All text on the paper passes 4.5:1 normal / 3:1 large contrast
  (the review audit checks the lighter top stop; checked values also pass against the darker bottom stop).
- **On-demand context map.** The "Where the votes are" map sits far below the fold. `elMapFoldH(v)` now renders
  a closed `<details class="el-map-fold">`; `elMapFoldOpen(this, v)` injects the real `elMapH(v, G.camp)` SVG
  only on open. Initial renders contain zero map nodes; opening loads the existing 52-path real state map.
  This removes the bulk of B/C render overhead while keeping the map one click away.

## Before / after evidence

All captures come from `tools/qa/elections-refine-review.js` (Chromium headless via Playwright, Windows,
Node v26.14.0). Before files are extracted from exact `b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa` with
`git archive` into a temp folder; after files are the working tree on top of claim commit `c233355b2`.
Requested viewport = effective CSS viewport (DPR 1, visualViewport scale 1) at every capture; PNG pixels match
the requested size. The previous `QA/screenshots/graphics-elections-reset` directory is unchanged.

- Evidence directory: `QA/screenshots/graphics-elections-refine/`
  - **43 PNGs**: 32 active captures at 1280×720, 1440×900, 1920×1080, 2560×1600 (before + after × default/A/B/C),
    8 open candidacy captures at 1440×900 (before + after × default/A/B/C), 3 after declaration-confirm captures.
  - `gallery.html`: accessible comparison gallery, before/after pairs for all resolutions, metrics tables,
    live iframe previews and links to the evidence and report.
  - `evidence.json`: every screenshot record with above-fold rectangles, header identity, card count, paper
    brightness, DOM/HTML size, contrast, clipping, a11y, keyboard, interactions, lazy map, save compatibility
    and performance.
  - `campaign267-compat.json`: disposable-worktree compatibility result for #267.
- Review: `node tools/qa/elections-preview.js` → `http://127.0.0.1:8020/` (gallery gallery + live previews).
  Live previews: `/preview/baseline|A|B|C?state=active` and `?state=open`.
- Transferable patch: `docs/dev-toolkit/elections-refine-1215.patch` — scoped to `src/elections.js`,
  `src/elections.css`, `tests/elections-reset.test.js`, `tools/qa/elections-preview.js` and
  `tools/qa/elections-refine-review.js`. Verified to apply cleanly to `b6bdc241` and pass the 6 focused tests
  in a clean detached worktree.

### Above fold and hierarchy at 1440×900

Command bar top is the visible bottom bound. "Buttons" counts fully visible enabled buttons in the campaign
action console.

| Design | Polling visible | Opponents visible | Actions visible | Action buttons | Header height | h1 | Names in header | Header portraits | Repetitive cards | View nodes |
|---|---|---|---|---|---|---|---|---|---|---|
| A before | 15% | 5% | 0% | 0/15 | 161.9 px | 34 px | 2 | 2 | 12 | 552 |
| A after | 100% | 100% | 100% | 15/15 | 94.5 px | 24 px | 1 | 0 | 0 | 362 |
| B before | 0% | 0% | 0% | 0/15 | 281.3 px | 36 px | 2 | 2 | 1 | 578 |
| B after | 100% | 100% | 100% | 15/15 | 89.9 px | 25 px | 1 | 0 | 0 | 380 |
| C before | 53% | 0% | 0% | 0/15 | 183.1 px | 32 px | 2 | 0 | 0 | 576 |
| C after | 100% | 100% | 100% | 15/15 | 103.9 px | 22 px | 1 | 0 | 0 | 419 |

Ballot status is fully visible above the fold at 1440×900 for all three after captures (B and C also at
1280×720; A's right-hand ballot card extends below the 720 fold).

| Viewport | A: poll / opp / actions (buttons) | B: poll / opp / actions (buttons) | C: poll / opp / actions (buttons) |
|---|---|---|---|
| 1280×720 | 100% / 100% / 63% (10/15) | 100% / 100% / 62% (7/15) | 100% / 100% / 41% (4/15) |
| 1440×900 | 100% / 100% / 100% (15/15) | 100% / 100% / 100% (15/15) | 100% / 100% / 100% (15/15) |
| 1920×1080 | 100% / 100% / 100% (15/15) | 100% / 100% / 100% (15/15) | 100% / 100% / 100% (15/15) |
| 2560×1600 | 100% / 100% / 100% (15/15) | 100% / 100% / 100% (15/15) | 100% / 100% / 100% (15/15) |

At 1280×720 all three show polling and opponents in full and the start of the campaign console; the 720 px
viewport is 180 px shorter than the 900 px target and no design claims full action visibility there. At
1920×1080 and 2560×1600 the content is centered to the same reading width and all primary panels are fully
visible.

### Ballot paper brightness (design B)

| State | Before | After |
|---|---|---|
| Active | stops `rgb(239,230,211)` / `rgb(229,218,195)`; average `#eae0cb`; luminance 0.7512 | stops `rgb(199,184,156)` / `rgb(183,167,137)`; average `#bfb093`; luminance 0.4402 |
| Open candidacy | same before paper | same dimmed after paper |

### Render performance and DOM (investigated)

Method: one page per build, same deterministic active state, 20 interleaved rounds × 25 synchronous
`render()` calls per presentation = 500 samples each for the full existing `render()` cycle;
`--enable-precise-memory-info`, `--js-flags=--expose-gc`; heap measured in a fresh page per variant after 40
renders and GC. Baseline is the same build's default renderer. Raw values are in
`evidence.json → performance`.

| Design | Median before → after | Change | Overhead vs baseline before → after | p95 before → after | View nodes before → after | View HTML chars before → after | Heap after GC |
|---|---|---|---|---|---|---|---|
| A | 4.8 → 3.4 ms | −29.2% | +4.3% → −24.4% | 6.4 → 4.7 ms | 552 → 362 (−34.4%) | 95,092 → 16,896 (−82.2%) | −0.7% |
| B | 5.2 → 3.8 ms | −26.9% | +13.0% → −15.6% | 7.0 → 5.3 ms | 578 → 380 (−34.3%) | 95,634 → 17,454 (−81.7%) | −0.9% |
| C | 5.0 → 3.8 ms | −24.0% | +8.7% → −15.6% | 6.5 → 5.0 ms | 576 → 419 (−27.3%) | 95,075 → 18,441 (−80.6%) | −0.5% |

Baseline median was 4.6 ms before / 4.5 ms after. After refinement A/B/C are all faster than the default
renderer in this run: the closed map fold removes the map SVG and state paths from ordinary renders (initial
map nodes 1 → 0), and the headers, cards and action markup are smaller. No timers, observers, animation frames
or retained references were added; heap after GC does not grow.

## Checks (after captures, 43/43 clean)

- **Contrast:** 0 failures across all 43 after captures (normal 4.5:1, large 3:1; lowest after ratio 6.51:1
  in the default renderer, B paper text passes against both gradient stops). The first run caught one
  `el-check b` rule at 4.45:1 on the new paper; it was fixed by dimming that label to `#372d1f`.
- **Clipping / overflow:** 0 clipped elements, 0 horizontal overflow, 0 runtime page errors.
- **Accessibility:** 0 unnamed controls, 0 missing image alts, 0 unnamed `role="img"`, one view `h1` per A/B/C
  capture, header/nav/main/aside landmarks present; no scene art on Elections.
- **Keyboard:** per design, Tab reached 12 `.elw` controls with visible focus outlines; Enter on the real
  **Raise money** button changed cash `$60k → $76k` and slots `2 → 1`. No focus failures.
- **Real controls (pointer):** per design in the open state, the petition slot action changed slot/petition
  state; selecting U.S. House updated the brief; **Declare candidacy…** opened the real consequences confirm
  and **Not yet** closed it; selecting Governor showed the off-cycle feedback. `interactionFailures = []`.
- **On-demand map:** initial map nodes 0 for A/B/C; opening `.el-map-fold` loaded the real map with 52 paths
  in each design; no lazy-map errors.
- **Save compatibility:** a real action + `sv("Z", true)` in the original `b6bdc241` build wrote a `SAVE_VER 11`
  save; loading that raw save through `ld("Z")` in after A, B and C matched cash, slots, campaign and version 11
  with the variant rendered (`saveMatches` all true).
- **Focused tests:** `node --test tests/elections-reset.test.js` **6/6** pass (default banner, live-state
  non-mutation, open filing controls, compact header identity, primary ordering/folds/lazy map, real map build).

## Compatibility with #267 campaign corrections

Verified independently in a disposable detached worktree created from the refinement working tree, then
applying `docs/dev-toolkit/campaign-stability-1215.patch` from PR #267 commit
`bb75ba218fd497dfd9bb4330200fe9c8b09316b9` (changes `src/career.js`, `src/office.js`,
`tests/campaign-lifecycle.test.js`, `tools/qa/campaign-stability/campaign-stability.js`). Patch applied with
`--check` cleanly; **no file overlaps** with the refinement scope.

- `node --test tests/campaign-lifecycle.test.js tests/elections-reset.test.js`: **20/20 pass** (14 campaign
  lifecycle incl. the six corrections, 6 refined Elections).
- `node tools/qa/campaign-stability/campaign-stability.js`: **80/80 checks, 9 scenarios, 0 failed, 0 defects,
  0 page errors** (`nominee-preservation-ush`, `nominee-seat-wording`, `primary-withdrawal`, `filing-deadline`,
  `stale-prompt-other-office`, `primary-other-office-accept`, `primary-other-office-decline`,
  `officeholder-stale-prompt`, `defeat-and-comeback`).
- Refined A/B/C smoke in the combined tree: each rendered with zero errors, **Raise money** changed cash
  `$60k → $76k` and slots `2 → 1`, and opening the map loaded 52 paths.
- The disposable worktree and temporary patch file were removed after verification. Details:
  `QA/screenshots/graphics-elections-refine/campaign267-compat.json`.

## Scope and limitations

- Not tested: hosted CI (not polled), manual screen-reader sessions, touch/mobile layouts, production deploy,
  or a manual owner design review. Accessibility was verified with computed contrast, semantics and keyboard
  traversal in Chromium; a manual assistive-technology pass is still recommended before any selected design
  ships.
- No final owner design is selected and nothing is merged. The owner chooses among A (compact campaign
  dashboard), B (dimmed editorial ballot) and C (dense operations console); this branch only refines them.
- `ST.el = 0` still renders the existing default Elections view with the cleaned banner; the refinement rules
  are scoped to `.elw` A/B/C.
