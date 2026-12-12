# Independent critique of the Executive archive (2026-12-10)

Candidate: Lane 1 quality-diversity archive at `8cb41169fa3bb423eb9b19ce9fc25141bdf724cd`, fourteen Executive
directions (`A`-`L`, `L2`, `LO`). The checkout was a detached worktree; nothing in it was written.

## Method

Each direction was drawn by the producer's own prototype into `main.view` from one restored state (Ohio, Democrat,
seed 21, six quarters), at 1440x900, with every Executive prototype stylesheet injected:

```
node tools/qa/art-critic/archive-capture.js --app=D:/Documents/Republic/Art-Director-L1-8cb41169 --screen=Executive
```

The critic measured the DOM with its own code (`dom-evidence.measure`), not with the producer's probes, and judged
with the rubric that was frozen before these designs were seen. No threshold moved afterwards. Because the artifact
is a composition, the decision surface is declared not applicable; the directions' own controls are checked for
reach only.

## Result

**13 accept, 1 revise, 0 reject, 0 abstain, 0 page errors.**

| direction | decision | body / heading | contrast | failed criteria |
| --- | --- | --- | --- | --- |
| A | accept | 13 / 30px | 6.06:1 | - |
| B | accept | 13.5 / 40px | 11.80:1 | - |
| C | accept | 12.5 / 24px | 8.82:1 | - |
| D | accept | 13.5 / 64px | 8.59:1 | - |
| E | accept | 12.5 / 26px | 8.38:1 | - |
| F | accept | 12.5 / 34px | 8.87:1 | - |
| **G** | **revise** | 13 / 15px | 6.35:1 | **hierarchy 1.15x** |
| H | accept | 14 / 24px | 10.66:1 | - |
| I | accept | 12.5 / 34px | 12.15:1 | - |
| J | accept | 13.5 / 34px | 6.98:1 | - |
| K | accept | 14 / 40px | 7.05:1 | - |
| L | accept | 14 / 40px | 7.24:1 | - |
| L2 | accept | 14 / 40px | 8.40:1 | - |
| LO | accept | 13 / 34px | 6.52:1 | - |

The only criticism: **G** sets section headings at 15px over 13px body copy (1.15x). Action: one clear step — body
16px, section 20px, page 30-34px. The screen reads through its rules and weight, so the eye may accept it where the
ratio does not; that disagreement is recorded, not tuned away.

L2, which an independent review had already accepted, is accepted here without a special case (14px body, 40px
headings). That is the first real check that the critic does not reject an already-reviewed design.

## Three false verdicts found and fixed while reviewing

Each was a measurement defect, not a preference. Each is now fixed in the shared code, and the 27-case benchmark was
re-run to prove the fixes did not weaken defect detection.

1. **Wrong stylesheets.** With `executive.css` alone, L, L2 and LO render unstyled; the first run measured markup the
   producer never showed and flagged L/L2/LO for a 1.5x type step. The runner now injects every Executive stylesheet
   (`executive-l.css`, `executive-l2.css`, `executive.css`). After the fix the same designs measure 40px headings.
2. **Translucent background read as the background.** Candidate E puts text on `rgba(255,255,255,.035)` over a dark
   panel. The first run scored 1.11:1 and rejected it. The effective background is now composited through the ancestor
   stack to the first opaque layer; E measures 8.38:1 and is accepted.
3. **A declared line clamp counted as a clipped panel.** L2's queue title uses `-webkit-line-clamp: 2`; the clip gate
   read the 51px/34px box as hidden content and rejected it. A declared clamp is a typographic truncation, not a
   panel hiding its record, and is now excluded from the hard gate. It is still a real weakness — the full title is
   not available to a mouse user, only in the two visible lines — and is named here instead of scored.

Regression after the fixes: the 27-case benchmark still gives **0 of 10** controlled defects accepted (6 revise,
4 reject), **6 of 6** existing catalog screens accepted, **10 of 10** repairs accepted. The fixes removed three false
criticisms and changed nothing about defect detection.

## What the stored archive alone can support

`archive-adapter.js` reads Lane 1's own packs and joins them to the critic's captures. With no captures it refuses:

| pack | directions | judged | abstain |
| --- | --- | --- | --- |
| Courts (local flat pack) | 6 | 0 | 6 |
| Justice (local flat pack) | 6 | 0 | 6 |

The pack's `lowContrastTotal` is the producer's own measurement, and its structure and functional flags are not
independent verdicts, so the adapter never turns them into a decision. For every direction it names the fields the
archive would have to keep: viewport scroll width, clipped-region box heights, visible and broken image counts,
resolved body contrast, rendered text characters, decision rows with option counts, control reach at centre and
resolved font sizes. That list is the contract the archive needs before a stored pack can be judged without a capture.

## Limits

- One state and one desktop width; the archive's cells are compositions, not careers.
- These are the producer's prototypes, not the shipped Executive tab. The opt-in adapter, owner preferences and the
  archive's owner-evidence fitness are outside this review; no owner label is read or written.
- No interaction truth on the directions' own controls beyond reach (is the control hittable at its centre).
- 13 approvals of designs the producer already vetted is not a false-approval rate: there is no independent ground
  truth for them beyond the earlier L2 review and the one revise.
