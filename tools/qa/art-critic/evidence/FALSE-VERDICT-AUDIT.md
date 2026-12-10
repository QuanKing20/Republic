# False approvals and false rejections

Revision evidence already in the tree. No threshold moved and no verdict changed; this orders the weakest
decisions first. A thin margin is a reason to look, not a defect.

- thin pass = accepted with a measured criterion within 0.1 of its limit; thin fail = rejected or revised on a subjective criterion within 0.1 past its limit.

## By source

| source | cases | accept | revise | reject | abstain | thin accept | thin fail |
|---|---|---|---|---|---|---|---|
| calibration | 26 | 16 | 6 | 4 | 0 | 3 | 0 |
| heldout-1 | 14 | 8 | 3 | 3 | 0 | 1 | 0 |
| archive-executive | 14 | 13 | 1 | 0 | 0 | 2 | 0 |

## Accepted screens closest to a limit

| case | source | criterion | value | threshold | margin | measured criteria |
|---|---|---|---|---|---|---|
| justice-generic-repaired | calibration | variety | 3 | >= 3 component types | 0 | 11 |
| courts-generic-repaired | calibration | variety | 3 | >= 3 component types | 0 | 11 |
| news-clean | calibration | focal | 2 | <= 2 competing focal blocks | 0 | 12 |
| news-clean | heldout-1 | focal | 2 | <= 2 competing focal blocks | 0 | 12 |
| executive-D | archive-executive | focal | 2 | <= 2 competing focal blocks | 0 | 12 |
| executive-H | archive-executive | hierarchy | 1.71 | >= 1.6x heading, 3-9 steps | 0.069 | 12 |

## Rejected or revised screens closest to a limit

| case | source | decision | criterion | value | threshold | margin |
|---|---|---|---|---|---|---|
| none | - | - | - | - | - | - |

## Counterfactual: would a stricter rule reject them?

| policy | accepted now | would flip | repair | catalog design | mutation |
|---|---|---|---|---|---|
| margin > 0 | 37 | 5 | 2 | 3 | 0 |
| margin >= 0.10 | 37 | 6 | 2 | 4 | 0 |

A policy that demands a positive margin would reject designs that already exist in the catalog. Those are
false rejections, not repairs: the catalog screens are the reference, and a critic that fails them is too strict.

## Diversity among accepted screens

| criterion | measured | min | median | max | distinct values |
|---|---|---|---|---|---|
| variety | 37 | 3 | 9 | 25 | 12 |
| hierarchy | 37 | 1.71 | 2.88 | 4.74 | 16 |
| density | 37 | 0.73 | 1.12 | 1.85 | 22 |
| generic | 37 | 0 | 0 | 0.21 | 2 |
| contrast | 37 | 6.06 | 10.83 | 12.15 | 18 |

A wide range with many distinct values means accepted designs are not one template. A zero range would mean
the critic rewards a single visual language.


## What this measured

- A thin pass and a thin fail are both counted; neither is repaired by moving a threshold.
- A screen rejected only by subjective criteria within the band is a candidate false rejection and is listed.
- A functional (hard) failure is never a thin fail: the hard gates are objective.
