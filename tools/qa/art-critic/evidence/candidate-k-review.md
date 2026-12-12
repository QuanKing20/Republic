# Direction K: independent critic review

Captured from `baf7caddb41b6659f4141e194957b7fb43497d9d` with the critic's frozen rubric. The producer's
`report.md` and `evidence.json` are not used as evidence. No owner verdict exists.

## Verdict

| case | decision | acceptance | screening | failed criteria |
| --- | --- | --- | --- | --- |
| K, 1440x900, state A | **accept** | eligible | clear | none |
| K, 1920x1080, state A | **accept** | eligible | clear | none |
| K, 1440x900, state B | **accept** | eligible | clear | none |

Measured in the critic's own capture:

- **Decisions:** 3 expected rows, 3 rendered. All 6 options carry the model label; body and "why" text are present.
  No missing row, stale row, renamed option or hidden context. The scoped full-text check passes for every title,
  body and why, not just a prefix.
- **Reach:** 17 controls in state A and 16 in state B; 0 covered at the true centre or at maximum scroll. The shell
  scrolls (1,885px content in an 829px column). Ancestor hits no longer count as clear.
- **Material:** the sheet covers 0.85 of the view at 1440 and has a 0.87 luminance jump to the shell, but a visible
  edge frames it; the surface criterion passes. The 1440 sheet is inset on a dark mat.
- **Type:** 14px measured body, 40px display, 5 steps. No reading-size failure.
- **Structure:** 12 component types, 1 loud block, no repeated block, generic score 0.00 (no dashboard grid detected).
- **Art:** one portrait in the whole document; no duplicate subject.
- **State B:** 0 decisions, 0 missing rows, 16 reachable controls, budget ledger and department review present.

## Visual reading

I viewed the 1440 and 1920 captures and the empty-decision state. The framed sheet, painted office plate and dark
mat resolve the earlier pasted-page look. The decision column leads with the title and body, then the options; the
cabinet is a ruled roster with portraits and performance figures, not seven identical plates. State B reads as a
working brief because the budget table and department review occupy the left column.

The main remaining presentation risk is height: at 1440 the third matter starts under the fixed footer in the first
viewport. The shell scrolls and every control is reachable, so this is not a gate failure, but a reader must scroll
to see the third decision. That is a deliberate cost of restoring full context.

Beyond the thresholds, four things are weaker than the headline first impression:

- The summary band repeats itself: "3 decisions" and "3 awaiting", then "1/7 confirmed" and "1 of 7 confirmed".
  The duplication costs attention and makes the small counters decorative.
- The cream sheet is the dominant material. It is framed and coherent, but the lower half is a large uninterrupted
  cream field; the dark institutional shell becomes a border. The owner's "not sure about that white background" is
  a fair material question, not a rejection.
- At 1440 the cabinet rail and the third matter are both cut by the footer. Scrolling works, but the first view does
  not show the full cabinet or the third decision.
- The two nomination buttons have equal weight. That is defensible for a real choice, but the longer first label
  reads as the primary action by width alone.

These are design criticism, not new gates. The frozen rubric does not capture them, and I do not turn the owner's
uncertainty into a preference.

## What this does not prove

- It is not an owner approval or an independent human review.
- It is a prototype injected into the real build; production integration is separate.
- One seed, one office, two states. Other vacancies, orders and court states are not exercised.
- The producer's click-dispatch and production-parity checks are not repeated here; this review covers the critic's
  rendered evidence, not every producer contract.
