# Critic handoff — K vs L (independent review)

For Lane 2 `ART-CRITIC-VALIDITY-DEC9`. Please judge the images, not this text. K is the baseline the
owner liked while being uncertain about its light background; L is the darker mixed-material
alternative. Do **not** read this as a preference ranking or an owner statement.

## What to compare

Same state and handlers:
- A 1440: `state-A-baseline-K-1440.png` vs `state-A-candidate-L-1440.png` (full pages also present).
- A 1920×1080: `state-A-baseline-K-1920.png` vs `state-A-candidate-L-1920.png`.
- Empty desk B: `state-B-K-1440.png` vs `state-B-L-1440.png`, and the 1920 pair.

Both are working prototypes: the option buttons dispatch the real `inboxAct(id, option)`, the budget
steps call `bSet`, and the cabinet portraits call `openPro`. Review is blind to preference ranking; the
functional contracts are in `evidence.json` / `report.md`.

## Questions

1. **Material coherence.** Does L read as one dark institutional desk with documents on it, or as a
   recoloured K with cream cards pasted on? Is the parchment-only-for-documents rule visually legible?
2. **Hierarchy.** K puts the whole page on cream. L puts the masthead, instruments and rail on dark and
   the decisions on paper. Which better makes the decision the dominant object, and does L lose any of
   K's editorial calm?
3. **Priority and composition.** Is the deadline-sorted desk with one **Priority** flag legible as an
   ordering aid rather than a recommendation? Does the margin note (“Why it matters”) balance the body
   text, or does it fragment the memorandum?
4. **The rail.** Is the sticky 336 px context rail (queue jump links, cabinet, record) helpful context
   beside a long desk, or a second competing column? Is its internal scroll at 1440 acceptable?
5. **Empty state.** Does the cleared desk in L still feel like an administration at work, or does the
   dark board plus budget panel read as an administrative dashboard?

## Known limits to weigh, not excuse

Federal President only; no signature desk, nominations, orders, program or observer/governor variants
(see `production-inventory.md`). No state with litigation or signed orders in this evidence set. One
seed. No mobile. L is not in `src/screens.js`.

## What a verdict should separate

- **Functional eligibility:** pass/fail on the recorded contracts (already verified here; re-check if
  your gates disagree).
- **Aesthetic judgement:** a genuine criticism in prose, naming what works and what does not, not a
  numeric threshold or a preference score.
- **Direction:** whether L is a credible successor to K, should be revised, or should be set aside,
  with the specific visual reasons.
