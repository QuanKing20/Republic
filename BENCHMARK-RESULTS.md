# Round 2 — combined visual-QA text localisation

**Result.** The two deterministic text checks now report the **exact damaged region** instead of the element: contrast findings are judged
per line and narrowed to the failing pixel bands, clipped text is reported on the visible fragment of the lines the clipping chain cuts, and
painted-share sampling follows long paragraphs. On the merged independent text benchmark (15 labels, 3 clean fixtures) precision and recall
go from **0.538 / 0.467 to 1.000 / 1.000**, located defects from **6/15 to 15/15**, and mean IoU from **0.339 to 0.596**, with zero findings on
all three clean controls. The 24-label calibration passes with 24/24 located, strict 17/24, mean IoU 0.698.

This combines the strongest independently evaluated parts of the two round-one lanes:

| Taken from | What | Why it won |
|---|---|---|
| OpenCode | **Per-line contrast judgement** (`lineRects`, per-line measurement, whole-run verdict guard) | The element-wide 5th percentile hides a short failing line in a long paragraph (L23: 2.8 % of samples). Only a per-line verdict finds it. |
| OpenCode | **Per-line painted-share sampling** | A single step over a 36-line paragraph can run between every row of glyphs and report painted text as "not painted". |
| Freebuff | **Damage-band contrast localisation** (`contrastDamage`: 16 px bands, per-band percentile, merged segments) | Points at the pale tail of a gradient (L16 IoU 0.80) and the illegible half of a split line, not the line box. |
| Freebuff | **Clipped-line fragment localisation** (`clipDamage`) | A cut paragraph is reported on the visible fragment of the cut line (L17 0.578, L20 0.883), not the laid-out element. |
| Both (added here) | **Union of cut fragments with the clip-ancestor chain**, viewport intersection, nearest-edge fallback | Nested clipping is now *detected* as well as localised: the baseline compared text only with the nearest clipper. |

## Provenance

| Field | Value |
|---|---|
| Model | DeepSeek V4.1 Flash Fast (Buffy, Freebuff) |
| Workspace | `D:\Documents\Republic\Agent-Benchmarks\Round2\freebuff-2` (isolated worktree) |
| Base revision | `e7958ea` — *Merge pull request #175 …* (accepted staging), unchanged |
| Working tree | Uncommitted on top of that revision; nothing merged, no force-push, no shared branch touched |
| Round-one sources | `…\Agent-Benchmarks\freebuff-2` and `…\Agent-Benchmarks\opencode`, read only; their fixtures `localisation.html`, `localization.html`, `localization-clean.html`, `dilution.html`, `dilution-clean.html` were copied in as shared ground truth |
| OS / runtime | Windows (`win32` x64), Git Bash, Node `v26.14.0` |
| Browser | Chromium via Playwright `1.65.2` (existing shared install, `NODE_PATH=D:\Documents\Republic\Graphics-QA-Dependencies\node_modules`), device scale factor 1 |
| Money / network | No paid service, no install, no credentials, desktop only |

## Scope of the change

Only the offline QA tool: `tools/qa/visual/*`, its fixtures/labels, the visual audit's calibration output, one new test file and one new
benchmark script. **No `src/` file, save schema, migration, artwork, binary asset or player-facing text changed.** `SAVE_VER` is untouched.

## What was wrong, reproduced on the baseline before changing code

1. **Contrast was measured once per element and located on `t.rects[0]`.** A two-line paragraph whose second line is white-on-white was
   reported on the readable first line; a 36-line paragraph with one illegible line passed entirely (2.8 % of samples is under the 5 %
   anti-aliasing allowance).
2. **Clipping was located on `el.getBoundingClientRect()`.** A 678 px span inside a 220 px card produced a 678 px rectangle covering mostly
   text a person cannot see; a 320 px paragraph clipped to 40 px was reported as the whole paragraph.
3. **Clipping detection only consulted the nearest `overflow` ancestor.** Text that fits an inner card but is cut by the outer card was not
   collected at all (found while building the nested fixture).
4. **`paintedShare` used one sampling step for all line boxes**, so a fully painted 36-line paragraph could be misclassified and sent to review.

Baseline numbers on the merged benchmark (`git e7958ea`, same labels and scoring rule): precision 0.538, recall 0.467, 6 false positives,
located 6/15, strict 1/15, mean IoU 0.339, 0 false positives on clean fixtures.

## Correction

### `tools/qa/visual/core.js`

- **`lineRects(rects)`** groups uncovered runs that share a vertical band into one line; the line is the unit of judgement.
- **`judgeContrast`** samples each line on its own budget (`glyphPoints` restricted to the line, `boxPoints` fallback), computes that line's
  5th-percentile contrast (`contrastSamples`), and raises a finding when **any** line fails. A pooled whole-run measurement remains as a guard
  (`overall`), so sampling differences can never lose a verdict the aggregate made. `measurement.line` / `measurement.lines` state which line
  of how many, and `measurement.value` is the failing line's own percentile.
- **`contrastDamage(points, units, fg, alpha, need)`** cuts a failing line into `damageBandPx = 16` bands, judges each band on its own
  percentile, merges adjacent failing bands into segments and returns their union (plus `segments`, `worstAt`, band counts). If the line fails
  in aggregate but no band does, it returns `null` and the caller reports the whole failing line — a diffuse failure has no honest narrower
  region. Bands never extend outside the line and never include a passing span.
- **`clipDamage(c, ctx)`** intersects every clipping ancestor (`clipRects`, padding boxes) and the viewport, then reports the visible
  fragments of the lines that are cut; when the cut falls *between* lines it reports the text that still reads; when the element is wholly
  outside it points at the nearest cut edge (`edgeBand`, 2–4 px). Falls back to the element box when no clip geometry exists (old callers).
- **`paintedShare`** samples each line box on its own budget.

### `tools/qa/visual/collect.js`

- Records `textRects` (line boxes, ≤ 60) and the full `clipRects` chain (padding boxes, nearest first; `clipRect` kept for compatibility).
- **Detection** now measures overflow against the intersection of the whole chain, and `clippedBy` names the container whose edge actually
  cuts the text. This is what makes nested clipping detectable, not just better localised.

### `tools/qa/visual/vision.js`

- `score()` adds `localisation.strict` / `strictIoU` (default 0.5) and `localisation.matched[]` with both rectangles, so a coarse box scores
  *located* but not *strict*. `located` keeps its historical meaning.

### `tools/qa/visual-audit.js`

- `--calibrate` prints located **and** strict counts, lists every coarse match with both rectangles, and gates on the recorded strict baseline
  (17 of 24). `perCheck()` reports located/strict/mean IoU per check.

### Fixtures and labels

- Added `localisation.html` (Freebuff L16–L18), `localization.html` + `localization-clean.html` and `dilution.html` + `dilution-clean.html`
  (OpenCode), and a nested-clipping case (`#c5`, L24) so the chain fix is proven in a browser, not only in a unit test.
- Labels L19–L24 are OpenCode's L16–L20 renumbered (IDs are unique) plus the new L24. **No existing label, threshold, severity or message
  was changed.** The one fixture correction is documented below.

**Fixture correction (ground truth, not a threshold change).** `#d11`'s two-line label really did cross the button border:
black ink against the `#555` border is 2.82:1, so the "clean" twin was not clean and the defective twin carried an unlabelled contrast defect.
Both labels are now one line (`Off edge`, `Inside`) as in the OpenCode fixture set. Before this correction the run showed exactly two false
positives (`defects` and `clean`, `#d11`), both real overlaps; the detector was not weakened to hide them.

## Before / after

Same 15 text labels, same three clean fixtures, same public `score()` rule (centre inside the label, or IoU ≥ 0.3). "Located" = the centre of
the reported rect lies inside the labelled region; "strict" = IoU ≥ 0.5.

| Text benchmark | Baseline `e7958ea` | Combined |
|---|---:|---:|
| True positives / false positives / false negatives | 7 / 6 / 8 | **15 / 0 / 0** |
| Precision / recall / F1 | 0.538 / 0.467 / 0.500 | **1.000 / 1.000 / 1.000** |
| Located | 6/15 (0.400) | **15/15 (1.000)** |
| Strict (IoU ≥ 0.5) | 1/15 (0.067) | **10/15 (0.667)** |
| Mean IoU over matched findings | 0.339 | **0.596** |
| False positives on the 3 clean fixtures | 0 | **0** |

Per check:

| Check | Labels | Detected before → after | Located before → after | Mean IoU before → after |
|---|---:|---:|---:|---:|
| `contrast.text` | 10 | 6 → **10** | 5 → **10** | 0.227 → **0.500** |
| `clip.text` | 5 | 1 → **5** | 1 → **5** | 1.000 → **0.787** |

The clip mean falls only because the single baseline hit (`L5`) happened to have a label equal to the clipping box (IoU 1.000); the honest
fragment is 0.773, and the other four clips are now found (0.578–1.000). Centre-localisation — "does it point a person at the defect" — is 15/15.

Per label (IoU):

| Label | Check | Damage | Before | After |
|---|---|---|---:|---:|
| L1–L4 | `contrast.text` | element-granular legacy labels (whole CSS box) | 0.29 / 0.27 / 0.20 / 0.24 | 0.29 / 0.27 / 0.20 / 0.24 |
| L5 | `clip.text` | single line cut by its own box | 1.000 | 0.773 |
| L15 | `contrast.text` | SVG label inside a chart-wide label | 0.059 | 0.059 |
| L16 | `contrast.text` | pale tail of a gradient line | 0 (missed) | **0.799** |
| L17 | `clip.text` | third line cut at the bottom edge | 0 (missed) | **0.578** |
| L18 | `contrast.text` | second, unreadable line | 0 (missed) | **0.981** |
| L19 | `clip.text` | 678 px span in a 220 px card | 0 (missed) | **0.702** |
| L20 | `clip.text` | 320 px paragraph in a 40 px card | 0 (missed) | **0.883** |
| L21 | `contrast.text` | second line on white | 0 (missed) | **0.515** |
| L22 | `contrast.text` | right-hand half of a split line | 0.307, centre outside | **0.656** |
| L23 | `contrast.text` | 1 of 36 lines (2.8 % of samples) | 0 (missed) | **0.998** |
| L24 | `clip.text` | nested clip, outer card only | 0 (missed) | **1.000** |

L1–L4 and L15 are element-granular by construction: their labelled region is the whole CSS box or the whole SVG chart while the detector
correctly reports the glyph run or the label inside it. They bound what this metric can show for those fixtures; relabelling them
damage-granular would be a different ground truth and was not done. L17's 0.578 (Freebuff measured 0.80 on its own label) is the padding
edge: the browser clips at the padding box, so the last 1.5 px the label includes are border, not text. The tighter rectangle is the honest one.

## Calibration (all 10 checks, 24 labels, 3 clean fixtures)

| Run | Precision | Recall | FP | Located | Strict | Mean IoU | Clean FP | Exit |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Baseline `e7958ea` | 0.538 | 0.467* | 6 | 6/15 | 1/15 | 0.339 | 0 | — |
| Combined | **1.000** | **1.000** | **0** | **24/24** | **17/24** | **0.698** | **0** | **0 (PASS)** |

\*Benchmark subset (15 text labels). The full 24-label calibration is the gate; all 12 sub-checks (scroll edge vs nested clip, collapsed/open
`<details>`, six SVG-paint rules) still pass.

## Nested clipping and long paragraphs (explicit cases)

- **Nested (browser, L24).** `#c5` (220 px, `overflow:hidden`) contains `#c5i` (600 px, `overflow:hidden`) containing a 559 px text run.
  The text fits the inner card, so the baseline — which compared it only with the nearest clipper — never reported it. The combined collector
  intersects the chain, records `clippedBy: "#c5"` and reports `{x:32, y:304, w:217, h:17}`: the visible fragment, IoU 1.000. A unit test
  (`nested clippers are intersected`) additionally proves the viewport is part of the chain.
- **Long paragraph (L23).** 36 lines at 10 px/14 px; only line 18 is illegible (1.6:1, 2.8 % of samples). The per-line verdict finds it and
  the band localiser reports `{x:40, y:279, w:493.1, h:11}`, IoU 0.998, with `measurement.line = 17`, `measurement.lines = 36`.
- **Painted-share (unit test).** A 720 px paragraph whose glyphs sit in every 12 px row is measured as painted; a coarse step returns 0.

## Runtime overhead (measured, not estimated)

Pure judgement, 40-line paragraph with one failing line, 30 runs after 3 warm-ups, baseline core loaded with `git show`:

| Run | ms per `judgeContrast` + `judgeClips` | Ratio |
|---|---:|---:|
| Baseline `e7958ea` | 0.294 | 1.0× |
| Combined | 1.948 | **6.6×** |

Absolute cost is ~2 ms for a forty-line element; a one-line element is a small fraction of that. The first measurement of the combined engine
was 4.7 ms (≈16×) because every sample recomputed the colour math over identical background pixels; memoising the contrast of a repeated
background colour brought it to 1.9 ms **without changing any measured value** (the calibration table is identical before and after).
Browser-side, one fixture costs 194–298 ms including page load, collection and two screenshots, dominated by Playwright, not by judgement.

## Verification actually run

| Command | Result |
|---|---|
| `node --test tests/qa-visual-localization.test.js` | **15/15 pass**, exit 0 (new independent suite: per-line verdicts, bands, dilution, painted share, fragments, nested chain, edge fallback, compatibility, strict scoring) |
| `node --test tests/qa-visual-core.test.js` | **22/22 pass**, exit 0 |
| `node --test "tests/*.test.js"` | **1427/1427 pass**, 0 fail, exit 0 (392 s) |
| `node tools/qa/visual-audit.js --calibrate` | **PASS**, exit 0 — precision 1, recall 1, 24/24 located, strict 17/24, mean IoU 0.698, 0 clean FP, 12/12 sub-checks |
| `node tools/qa/visual/localization-benchmark.js --baseline=e7958ea` | baseline report written (`QA/bench-visual-round2/localization-before.json`) |
| `node tools/qa/visual/localization-benchmark.js --timing` | combined report + timing written (`…-after.json`) |
| `node tools/qa/visual-audit.js --game --scenarios=office,decision` | **8/8 views, coverage complete, exit 0** — 0 high, 0 medium, 2 low pre-existing advisories (`contrast.comfort` 6.18:1 on a party badge; `target.small` 45×21 on a "Hide" button) |
| Rendered fixture review | `QA/bench-visual-round2/localization-fixture.png` inspected: wide span cut at the card, paragraph cut after two lines, second line white-on-white, right half of a split line pale, nested clip cut at the **outer** card |

The game audit's two findings are in checks this change does not touch (`contrast.comfort`, `target.small`) and match the round-one Freebuff
run, so per-line judgement introduced no new high/medium game findings.

## Reproduction

```bash
export NODE_PATH='D:\Documents\Republic\Graphics-QA-Dependencies\node_modules'

# baseline detector from the accepted revision (nothing is checked out or written to it)
node tools/qa/visual/localization-benchmark.js \
  --baseline=e7958ea --out=qa-report/round2/localization-before.json

# combined engine, with the runtime comparison
node tools/qa/visual/localization-benchmark.js \
  --timing --out=qa-report/round2/localization-after.json

node tools/qa/visual-audit.js --calibrate
node --test tests/qa-visual-localization.test.js
node --test tests/qa-visual-core.test.js
node --test "tests/*.test.js"
node tools/qa/visual-audit.js --game --scenarios=office,decision
```

Each report records the revision, the source (`git <sha>` or working tree), every per-label matched/centre/strict/IoU row, per-check
aggregates and the timing block, so a reviewer can re-run either side and compare like for like.

## Changed files

Modified: `tools/qa/visual/core.js` (+216/−?), `tools/qa/visual/collect.js` (+30), `tools/qa/visual/vision.js` (+10), `tools/qa/visual-audit.js`
(+9), `tools/qa/visual/fixtures/labels.json` (24 labels, 7 fixtures, 3 clean), `tools/qa/visual/fixtures/{defects,clean}.html` (one-line `#d11`
label), `docs/VISUAL-QA.md`, `DEVELOPMENT.md`.

New: `tools/qa/visual/localization-benchmark.js`, `tests/qa-visual-localization.test.js`, `tools/qa/visual/fixtures/localisation.html`,
`…/localization.html`, `…/localization-clean.html`, `…/dilution.html`, `…/dilution-clean.html`, `BENCHMARK-RESULTS.md`,
`QA/bench-visual-round2/{localization-before.json,localization-after.json,localization-fixture.png}`.

## Remaining limitations

1. **The fixtures have authors, not reviewers.** L16–L24 and the three clean controls were written from CSS construction (never from detector
   output) but by the lanes that wrote the detectors. They prove these cases work and that the tests can fail; they are not a blind holdout.
2. **IoU is harsh on tight rectangles.** A correct failing line is a small part of a larger labelled region (L15 is 0.059 by construction).
   Centre-localisation, strict count and per-label rows are reported next to it so "found?" and "pointed at the right place?" are not conflated.
3. **One rectangle per finding.** Two damaged spans far apart on one line are reported as their union (the segments are in
   `measurement.segments`). Splitting into several findings was not done.
4. **Bands are ~16 px wide** (about one or two words). Per-glyph splitting is possible but multiplies sampling on long paragraphs.
5. **Line grouping is geometric and assumes horizontal lines.** RTL text is grouped by the same vertical-overlap rule but has no dedicated
   fixture; vertical writing modes and transformed text are not covered.
6. **Pixel judgement is at device scale 1.** Hover/press states are not compared, and sticky headers that cover a control only mid-scroll are
   not modelled — all pre-existing limits.
7. **Only the two text checks are benchmarked.** The other eight checks are covered by the 24-label calibration and the full suite.
8. **Runtime.** The per-line engine costs ~6.6× the baseline on a synthetic forty-line element (~1.9 ms absolute). On a one-line element the
   difference is negligible; on a page of many long paragraphs it is the price of finding defects the aggregate cannot see.

Nothing was pushed to a shared branch, merged or force-pushed. Acceptance of this candidate remains an independent decision.
