# The six approvals nearest a limit

`verdict-audit.js` lists every accepted screen whose nearest measured criterion sits within 10% of its limit. Six
entries came up across 54 cases. This file records what each one is and why the accept stands or does not.

| case | source | criterion | measured | limit | margin |
|---|---|---|---|---|---|
| justice-generic-repaired | calibration | variety | 3 component types | `>= 3` | 0 |
| courts-generic-repaired | calibration | variety | 3 component types | `>= 3` | 0 |
| news-clean | calibration | focal | 2 loud blocks | `<= 2` | 0 |
| news-clean | heldout-1 | focal | 2 loud blocks | `<= 2` | 0 |
| executive-D | archive-Executive | focal | 2 loud blocks | `<= 2` | 0 |
| executive-H | archive-Executive | hierarchy | 1.71x heading | `>= 1.6x` | 0.069 |

## What each one is

- **justice-generic-repaired and courts-generic-repaired.** These are the critic's own repairs of the controlled
  generic dashboard: the repair adds a lede, a note, a list and one accented card. That is exactly the action the
  critic asked for, and it lands on three component types. Accepting it is the improvement being measured, not a
  false approval. A stricter rule would make the critic's own advice insufficient.
- **news-clean (twice, two sources).** The Press edition has a lead story and one secondary story, both with large
  headings. Two competing focal blocks is an edited page with a second story, which is what a newspaper is. The
  screen contradicts nothing else: it passes contrast, clipping, density and variety.
- **executive-D.** An archive direction with two loud blocks: a letterhead and one order. Two, not three.
- **executive-H.** Heading 1.71x body. It passes the 1.6x floor by 0.11x. The floor exists to stop a flat page, and
  1.71 is not flat.

## What a stricter rule would do

`verdict-audit.js` replays two counterfactual policies on the same 54 cases:

| policy | accepted now | would flip | repair | catalog design | mutation |
|---|---|---|---|---|---|
| margin > 0 | 16 | 5 | 2 | 3 | 0 |
| margin >= 0.10 | 16 | 6 | 2 | 4 | 0 |

Both policies would reject designs that already ship in the catalog and repairs the critic itself recommended. No
controlled mutation is among the flips, so tightening the limits buys no extra defect detection and costs false
rejections. The thresholds stay where they are, and the margin is reported instead.

## Diversity among accepted screens

37 accepted screens, measured from their own findings:

| criterion | min | median | max | distinct values |
|---|---|---|---|---|
| component types | 3 | 9 | 25 | 12 |
| heading ratio | 1.71 | 2.88 | 4.74 | 16 |
| text density | 0.73 | 1.12 | 1.85 | 22 |
| body contrast | 6.06 | 10.83 | 12.15 | 18 |
| generic-dashboard score | 0 | 0 | 0.21 | 2 |

Accepted work spans a wide range on every measured dimension, so the critic is not rewarding one visual language.
Four criteria (`surface`, `balance`, `duplicate-art`, `type-size`) were abstained on most screens, not failed: a
missing measurement is not a defect, and the critic does not invent a constraint to look strict.

## Method note

The audit reads stored findings; it runs no model and moves no threshold. The margin is a fractional distance to the
nearer limit, so a range limit such as `0.35-8 chars / 1000px2` is measured against its nearer edge. The first
version divided by the band width and flagged every accepted screen; that defect was fixed before these numbers.
