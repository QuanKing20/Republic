# Independent critique of the Executive archive (2026-12-10)

Candidate: Lane 1 quality-diversity archive, directions A, B, C, D, E, F, G, H, I, J, K, L, L2, LO at `Art-Director-L1-8cb41169`.
Each direction was drawn by the producer's own prototype into `main.view` in a read-only checkout, then measured by
the critic's own DOM code (`dom-evidence.measure`) and judged by the frozen rubric. No threshold was changed after
these designs were seen, and nothing in the producer's worktree was written.

Viewport 1440x900, seed 21, 6 quarters, one state restored before every draw.
Stylesheets injected before every draw: executive-l.css, executive-l2.css, executive.css. A missing one renders a direction unstyled.

## Decisions

| direction | decision | score | failed criteria | type |
| --- | --- | --- | --- | --- |
| A | accept | 1.00 | - | 13px body / 30px head |
| B | accept | 1.00 | - | 13.5px body / 40px head |
| C | accept | 1.00 | - | 12.5px body / 24px head |
| D | accept | 1.00 | - | 13.5px body / 64px head |
| E | accept | 1.00 | - | 12.5px body / 26px head |
| F | accept | 1.00 | - | 12.5px body / 34px head |
| G | revise | 0.83 | hierarchy | 13px body / 15px head |
| H | accept | 1.00 | - | 14px body / 24px head |
| I | accept | 1.00 | - | 12.5px body / 34px head |
| J | accept | 1.00 | - | 13.5px body / 34px head |
| K | accept | 1.00 | - | 14px body / 40px head |
| L | accept | 1.00 | - | 14px body / 40px head |
| L2 | accept | 1.00 | - | 14px body / 40px head |
| LO | accept | 1.00 | - | 13px body / 34px head |

13 accept, 1 revise, 0 reject, 0 abstain, out of 14 directions. Page errors: 0.

## Criticism

### G - revise

- **hierarchy** (1.15 against >= 1.6x heading, 3-9 steps): Headings and body are nearly the same size (1.15x); nothing leads the eye.
  - Action: Use one clear step: body 16px, section 20px, page 30-34px; keep 3-5 sizes in total.

## What this run does not show

- One state (Ohio, Democrat, six quarters) and one desktop width. The archive's cells are compositions, not careers.
- The directions are the producer's prototypes, not the shipped Executive tab; the opt-in adapter and the owner's
  preferences are outside this review.
- `measure` declares the decision surface not applicable for these compositions. Their own controls are checked for
  reach, not for whether they move the simulation.
- Stored archive fields are never used as a verdict. The pack's own `lowContrastTotal`, structure and functional
  flags were not read as evidence.
