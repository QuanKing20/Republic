# Direction L: independent material and hierarchy review (ART-MATERIAL-REVIEW-DEC9)

Direction L is at `19174101fe83857dac30255a86d7ffe95a994fb4` on `freebuff/u1-u2-152`. I captured the real game with
the prototype CSS/JS, not the producer's screenshots or report. The frozen rubric was not changed. No merge, spending,
mobile work or owner preference is part of this review.

Evidence: `candidate-l-1440.png`, `candidate-l-1920.png`, `state-b-l-1440.png`, `candidate-l.json`,
`candidate-l.md` (all in this folder). The capture is `../../candidate-l-evidence.js`.

## Frozen-rubric result

| case | decision | functional | artistic | failed gates | controls |
| --- | --- | --- | --- | --- | --- |
| L, 1440x900, state A | **accept** | eligible | pass | none | 20, 0 obscured |
| L, 1920x1080, state A | **accept** | eligible | pass | none | 20, 0 obscured |
| L, 1440x900, state B | **accept** | eligible | pass | none | 16, 0 obscured |

All three expected decisions (12, 14, 15) expose every option with the exact model label, body and reason. The scoped
full-text check passes for all six options across three rows. The body is 14px and the heading is 40px. The raw sample
has **7 visual type steps**, not the producer's reported 3; this is inside the frozen 3-9 limit, so it changes no
decision, but the producer's count is not confirmed by this independent sample. The board is `rgb(18,16,12)` at
0.005 luminance; the three decision memos are 0.798 luminance and cover 23.4% of the 1440 viewport. Two dark
instrument panels (appropriations and department review) sit below the desk. On L, the `surface` and `column-balance`
criteria abstain: a full-page sheet and a desk-ending rail are not its evidence model. I did not convert those
abstentions into passes.

## Interaction, independently checked

- Six option handlers are exactly `inboxAct(id,'...')`; every label matches the model.
- Focusing the first option and pressing **Enter** resolved one decision: 3 -> 2, no page error.
- All three queue links point at existing memos; the first jump put its memo at **114px** from the top.
- The main column scrolls to its true maximum. At maximum scroll the fixed footer is at 829px and no option button is
  below it. The critic's reach pass independently found 0 obscured controls at each viewport and state.
- One budget adjust step changed the request (`edu: 0 -> -1`). The controls are wired, not decorative.
- No page errors in any of the three captures.

## Genuine visual judgment

### What L fixes

The strongest move is material separation. K gives the whole page one cream sheet, so the body, the cabinet and the
"why it matters" well are all paper. L gives the chrome a dark desk and reserves light paper for the three decision
memoranda. In the 1440 view the first memo is an object on the desk, with a visible paper edge and an oxblood spine;
the eye lands on the decision, not on the page background. That is a more coherent material hierarchy than K, and it
directly resolves the owner's uncertainty about K's dominant white surface without discarding K's type.

The **PRIORITY** stamp on the first-due memo is a second real improvement. K marks the same matter only with "DUE IN
1 QUARTER"; L makes the queue's first item visually legible as first without implying that the administration
recommends its outcome. That is appropriate for a decision desk. The folded folio ("MEMORANDUM FOR THE PRESIDENT",
"01 OF 03") and the ruled title block also make the documents feel like a set rather than three generic cards.

The margin note works. At 1920 the body column is roughly 476px and "WHY IT MATTERS" is a true marginal note, not a
tinted box inside the body. The result is a readable briefing with a clear main argument and a visible second voice.
The 40px administration title, 14px body and subdued labels form a restrained hierarchy; the dark instruments do not
compete with the paper because they sit below it.

### What L gives up, and what I would change

- **The 1440 rail is a second reading column.** It is sticky at 712px against a 1687px desk and is internally
  scrollable; "THE CABINET" is cut mid-list. At 1920 it is 831px and no longer scrolls, which is better. The queue,
  cabinet and record are individually useful, but at 1440 they compete with the desk for attention. Keep the queue;
  collapse or shrink the cabinet at this width. This is a design recommendation, not a gate failure.
- **Queue titles truncate.** The second queue entry reads "Celeste Patel proposes a rule: En..." at 1440 even though
  the full title is on the memo. A two-line clamp or a shorter queue label would scan better. The full title is still
  available on the memo and in the link title, so this is minor.
- **The first viewport still cuts the second memo.** L 1440 shows the first memo and only the head of the second; the
  fixed footer sits over the cut. The shell scrolls and every option is reachable, so this is the same acceptable
  scroll model as K, not a defect. It does mean the 1440 first impression is one complete decision, not two.
- **The empty state is more instrument than desk.** With no decisions, the budget ledger and department review carry
  the screen; "DESK CLEAR" and the quiet sentence are small by comparison. It is coherent for an administration at
  work, but it reads more like an operating dashboard than a morning brief. That is a reasonable trade for state B,
  not a reason to reject it.

### L against K

K remains the calmer reading surface: one sheet, fewer competing frames, and the masthead image is more cinematic. L
has the stronger material argument and the clearer priority object. K's weak point is exactly where L is strong: the
cream sheet makes every region equally paper, and "WHY IT MATTERS" is a tinted block on that sheet rather than a
separate voice. L's weak point is the 1440 rail and its denser instrument stack. Neither result is an owner ranking,
and I do not infer which one the owner prefers. On the frozen gates both are eligible; on genuine visual judgment L
is a credible alternative that deserves a blind owner comparison, not an automatic replacement. Do not merge the
prototype.

## Honest limits

- The producer's terminal receipt was not available in the Lane 1 worktree; this is the critic's capture of the
  prototype head, not a production integration or a Lane 1 sign-off.
- The type-step count differs from the producer's report (7 vs 3 on the raw sample). The threshold result is stable,
  but the producer's number should not be quoted as independently confirmed.
- One state per viewport is captured. This is a material/hierarchy review, not an exhaustive interaction or mobile
  audit.
- L is a prototype. No feedback file, owner label or production scoring was written.
