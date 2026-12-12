# The Executive room: what strategy games do with a head of government's desk

Research note for the U5 presentation pass (December 2026). Scope: how established strategy games present a national
dashboard, and which of their techniques Republic was missing. Companion research: `office-interface.md` (the office
screen's interaction model), `editorial-visual-system.md` (type, colour and rules).

## Sources

- Crusader Kings III, official product page: https://www.paradoxinteractive.com/games/crusader-kings-iii/about
- Victoria 3, official product page: https://www.paradoxinteractive.com/games/victoria-3/about
- Suzerain, official site: https://www.suzeraingame.com/
- Football Manager, official site: https://www.footballmanager.com/
- RimWorld, official site: https://rimworldgame.com/

Observation method: the shipped games themselves (current versions, played directly), plus the pages above for
feature descriptions. None of these studios publishes a formal UI specification, so the findings below are
first-hand observation of the shipped interfaces, not quotations from a published standard. Where a claim is a
design judgement rather than an observed behaviour it is marked *(judgement)*.

## What each game does

**Crusader Kings III** puts one character at the centre of the screen: a painted portrait, then a short list of
traits, then numbers that each open a breakdown of every contributing term. The key technique is **provenance**:
no displayed value is unexplained — hovering opinion shows "+12 gift, −20 rival, −5 different faith". That is the
same contract Republic already uses internally for `V()` terms; the interface was not exposing it.

**Victoria 3** treats the country as a ledger and an almanac. Interest groups, laws and the budget are tables with
consistent columns; nested tooltips explain a term without leaving the page, and every chart carries a legend and a
period. Its weakness *(judgement)* is volume: the same information is repeated in several panels, and the top bar
becomes a wall of icons.

**Suzerain** is the closest reference for tone: a desk, documents, a newspaper, dossiers, and a diorama for the
country. Decisions are read as papers, not buttons, and the interface changes with the office. Its weakness
*(judgement)* is that the numbers behind a decision are deliberately hidden, which suits a narrative game and not a
simulation whose outcomes must be legible.

**Football Manager** is the best reference for an inbox-driven institution: a dated inbox, a clear "continue"
rhythm, attribute panels that compare a person against the league, and a board-confidence screen that states the
board's reasoning in words before the number. Every panel answers "what changed since I last looked".

**RimWorld** contributes the inspect pane: select anything and a compact, consistent card explains it, with the
same slot order everywhere. It proves that a single component vocabulary can cover very different objects.

## Deficiencies found in Republic's Executive tab

1. Content was a stack of bordered cards of equal weight, so nothing was visually first; the office was not the
   subject of its own screen.
2. The top banner was a generic scene strip that competed with the office hero and said nothing institutional.
3. Key figures were bare numbers in boxes, with no source line, period, or breakdown.
4. The cabinet was a grid of names with no sense of performance over time; standing business had no home.
5. Charts had titles but no figure numbers, captions or sources, so they read as decoration.
6. Decisions looked like buttons rather than entries in a record, and the budget/orders registers were buried
   among cards.

## Rules adopted for Republic (desktop, no new assets, no new state)

- **The office is the subject.** A masthead plate (institution, office, holder, date, scope line) sits over the
  painted room; the scene is the plate's ground, not a separate banner.
- **Instruments, not cards.** Five engraved dials in one row — approval, coalition, economy, standing, next test —
  each naming its measure and period. *(Judgement: five is the most that reads as one instrument panel at 1440.)*
- **Every figure is a plate.** Numbered figures (`Figure 1 — …`) with a caption and a source line, shared across
  Nation, Economy and Energy, so a reader learns the pattern once.
- **Decisions are a ledger.** Ruled rows, one decision per row, with the consequence stated before the control.
- **People are a wall, not a list.** Cabinet portraits with a performance ring and one line of standing business;
  the ring is explained by a caption, never colour alone.
- **One vocabulary, many screens.** `src/institution.js` supplies the masthead, instrument row, figure plate, ring,
  bar and ledger row; a screen composes them rather than inventing its own panels.
- **No number without provenance.** Anything that looks like a score must be traceable to a model term or state it
  is an estimate. This is the CK3 lesson applied to a simulation that already has explainable terms.

## What was deliberately not copied

- Vic3's density: Republic keeps one screen per institution and moves registers below the fold rather than adding
  more columns.
- Suzerain's opacity: decisions keep their consequences visible.
- CK3's character-first layout for non-person screens: Nation and Economy lead with the country, not a portrait.

## Verification status

- Implemented in `src/govui.js` (Executive), `src/ui.js` (Nation, Press), `src/econui.js`, `src/energyui.js`, on the
  kit in `src/institution.js`; styles in `src/ui4.css`.
- Captured at 1440 and 1920 (`node tools/qa/screen-shots.js --tag=exec1 --only=Executive,State,Economy,Energy,News`);
  the consolidated preview is `qa-report/visual-preview/index.html` (0 page errors, 0 external requests, no overflow).
- Open: the owner's verdict on the synthesised room; Courts and Justice are Freebuff 2's screens and are not covered
  by this note.

## Polish pass (December 2026): the desk reaches its first decision

The accepted L2 desk on the combined candidate was measured before it was changed, and the numbers were the ordinary
failure of a dashboard: the first decision's options sat 644px down the column (557 at 1920), one section printed a
kicker above its own title, "The pen" labelled two different instruments, a Governor's memo body was 151px wide at
1920 because the two-column stack kept its 232px margin column, and two signature documents were stacked full width
with a pool of blank paper under them.

What the comparison with the reference games had already established is what the polish enforces:

- **Football Manager's rhythm.** The first screen answers "what needs me now": the masthead is one plate (name, holder,
  office, date, slots) and one ruled instrument strip, and the decisions' own options follow immediately. The page is
  19–26% shorter, and two option rows are above the fold at 1440 in both offices.
- **Suzerain's documents.** A memo is a document with a measure, not a panel: 34em, 72–74 estimated characters in both
  offices, and the Governor's paper is the President's width — a state letterhead, not a wider or narrower page.
- **Victoria 3's layout discipline.** A section head is a number on the rule, the section's own name, and its count.
  The kicker above the title was a second heading and was removed; the index is generated from the same list as the
  sections, so it cannot skip one.
- **CK3's provenance.** Nothing new was added: buttons equal the model's options (measured), and the added surfaces
  (paper grain, lamp glow, brass rules, the observer's room) carry no new claims.

Verification: 108/108 comparison goals, the preview's own integration and resilience gates re-run on the polished
files (rejects `[]`), 33/33 tests, and a negative control that must fail. Record:
`QA/screenshots/art-executive-polish/report.md`.

