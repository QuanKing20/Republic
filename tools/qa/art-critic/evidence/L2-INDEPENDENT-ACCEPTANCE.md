# Independent L2 acceptance (2026-12-10)

Candidate: Executive L2, Lane 1 branch `freebuff/u1-u2-152`. Two exact revisions were measured read-only:
`d39c396090c6f2209382c2f87b0a1cfa9f64ed96` (the revision ChatGPT replayed) and
`8cb41169fa3bb423eb9b19ce9fc25141bdf724cd` (the latest terminal receipt, published 13:57Z). Nothing in either
worktree was edited.

## Why this runner is independent

The producer's `parity.js` clicks with `el.click()` and runs every interaction on one presidential seed. This runner
(`tools/qa/art-critic/l2-acceptance.js`) is separate code with separate predicates:

- real pointer events (`mouse.move` → `down` → `up`) at the control's measured centre;
- a decision resolved by keyboard only (Tab until the control has focus, then Enter);
- three roles built from three seeds (21, 7, 55), not one fixture;
- role authorization measured as a model delta at the correct government level;
- a save round trip after a real quarter, and a rendering purity check;
- its own visual measurements (contrast, reach, overflow, document surface, composition).

## Result at both revisions

| check | d39c3960 | 8cb41169 |
| --- | --- | --- |
| handler families acting under a real pointer | **15/15** | **15/15** |
| decision resolved by keyboard | pass (27 Tab presses) | pass (27) |
| role × seed authorizations correct | **9/9** | **9/9** |
| save round trip after a quarter | **5/5 identical** | **5/5 identical** |
| rendering changes the save or creates a person | no | no |
| unreachable controls at true centre | 0 of 63–67 per view | 0 |
| text below WCAG AA on a solid surface | **0** (696 gradient/image samples skipped and counted) | **0** (696) |
| horizontal overflow | 0 | 0 |
| page errors | 0 | 0 |
| rejects | **0** | **0** |

The three compositions are distinct: titles differ, the band caption differs, the President is one column and the
Governor is two at 1920, and the observer has no parchment and no executive handler. The observer's page states
"You are not in the executive branch."

Role authorization: a presidential order increments only federal orders; a governor's order increments only state
orders; the other level is unchanged in both cases. The observer offers 0 executive handlers and 0 documents.

`src/` and `index.html` are identical between the two revisions (`git diff --stat d39c3960 8cb41169 -- src/ index.html`
is empty), and no production file references the integration adapter. The adapter is opt-in and was not enabled here.

## Visual review (looked at, not inferred)

- **President 1440.** The dark band, the letterhead and the parchment memorandum read as one desk. The first
  decision is above the fold; the queue and desk register sit in a sticky rail. The register now wraps a long queue
  title over two lines instead of cutting it at one.
- **Governor 1440/1920.** "State of Ohio" and "Memorandum for the Governor" carry the state; the two-sheet spread at
  1920 is a real composition change, not a wider copy. At 1440 the sheets stack and the register is below them.
- **Observer 1440.** A slate dossier with the office holder's portrait, a standing sentence and "what the
  legislature can do". It is clearly not the player's desk.

## Refinements recommended (none applied; L is not edited)

1. **Register numbering.** "The desks" lists 02, 03, 05, 06 because the numbers are section numbers and 04
   (appointments) is not in the register. A reader sees a gap. Either include 04 or drop the numbers.
2. **Governor's queue.** At 1440 the queue is below the first two sheets, so "what do I do next" is not in the
   first viewport. A compact queue count in the masthead would fix it without changing the spread.
3. **Sheet height at 1920.** The shorter first sheet stretches to the taller one, leaving a blank parchment tail.
   `align-items:start` on the spread would let each sheet hug its content.
4. **Long queue titles** still end in an ellipsis at 1440 (two lines now). The full name is in `aria-label`; a
   tooltip would make it visible to a mouse user too.

These are refinements to an accepted direction, not reasons to reject it.

## Limits

- The prototype is measured, not the shipped Executive tab. The opt-in adapter is the producer's own gate; this
  runner does not enable it.
- The fixture is the producer's documented one, parameterised by seed; it is not a natural career.
- Desktop only (1440×900, 1920×1080). No mobile, no owner preference.
- Contrast is measured on solid surfaces only; 696 samples over gradients and scene art are skipped and counted
  rather than guessed.
- Acceptance is of this prototype at these revisions. It does not transfer to a later head.
