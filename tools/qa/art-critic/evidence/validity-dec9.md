# ART-CRITIC-VALIDITY-DEC9 receipt

Started from `ad1d14e`. No merge, spending, mobile work or owner preference invented. The catalog labels are
provisional; "strong" means an existing catalog screen, not an owner approval.

## 1. `news-clean` false rejection

### What the old capture said

`news-clean` was rejected for `generic` and `variety`.

| field | old value |
| --- | --- |
| generic score | 1.00 |
| components | 2 |
| blocks | 12 |
| body / heading | 14px / 54px |
| type steps | 7 |
| controls | 6 |

The screenshot is a newspaper front page: a section header, two tab rows, a wire ticker, then a large newspaper
masthead and article columns. It does not read as a dashboard.

### Cause

`dom-evidence.js` counted every `<article>` and `<section>` as a dashboard card. The News page has one paper
`<section>` and eleven `<article>` stories; nine of the articles are 397px wide and tall enough to pass the grid test.
The component inventory counted only `.c`, `table`, `ul`, `img`, `svg`, `details` and `p`, so the paper's
`article`/`aside` structure counted as two components. The old generic formula saw nine equal cards and no long
paragraph, and returned 1.00.

### Correction

The new pure `layout-audit.js`:

- excludes `article`, `section`, `aside`, `header`, `nav` and `main` from the dashboard-grid test;
- treats two or more articles under two or more headings as narrative, alongside long paragraphs and portraits;
- counts content component types (`article`, `aside`, `figure`, `blockquote`, `form`, `details`, `table`, `ul`,
  `img`, `svg`, `.c`, `p`), not only dashboard cards.

No threshold moved. `generic` is still `< 0.70`; `variety` is still `>= 3`.

New News evidence: **generic 0.00, 0 grid cards, narrative true, 4 components, 11 articles, 3 headings**. It is
accepted. The negative control is the same News shell with the generic variant: **generic 1.00, 9 grid cards,
2 components, reject for generic/density/variety**. See `validity-controls.json`.

### Genuine visual criticism beyond thresholds

The newspaper identity is strong and specific: the masthead, edition line, lead headline, portrait and "MORE FROM
THIS EDITION" rail belong to this screen. The remaining weaknesses are editorial, not gate failures:

- The first viewport is chrome-heavy. The section header, two tab rows and the wire ticker consume about 380px before
  the paper starts; the lead story body is below the fixed footer. A reader must scroll before reading the lead.
- The wire ticker is five dense lines at 14px. It is legible, but it competes with the lead and is not grouped by
  actor or subject.
- The 11px section labels and edition metadata are close to decorative. They are not the reading text, but they are
  the smallest layer in an already dense page.
- The 54px masthead and 48px lead headline are good; the hierarchy is not flat. The issue is vertical priority, not
  type scale.

A next iteration could merge the two tab rows, shorten the section header, or move the ticker behind a disclosure so
the lead story starts inside the first viewport. That is a design recommendation, not a new pass/fail rule.

## 2. `courts-focal-repaired` false rejection

### What the old capture said

The repaired control was rejected for `hierarchy`: `typeSizes` were only `[12.5, 16]`, so the scale had two steps.
The old screenshot starts in the middle of the justice cards, not at the page header.

### Cause

The capture took the defect screenshot and **then** `measure()` scrolled every control to hit-test it, ending at the
maximum shell scroll. `measure()` reset the scrollers at the end, but the repair screenshot was taken before that
reset. The repaired image and its first-viewport type sample therefore started in the middle of the page. The 36px
"U.S. Supreme Court" heading was outside the sampled viewport, leaving only 12.5px and 16px text.

This was an evidence bug, not a design defect. The clean Courts screen and the repaired control use the same top
layout.

### Correction

`resetScroll(page)` now runs before every screenshot and at the start of every measure. It sets the window and every
scrollable element to the top and waits two frames plus 60ms.

New repaired evidence: `typeSizes [11, 12, 12.5, 14, 16, 36]`, 4 steps, 36px heading, 12.5px body, **accept**. The
repaired screenshot now matches the clean top. No criterion changed.

### Genuine visual criticism

The repaired page is coherent: a dark judicial record with a strong heading, a clear Federal/Ohio switch, the
philosophy panel and the docket. The right rail ends above the justice grid, leaving a quiet lower-right area; the
column-height gap is inside the advisory limit. This is a minor balance note, not a rejection. The page has no
decision surface; it is a record, and the critic correctly declares actions not-applicable.

## 3. Capture weaknesses fixed

- **Ancestor hit false pass:** reach now accepts only `hit === control` or a hit inside the control. A hit on an
  ancestor overlay no longer passes. The test uses a fake ancestor that contains both the wrapper and the control.
- **Clamped centre false pass:** the hit point is the true centre; a centre outside the viewport is not clear.
- **Summary controls:** `summary` is now inventoried. A summary is visible when its own details is closed; only its
  children are hidden. Office now reports 32 controls, not 31.
- **Scoped full decision text:** the capture records the decision row that contains all of its option buttons. The
  audit checks the full title, body and why text inside that row, not the first 60 characters against the whole page.
  A duplicate elsewhere on the page cannot hide missing context. Tests cover an omitted body, a truncated body and a
  hidden title.
- **Top-of-page reset:** fixed the Courts repair sampling error above.

## 4. Functional eligibility is separate from aesthetic preference

`evaluate()` now returns three separate results:

- `functionalEligibility`: `eligible`, `blocked` or `rejected` from the hard gates only.
- `aestheticReview`: `pass`, `fail` or `unmeasured`, with score, findings and `ownerPreference: false`.
- `decision`: the combined screening opinion, not an owner label.

A functional but visually rejected screen now has `acceptance.status = eligible` and
`aestheticReview.status = fail`. A broken but attractive screen is `rejected` for function. This removes the old
conflation where an aesthetic failure changed the word "eligible".

## 5. Validation

### Benchmark, 27 cases

| set | before | after |
| --- | --- | --- |
| controlled defects accepted | 0/10 | **0/10** |
| strong screens accepted | 5/6 | **6/6** |
| repairs accepted | 9/10 | **10/10** |

The two changed cases are exactly the two investigated false rejections. No defect became accepted. The generic
controlled defects remain rejected.

### Held-out / comparison captures

- Office 1440 and 1920: **accept**, 7 decisions, 32 visible controls, 0 obscured; all 7 actions have scoped full text.
- K 1440, 1920 and post-decision 1440: **accept**, 3/3/0 decisions, 17/17/16 controls, 0 obscured; all 3 decisions
  have scoped full text.
- News negative control: **reject** with generic 1.00, 9 grid cards, 2 components.

### Tests

`node --test tests/art-critic.test.js tests/decision-audit.test.js tests/layout-audit.test.js` -> **48/48 pass**.

## 6. Direction K visual review

K remains the latest available Executive direction. The blind critic capture accepts all three states. Beyond the
numbers:

- The framed cream sheet on the dark mat is a coherent material idea. The painted office banner carries the
  institutional identity and the type is strong. This is not a generic dashboard.
- The cream sheet is still the dominant material. The owner said "not sure about that white background" and also
  "still looks great". That is **uncertainty**, not a rejection. I did not turn it into a preference.
- The summary row is redundant: "3 decisions / 3 awaiting" and "1/7 confirmed / 1 of 7 confirmed" state the same
  facts twice. The counters are small and useful, but the duplication costs attention.
- At 1440 the third matter and the bottom of the cabinet rail sit under the fixed footer. The shell scrolls and every
  control is reachable. This is a vertical-priority cost, not a gate failure.
- The two nomination buttons have equal weight. That is defensible for a genuine choice, but the longer first option
  reads as the primary action by width alone.

The visual identity is clearly stronger than Candidate J. The remaining work is prioritization and material balance,
not a wholesale replacement.

## 7. Lane 1 alternative

No Lane 1 material/darker alternative was published at the time of this capture. The only Executive commit on the
remote remains K at `baf7cadd`; there is no new material branch or PR. I did not invent or evaluate a design that was
not supplied. The K comparison above is retained. When the alternative appears, capture it with the same frozen
critic and compare it blind to the owner's positive K ranking.

## Limits

- The two changed cases are now investigated, so they are no longer held out. Office and K are the independent
  comparison captures; neither was used to choose the News layout rule.
- The News negative control is a controlled mutation, not a real newspaper rejection.
- The benchmark is still six screens and ten synthetic defects. It does not prove generalisation to unseen families.
- The critic checks rendered evidence. It does not prove production integration, keyboard operation or owner
  acceptance.
- Qwen and DINO were not rerun after the capture corrections. Their summaries in `benchmark.json` are preserved from
  the prior run and are advisory only.
