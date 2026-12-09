# ART-CRITIC-VALIDITY-DEC9 — continuation checkpoint

Compact state for the next session. Read this before opening a new branch.

## Published state

- Branch `freebuff/art-critic-pilot`; PR [#184](https://github.com/QuanKing20/Republic/pull/184), **DO NOT MERGE**.
- Started from `ad1d14e`. Scope: `tools/qa/art-critic/`, `tests/art-critic.test.js`, `tests/decision-audit.test.js`,
  `tests/layout-audit.test.js`.
- No merge, spending, mobile work or owner preference.

## What is done

1. **News false rejection investigated.** The old `generic` score was 1.00 and `components` 2 because bare
   `<article>`/`<section>` columns were counted as dashboard cards and the component inventory ignored newspaper
   structure. `layout-audit.js` excludes editorial tags from the grid test and counts content components. News now:
   generic **0.00**, 0 grid cards, narrative true, 4 components, 11 articles. No threshold changed.
2. **Courts focal-repair false rejection investigated.** The old `hierarchy` failure was a capture bug: the repair
   screenshot and type sample were taken after a reach probe left the shell at maximum scroll. `resetScroll()` now
   runs before every screenshot and measure. The repaired page now samples its 36px heading and 4 type steps.
3. **Reach false pass fixed.** A hit on an ancestor overlay no longer counts; only the element or its descendant
   counts. The hit point is the true centre, not a clamped point. Tests cover the ancestor case.
4. **Summary control fixed.** `summary` is inventoried as a visible control; content inside a closed `<details>` is
   still skipped. Office reports 32 controls.
5. **Scoped full decision text fixed.** The capture finds the row that contains all option buttons and records its
   text. The audit checks the full title, body and why in that scope, not the first 60 characters against the page.
   Tests cover a duplicate elsewhere, a truncated body and a hidden title.
6. **Functional eligibility is separate from aesthetic preference.** `evaluate()` returns
   `functionalEligibility` and `aestheticReview`, plus the combined screening `decision`. A functional but ugly
   screen can be `eligible` with `aestheticReview.status = fail`; it is not called an owner acceptance.
7. **Recalibrated benchmark.** 27 cases: defects **0/10**, strong **6/6**, repairs **10/10**; no-evidence control
   abstains. The two changed cases are the investigated false rejections. Negative control: News shell with a
   generic grid is still **reject** (`generic`, `density`, `variety`).
8. **Held-out/comparison captures.** Office 1440/1920: **accept**, 7 decisions, 32 controls, 0 obscured, all scoped
   text passes. K 1440/1920/state B: **accept**, 17/17/16 controls, 0 obscured, all scoped text passes.
9. **Tests.** `node --test tests/art-critic.test.js tests/decision-audit.test.js tests/layout-audit.test.js` ->
   **48/48 pass**.

## Visual criticism

- **News:** strong newspaper identity, but the first viewport is chrome-heavy (section header, two tab rows, wire
  ticker), the lead body is below the footer, and the 11px labels are close to decorative. The lead headline and
  masthead hierarchy are good. Recommendation: merge tabs, shorten the section header, or move the ticker behind a
  disclosure.
- **Courts repair:** coherent judicial record; the right rail ends above the justice grid, leaving a quiet
  lower-right area. Minor balance note, not a gate failure.
- **K:** coherent framed-sheet identity and strong type. The cream sheet dominates, the counters duplicate facts
  ("3 decisions"/"3 awaiting", "1/7"/"1 of 7"), and at 1440 the third matter and cabinet bottom sit under the footer
  but remain scrollable. The two nomination buttons have equal weight. Owner uncertainty about the white background
  is not a rejection.

## Direction K and Lane 1

K remains at `baf7cad`; the blind critic accepts all three states. No Lane 1 material/darker alternative was
published at the time of this capture; there is no new material branch or PR. Do not invent one. When it appears,
capture it with the same frozen critic and compare it blind to the owner's positive K ranking.

## Verification

- `node --test tests/art-critic.test.js tests/decision-audit.test.js tests/layout-audit.test.js` -> 48/48.
- `node tools/qa/art-critic/dom-evidence.js` -> 26 cases, 0 errors; `calibrate.js` -> 0/10, 6/6, 10/10.
- `node tools/qa/art-critic/heldout-office.js` -> 2 cases, 0 errors, both accept, 32 controls.
- `node tools/qa/art-critic/candidate-k-evidence.js --game=<K worktree> --publish` -> 3 cases, 0 errors, all accept.
- `node tools/qa/art-critic/validity-controls.js` -> clean News accept; News + generic grid reject.
- Evidence: `evidence/validity-dec9.md`, `evidence/validity-controls.json`, `evidence/benchmark.*`,
  `evidence/heldout-office.*`, `evidence/candidate-k.*`.

## Lessons

- A newspaper is not a dashboard. Exclude editorial tags from card-grid counts and count article/aside/p as content.
- Reset scroll before every screenshot and every viewport sample. A reach probe can leave the shell at the bottom.
- A hit on an ancestor is an overlay, not a click on the control. Test the true centre and the descendant direction.
- Inventory `summary`; a summary is visible when its details is closed, but its children are not.
- Scope decision text to the row. A page-wide substring check is a false pass.
- Keep functional eligibility and aesthetic preference separate. Neither is an owner label.
- Report visual criticism that no threshold captures; do not turn it into a new gate without a separate decision.

## Next safe step

Publish this checkpoint, then review Lane 1's material alternative when it is available. Do not merge #184. Do not
change the remaining artistic thresholds without a separate, independent validation set.
