# ART-REFINE-DEC9 — Executive direction K

Base: `a7819c68` on `freebuff/u1-u2-152`. Owner assignment: #65, comment 7565953409. Criticism used:
Freebuff 2's Candidate J rejection in PR #184 (`42df6a40`) and the independent review in #65 7563814964.

This is one bounded design revision, not a gallery and not a production integration. It renders the real game
with the prototype injected, preserves the game's own handlers, and measures the defects a screenshot cannot
show. It does **not** certify K as artistically better; that judgement is Lane 2's.

## The immediate before

`before-J-1440.png` / `before-J-1920.png` are the exact rejected Candidate J renders from `a7819c68` (copied,
not re-captured, so the comparison is against the bytes the critic saw). `candidate-K-*` are the revised brief,
same state (OH/D/21, Dana Whitfield president, six quarters), same build, same widths, same capture settings.

## What J was rejected for, and what K does instead

| Independent finding | J | K |
| --- | --- | --- |
| Third matter hid its body, its reasons and two of three options behind one generic `Decide` button that approved as drafted | 2 full matters + 1 one-line matter with `Decide` → first option | **all 3 matters in full**: body, "why it matters", and every option with its own label and handler |
| Actions diverge from production | 3 of 6 choices exposed | **6 of 6** options; labels and `inboxAct(id, option)` strings match production `itemH` exactly (`productionParity: true`) |
| Opening the screen changed state? | not measured | **render purity measured**: saved game, queue and people identical before/after render |
| Appropriations control under the fixed bar at 1440; page not scrollable | button at y=825–863 under the 72 px bar | every control scrolls clear: **17/17 at 1440, 16/16 after decisions**, trailing clearance **150 px**, page scrolls (1,995 px content in an 829 px column) |
| President's portrait twice (shell + masthead) | 2 | **1 in the whole document** (the shell); the page carries a painted 120 px office plate instead |
| Cream expanse against the dark shell, no contrasting edge | 81% of the view, 0.86 luminance jump | sheet inset **41 px** on a dark mat; paper edge **3.61:1**, paper/mat **18.48:1**; the painted plate bridges shell and page |
| Cabinet monotonous; empty lower-right | seven identical plates, short column | ruled portrait roster with two-line roles, performance numerals, and a populated record; confirmed heads open their profile |
| Small type; website-style buttons | 13.5 px body | **14 px body**, 40 px display, **5 measured type steps**; document buttons with ink borders, no rounded web pills |
| No empty-state evidence | one state only | **post-decision state**: 0 matters, 6/7 confirmed, budget still adjustable; budget ledger and department review carry the page |

## Measured effects (developer measurements, not an artistic verdict)

| Measure | Result |
| --- | --- |
| Structure, state A | 249 nodes, 17 blocks, 3 column roots, first heading “State of the administration” |
| Height | 836 px (J) → **1,885 px** full page. K is deliberately taller: restoring full context and options costs height. The first viewport still holds the masthead, two complete matters and the cabinet. |
| Pixel change vs rejected J | **38.92%** @1440, **42.00%** @1920 |
| Pixel change vs owner-liked G | 47.11% @1440, 55.66% @1920 |
| Accessibility, both widths/states | 0 unnamed controls, 0 missing alt, 0 below AA contrast, 0 sideways overflow, 0 page errors |
| Images | A: 2 in the brief (office plate + confirmed portrait), all decoded; B: 7 portraits, all decoded |
| Focusable controls | 17 (A), 16 (B), all named |

### Real gameplay interactions (state A)

- Queue = 3, document = 3, missing = 0, extra = 0; no option-count loss; no body or reason lost.
- Each of the six buttons dispatches exactly `[item id, its own option id]` and resolves that item: **6/6**.
- The same six labels and handler strings as production `itemH`: **production parity true**.
- Rendering does not mutate: `saveText()` identical, queue 3 → 3, people unchanged.
- Appropriations: Education 0 → +1 → 0 through the game's `bSet`; the same holds in state B.

### State B — the same administration after the desk is cleared

Every matter was decided through the game's own `inboxAct` (the first option of each). Result: 0 matters,
6 of 7 departments confirmed, budget still open, 16 controls, all reachable. This is a real gameplay state,
not fabricated content. Fourteen quiet quarters were rejected as evidence: by then the player had lost the
presidency, so the shell and the masthead described two different administrations.

## Reproduction

```
node tools/qa/art-director/refine.js
node --test tests/art-director-refine.test.js
node --test tests/art-director*.test.js
```

`refine.js` writes `evidence.json` and exits non-zero on any failed contract. Latest run: all contracts pass;
new test 6/6; Art Director suites **63/63**.

## Files

- `tools/qa/art-director/prototypes/executive.js` — direction K (and the retained rejected J for comparison).
- `tools/qa/art-director/prototypes/executive.css` — K's scoped material, type and layout rules.
- `tools/qa/art-director/refine.js` — the two-state, two-width capture and interaction evidence runner.
- `tests/art-director-refine.test.js` — six source contracts; direction J is the negative control.
- `QA/screenshots/art-refine-dec9/` — J before, K after at 1440/1920, full-page captures, state B, evidence.
- `tools/qa/art-director/CONTINUATION.md` — durable checkpoint.

## Limitations

- **Prototype, not production integration.** `src/screens.js` is untouched. K is a design candidate rendered
  from the real build with the real handlers. Wiring it into the shipped Executive screen is a separate,
  separately reviewed change.
- One seed, one office, two states. Other states, vacancies, court cases and orders are not exercised here.
- Pixel differences and counts are measurements, not quality. K has no owner verdict.
- No runnable vision model on this machine. Independent artistic acceptance is **HOLD** until Lane 2's
  `ART-CRITIC-GENERALIZE-DEC9` reviews the images and its repaired gates.

## Lessons

1. **Compression that hides a choice is a different decision surface.** A one-line matter with a generic
   `Decide` is not a compact version of the matter; it silently performs the first option. The proof has to be
   against production's own handler strings, not against a designer's paraphrase.
2. **An empty state needs real state, not decoration.** A settled budget printed seven 0% rows and left the
   lower column blank. A sentence plus department staffing/morale/money is both truthful and useful.
3. **The frame is part of the material.** The cream did not stop being a cream expanse because the content
   improved; a 16 px mat, a 3.6:1 paper edge and a painted plate did.
4. **Evidence must be a coherent game state.** Fourteen quiet quarters produced a screen where the shell
   called the player a former official and the masthead named another president. That would have been
   misleading evidence even if the pixels were valid.
