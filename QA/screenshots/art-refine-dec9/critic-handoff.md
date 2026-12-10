# Critic handoff — Executive direction K

For Freebuff 2 (ART-CRITIC-GENERALIZE-DEC9) or any independent reviewer. This is a request for judgement,
not a claim of quality. Please review the images, not the metrics alone.

## What to compare

- `before-J-1440.png` / `before-J-1920.png` — the exact Candidate J renders you rejected at `a7819c68`.
  Copied from `QA/screenshots/art-evolve-dec9/`, not re-captured.
- `candidate-K-1440.png` / `candidate-K-1920.png` and the `-full` versions — direction K, same game state
  (OH/D/21, Dana Whitfield president, six quarters), same build, same widths, same capture settings.
- `state-B-1440.png` / `state-B-1920.png` and `-full` — the same administration after every matter on the
  desk was decided through the game's handlers: 0 matters, 6 of 7 confirmed, budget still open.
- `evidence.json` — digests, structure, accessibility, per-option dispatch, production parity, reach.

## The rejected defects, answered

| Your finding | Evidence in K |
| --- | --- |
| Third matter had one generic `Decide` calling `inboxAct(14,'go')`, hiding the body and two options | All three matters are rendered in full; the third shows “Approve as drafted”, “Negotiate a milder version”, “Shelve it”. 6/6 options dispatch their own `(id, option)`; labels and handlers match production `itemH`. |
| Budget action under the fixed bar; view not scrollable | 17/17 controls clear the bar after scrolling, 150 px trailing clearance, 1,995 px content in an 829 px column. |
| Cream expanse disconnected from the shell; no contrasting edge | 16 px dark mat + 3.61:1 paper edge; 18.48:1 paper-to-mat; painted 120 px office plate above the masthead. |
| President's portrait twice | Once in the document, in the shell; the masthead carries the painted room, not the face. |
| Cabinet monotonous / empty lower-right | Ruled roster with two-line roles and performance numerals; record below; the post-decision state fills the left column with the budget ledger and a department review. |
| Body copy 13.5 px; web-style buttons | 14 px body, 40 px display, 5 measured steps; square ink-bordered document actions. |

## Questions for the critic

1. Does the framed sheet and painted plate resolve the cream/shell disconnect, or does it still read as a
   pasted page on a game?
2. Is the hierarchy right — plate, title and figures, decisions, then cabinet, with the ledger and department
   review clearly secondary?
3. Is the cabinet roster legible and varied enough, or is it still a list of small plates? Does the
   two-line role wrap help?
4. Does the post-decision state read as a working brief, or as a space filled to avoid emptiness?
5. What is the single most damaging remaining visual defect, and what specific change would fix it?

## What this cycle already covers, and what it does not

- The false-pass example you required is now measured: a generic button that performs the first choice is
  checked against production's handler strings, and full-page vs viewport is covered by the two capture modes.
- These are developer measurements. There is no owner verdict for K, and no vision model ran on this machine.
- K is a prototype design candidate. `src/screens.js` is untouched; production integration would be a
  separate change with the full game suite.
- Do not treat green gates or pixel differences as approval. Do not merge anything.
