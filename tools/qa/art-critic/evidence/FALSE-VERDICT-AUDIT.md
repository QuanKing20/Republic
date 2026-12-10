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

## What this measured

- A thin pass and a thin fail are both counted; neither is repaired by moving a threshold.
- A screen rejected only by subjective criteria within the band is a candidate false rejection and is listed.
- A functional (hard) failure is never a thin fail: the hard gates are objective.
