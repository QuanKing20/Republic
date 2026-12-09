# Objective visual QA and the vision-model contract

Status: working implementation, measured on labelled fixtures and on exact revisions of the game (see "Evidence" below). Owner: claude-qa. Consumer of the evidence: Freebuff's visual critique (#65).

## Principle (owner decision, Dec 7)

1. **Measurements find defects on their own.** Nothing here waits for an AI to confirm a covered button, a 1.6:1 caption or a repeated title. Each finding is already actionable: selector, measured value, threshold, crop, source location, regression assertion.
2. **A vision model answers targeted questions about supplied candidates** and must classify every one as `confirmed`, `contradicted` or `uncertain`, citing the exact evidence ids it was given. Leaving a candidate out is an error.
3. **A model's open-ended criticism is for subjective matters only**: consistency of visual language, art direction, information architecture, what the main action is. It is recorded as opinion and never gates anything.
4. **An empty, malformed, truncated or partial answer is `no-decision`.** It is never evidence that a screen is acceptable. A model cannot close a finding, dismiss a measured defect or approve a screen; a disagreement goes to a person.
5. **Nothing here installs a dependency, calls a model or costs money.** It uses the Playwright already in use, plus Node. (axe-core is not needed for these measurements; see "Relation to axe".)

The two-model screening pipeline is **not deployed** and nothing here enables it. `vision.js` only defines how any future model answer is checked and scored.

## Run it

```bash
node tools/qa/visual-audit.js --calibrate
```
Runs the labelled fixtures (`tools/qa/visual/fixtures/`): 24 independently labelled defects and three clean fixtures. Exit 1 unless precision = 1, recall = 1, every hit is localised, strict localisation (IoU >= 0.5) reaches the recorded baseline of 17, and the clean fixtures have zero findings. Writes `qa-report/visual/calibration.json`.

```bash
node tools/qa/visual-audit.js --game [--root=DIR] [--scenarios=decision,elections] [--revision=SHA] [--out=DIR]
```
Real game, pinned seeds, each scenario in four views: `initial`, `end-of-page`, `zoom200` (720 x 450, the layout a 200 % browser zoom gives a 1440 x 900 window) and `text200` (root font size doubled). `--root` audits another checkout (for example a worktree at an exact revision) with this tool. Writes `visual-findings.json`, `inspection-pack.json`, `screens/` and `crops/` under `qa-report/visual/` (git-ignored). Exit 1 while any finding at `medium` or above is open, an item is waiting for human review, or coverage is incomplete.

```bash
node tools/qa/visual-audit.js --recheck=visual-findings.json     # re-run the scenarios of a findings file and say which assertions now hold
node tools/qa/visual-audit.js --pack=visual-findings.json         # (re)write the inspection pack for a model
node tools/qa/visual-audit.js --validate-answer=pack.json,answer.json   # hold a model answer to the pack
```

Unit tests of every rule, with no browser: `node --test tests/qa-visual-core.test.js`.

## Dec 7 Windows comparison

Using the complete deterministic audit from `d5bbdab`, Chromium reproduced all 14 labelled fixture defects, localized all 14, and recorded zero clean-fixture false positives (mean IoU 0.701). The same audit and fixtures covered all 44 desktop views at `a3e304c` and `05aa01d`. Counts moved from 158 to 131 findings, from 10 to 0 high, and from 14 to 0 medium. AA text failures fell from 13 to 0 and clipped-text failures from 11 to 0. Next-event truncation remained advisory in 11 views. The strict audit still returned 1 because 101 cases require review of unpainted text. The existing career-interface job runs calibration before its visual atlas, and the real-game command retains its strict exit code.

## What is measured

| Check id | What | Floor |
|---|---|---|
| `contrast.text` | contrast of the glyph colour (with its alpha and every ancestor opacity) against **the real pixels behind the text**: a screenshot with all glyphs made transparent is sampled under the line boxes, so gradients, translucent layers, pseudo-elements and artwork are handled by construction; the 5th-percentile pixel is judged and the worst is reported. The **line** is the unit of judgement and of localisation: each line is sampled on its own budget, so one illegible line of a long paragraph is found even when the element's percentile passes, and a failing line is narrowed to its failing 16 px bands (the failing span of a gradient), never widened | 4.5:1 text, 3:1 large (>= 24 px, or >= 18.66 px bold), WCAG 2.2 1.4.3 |
| `contrast.comfort` | the same measurement against the Republic reading-comfort target for normal-size core text | 7:1, advisory (`low`) |
| `contrast.unresolved` (review) | text whose colour cannot be judged from pixels: blend modes, filters, `background-clip:text`, SVG text painted with a fill or stroke that is **not a solid colour**, or glyphs that are not painted in this view | needs a person; never a pass |
| `occlusion.hit-test` | a 7 x 5 grid (35 points, outer ring 2 px inside every edge and corner) inside the visible part of every control, `elementFromPoint`; then **reachability**: whether any scroll position a person can reach (page scroll, scrollable ancestors, `scrollIntoView`; containers with `overflow: hidden` do not count) brings it clear | blocker when trapped (no position clears it); for scenario-declared critical controls `high` (half hidden) or `medium` (hidden at first view); `low` otherwise |
| `occlusion.edge-strip` | a whole edge row or column of that grid is covered while the rest is clear (a 6 px bar over the bottom of a button leaves exactly 80 % reaching it, so the share test alone passes it) | any covered side |
| `occlusion.label` | probe points along the control's own words: part of the label is hidden behind a badge, bar or panel although most of the button is clear (>= 3 points on the words; any covered point reports) | 0 covered |
| `occlusion.cut-off` | control cut by the window edge or a clipping container with no scroll position that shows it | 98 % visible |
| `occlusion.click` | Playwright `click({trial:true})` actionability for controls the hit test doubts: the real "intercepts pointer events" answer | blocker |
| `clip.text` / `clip.truncated` | glyph boxes versus the **intersection of every clipping ancestor** and the viewport (`overflow`, line clamp, ellipsis); the reported region is the visible fragment of the lines the chain cuts, or the text that still reads when the cut falls between lines, or a 2-4 px band at the cut edge when the element is wholly hidden. An ellipsis with the full text in `title`/`aria-label` is accepted | 1.5 px tolerance |
| `clip.page-overflow` | the page can scroll sideways | 2 px |
| `focus.indicator` / `focus.obscured` | real Tab order (up to 40 stops): pixels of the control and its surroundings focused versus blurred; a ring below 3:1 against the unfocused state, or a control covered or outside the window after focus | WCAG 2.2 2.4.7, 1.4.11, 2.4.11 |
| `state.indistinct` / `state.colour-only` / `state.disabled-indistinct` | selected versus unselected (and disabled versus enabled) siblings: background, ink (luminance ratio and CIE76 colour difference, so hue counts), weight, underline, border, outline, shadow, opacity | colour-only is advisory |
| `heading.duplicate` | the same title twice in one section within 900 px (headings, titled bold lines) | `medium` under 400 px |
| `section.empty` | a heading with no text, control, image or explanation under it, inside its own section | `medium` |
| `target.small` | pointer target under 24 px | advisory |
| `text.tiny` | text under 9 px that barely paints | advisory |

Text that another element fully covers is not judged for contrast (a person cannot see it); it is counted in `coverage` per view as `textBehindOtherContent`.

**SVG text is measured, not excused.** The hidden-glyph frame used for pixel sampling masks `fill` and `stroke` as well as CSS `color`, because SVG lettering is painted by `fill`; before that, map, seating-plan and chart labels stayed painted in the "no text" frame, so every one of them could only be reported as *not painted* — 231 of the 232 review samples on #160 were this single hole. The ink is the computed `fill` (the `stroke` when there is no fill), so an inherited CSS `color` can never stand in for a label drawn in another colour. An SVG label is judged at the size it paints, i.e. its font size times the viewBox scale: a 12.5-unit label in a 975-unit map drawn 410 px wide is 5 px of type, and the large-text rule (3:1) must not be granted to it because the stylesheet says 12.5 px. When a label carries an opaque halo (`paint-order:stroke`, a solid `stroke` at least 1 painted px wide), contrast is judged against the halo with `basis: "halo"` and the halo colour in the measurement: a halo is the colour each glyph is literally drawn inside, and it is what keeps a label legible where a state fill meets a border or the sea. Haloed or not, the rule is a background, not an exemption — dark ink inside a dark halo still fails, and the calibration fixture `L15` is an unhaloed SVG label at 1.1:1 that the detector must find. Every view records `contrastBasis {halo, glyph, box}` so a reader can see how its text was measured instead of trusting that it was.

Text and controls inside a closed `<details>` are not collected at **any** nesting depth (`--calibrate` checks both directions: a summary inside a collapsed card is not collected, the same summary in an open card is). A closed details hides its content with `content-visibility`, not `display:none`, so the boxes still report a rect and take part in hit tests; the last sample on #160, the collapsed card's `History (3 events)` summary, was collected one level too deep and could only come back as "not painted".

## Findings document (`republic.visual.findings/1`)

```
{ schema, revision, tool{name,version,thresholds}, environment{node,platform,browser,deviceScaleFactor},
  scenarios[{scenario,view,screenshot,texts,controls,textBehindOtherContent}],
  coverage{views,expected,complete,errors[]},
  findings[…], review[…], summary{total,bySeverity,byCheck} }
```
Every finding has:

| Field | Meaning |
|---|---|
| `id` | `check:` + hash of (check, scenario, view, selector); stable across runs |
| `check`, `severity` | severity is `blocker` > `high` > `medium` > `low`; `review` is for items only a person can settle |
| `scenario`, `state` | scenario id and the view: `{label, viewport, scroll, scale, scaleKind}` |
| `selector`, `text`, `rect` | CSS path (id-anchored where unique), visible text, viewport rectangle in CSS px |
| `measurement` | `{metric, value, unit, …}` the actual number (for contrast also `worst`, `fg`, `worstBackground`, `samples`) |
| `threshold` | `{op, value}` the number it had to meet; `standard` names the WCAG criterion or Republic target |
| `evidence` | `{screenshot, crop:{x,y,w,h}, cropFile}`: the view's PNG and a padded crop of the defect |
| `source` | `{css:[{file,line,selector,media,declares[]}], js:[{file,line,fn,token}], tokens[]}`: ranked candidates, never a verdict (static index of `src/*.css` and of class/id tokens in `src/*.js`, with the enclosing function) |
| `assertion` | `{scenario, state, check, selector, metric, op, value}`: holds when fixed; `--recheck` re-runs the scenario and reports which hold |
| `alsoIn` | other views of the same scenario where the same defect was seen (merged into one finding) |

`validateDocument()` (core.js) enforces the contract; an invalid document is refused (exit 3).

## Contract for the vision critique

Input: `inspection-pack.json` (`republic.visual.inspection-pack/1`)

```
{ schema, revision, count, instructions,
  candidates[{ id, check, selector, text, scenario, state, question, allowed:["confirmed","contradicted","uncertain"],
               evidence:[{id:"ev:…", kind:"crop", crop, file},{id:"ev:…", kind:"measurement", metric, value, threshold}] }],
  subjective[{id:"subj:1", question}] }
```
Output: `republic.visual.inspection-answer/1`

```
{ schema, pack:"<revision>", classifications:[{id, verdict, evidence:["ev:…"], note}], opinions:[{id:"subj:1", text}] }
```
Rules enforced by `validateAnswer()`:

* every candidate classified exactly once; omissions, duplicates and unknown ids are errors;
* every verdict cites at least one evidence id **supplied for that candidate**; invented or foreign ids are errors;
* `status`: `complete`, `partial` or `no-decision`. Empty, non-JSON, truncated, wrong-revision and zero-classification answers are `no-decision`;
* opinions count only for the subjective ids that were asked.

`reconcile()` never lets an answer dismiss a deterministic defect (a `contradicted` verdict on a measured defect becomes a disagreement for a person) and never closes a review item; `acceptance()` passes only with no open `medium`+ defect, every review item resolved by a person, and complete coverage.

`score(labels, predictions)` computes precision, recall, localisation (centre inside the label or IoU >= 0.3, mean IoU, a strict IoU >= 0.5 count and a `matched[]` list with both rectangles, so a coarse box cannot pass as a localisation) and false positives (reported on a clean fixture or unmatched) from independently written labels. The same function scores a deterministic run or a model answer, so the 4B/8B comparison can use it without new tooling. A vision step earns a role only when it beats the deterministic baseline on held-out labelled fixtures; until then it supplies subjective opinion only.

## Evidence

* **Calibration** (labelled fixtures, `--calibrate`): 24 defects (four legacy contrast failures; clipping; covered control; focus ring removed; focus lightened to 1.1:1; indistinct selected tab; duplicate title; empty section; control cut by the window edge; SVG label; and nine damage-granular cases: gradient tail, cut paragraph, second unreadable line, wide clipped span, tall clipped paragraph, half-split line, one illegible line of 36, nested clipping) and three clean fixtures: precision 1.0, recall 1.0, 24 of 24 located, strict 17 of 24 (mean IoU 0.698), 0 false positives on every clean fixture. Labels name the consequences of a defect (a covered button also fails a click and a focus check); these corroborate and are not counted as extra hits or false alarms.
* **Fault injection**: five detector faults injected into the calibration run (contrast bar removed, clip tolerance huge, focus-ratio bar removed, state detection off, contrast bar too strict) each fail it (the last by false positives on the clean twin); a sixth, the changed-pixel focus bar, survived the first fixture set because a removed ring also fails the ratio test, which is why the faint-focus fixture (L12) was added. Fourteen mutations of the unit-tested rules (thresholds, trapped versus escapable, end-of-page rule, model dismissal, omission, uncited verdict, review auto-resolution, corroboration, heading scope) are each caught by `tests/qa-visual-core.test.js`, except one equivalent mutant (an empty answer stays rejected by two other guards).
* **Real game**: see the dated measurement notes in #65. The tool found, on exact `9bb3025`, the footer-covered decision options, the pale-gold "1 slot" cost caption (1.63:1) and the repeated "Gathering signatures" title (source `src/storyui.js` `sxDecH`), and found the first two gone on Freebuff's later heads.
* **Limits**: the fixtures were written by the tool's author, so they are an independent label of *what was built*, not an independent reviewer. They prove the detectors work on known cases and can fail; they do not prove coverage of every defect class. The clean set is one fixture; add more as defects are found in the wild. Hue-sensitive and image-backed text are judged on pixels at 1x device scale only. Hover and press states are not yet compared. Reachability is computed by scroll positions; sticky headers that cover a control only mid-scroll are not modelled.

## Relation to axe-core

The pages' automated accessibility audit (`tools/qa/deep-graphics.js`, axe-core) remains the authority for semantics (names, roles, ARIA). axe reports colour contrast as `incomplete` (cannot determine) for gradients, images and overlapping content; those are exactly the cases this tool measures from pixels. Treat an axe `incomplete` as "review", never as a pass.


### Measurement corrections found by independent verification (a3e304c)

Re-measuring the seven contrast findings of the first run on `a3e304c` against the saved pixel crops showed three false-positive classes in this tool. All three are fixed and have a unit test and a clean-fixture case:

1. **Centre-only coverage of text.** A line half under the fixed quarter bar borrowed the bar's gold as its background. Coverage is now probed every ~6 px along every line box at three heights; the measured area is cut to the uncovered columns, and a line more than 25 % covered is counted as hidden in that view and measured where it is clear.
2. **Decorations inside the line box.** A badge ring or rule is the same pixels in the normal and the text-hidden screenshot, so it is not the background the glyphs are read against. Contrast is now taken on the pixels around painted glyphs (difference between the two screenshots, widened by 2 px); the whole line box is only the fallback for tiny or unpainted text. Findings record `basis`.
3. **Content scrolled under a fixed bar.** A line that touches a fixed or sticky bar in a scrolled view is deferred to the view where it is clear (it is still measured at rest).
