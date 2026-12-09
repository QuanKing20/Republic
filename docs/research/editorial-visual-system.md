# Editorial visual system

Owner feedback: outdated bars, dots, maps, glaring newspaper. Reviewed actual archived 1440px screenshots of Chamber, Press and Nation. Research: [Victoria 3 graphics](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-49-graphic-overview), [Victoria 3 UX](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-74-ux-improvements), [Harvard visualization accessibility](https://accessibility.huit.harvard.edu/data-viz-charts-graphs), [UK Analysis Function charts](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/).

Implemented: quiet dark slate surfaces; dark outlet-specific editions; individual seat tiles on assembly floor; real census map geometry with relative metric scale, neutral uniform values and separate outlines; compact instruments; latest actual readings and change, gap-aware plots, distinguishable line styles. No gameplay rebalance, save changes or new dependencies. Requires actual visual and browser verification; archived screenshots are not current previews. Existing approved art protected; separate artwork pipeline still pending.

## Second pass over the seven workspaces (2026-12-09)

What this pass changed was hierarchy, not decoration. The rules below were taken from published design guidance and from screenshots of the build, then applied in `src/ui.js`, `src/econui.js`, `src/energyui.js`, `src/justui.js`, `src/govui.js` and `src/art.js`.

- **A banner states the scope of the report, never its own title again.** Victoria 3's UX diary describes building screens around "what the player needs to know next", not around the institution's name; the same screen in Republic read "Infrastructure report" under "Ohio · electricity system". Each masthead now names its contents ("Generation, capacity and bills", "Nomination, docket and precedent", "Output, prices and the labor market", "Police, courts and corrections"). Sources: [Victoria 3 UX improvements](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-74-ux-improvements).
- **A measure row holds measures.** A rate, a count, a cost and a status phrase do not scan as one row (Harvard's data-visualization guidance on consistent scales). Property crime, prison capacity and convictions are now numbers with the condition as a note underneath, and tests fail if a phrase reappears in a value slot. Sources: [Harvard visualization accessibility](https://accessibility.huit.harvard.edu/data-viz-charts-graphs).
- **A change panel leads with the change.** The year-on-year panel printed the level the row above already showed; it now prints the movement in points and the level as context, and a series with no movement says "Unchanged this quarter" rather than "Change: +0". Sources: [UK Analysis Function charts](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/).
- **One rationale per group of decisions.** Four identical planning notes read as four copies of one card; the pipeline now carries one line explaining why the group exists, and each project keeps only its own status pill, size, owner and cost.
- **Explain the model behind a summary, not in front of it.** Nation's arithmetic ("how the measure is built") and its state-record method sit behind `<details>`; the numbers and the chart they set stay above the fold.
- **Paintings are evidence, not decoration.** Bench portraits are requested eagerly so the first frame is not nine empty frames; the screenshot harness now waits for image decode before capturing, so a mid-decode frame is never recorded as an art defect.

Status: implemented and captured at 1440/1920/2560 (0 defects, 0 page errors). Not verified by the owner; the candidate directions in `tools/qa/art-director/variants/` are proposals awaiting verdicts.

## Executive workspace: three structural directions (2026-12-09)

The owner's verdict on the first studio pack was that the six candidates were "far too similar", which is the correct
verdict for stylesheets: typography, density and accent tokens keep the same information architecture, so they ask only
whether the screen should be tighter or warmer. The Executive workspace was rebuilt as three *functional* directions
instead, each a working screen from the same state and the same approved paintings (`tools/qa/art-director/prototypes/`).

- **A — Situation board.** Triage first: what needs a decision, then the cabinet as a working grid of agencies with
  performance, staffing, morale and money, then the program, the budget desk and the order desk; a narrow rail carries
  legal authority, money, litigation and the legislature. Reference: Victoria 3's outliner and alert-first screens, which
  put what requires the player's attention ahead of the institution's own statistics
  ([Victoria 3 UX improvements](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-74-ux-improvements)).
- **B — Briefing book.** A document in reading order: a cover with the day's counts, then numbered sections I–V
  (decisions, the cabinet as a roster, directives, a budget annex, litigation), on paper with serif headings and a single
  measure. Reference: the presidential daily brief as a genre (short numbered items, a recommendation per item) and
  Suzerain's memo-like decision presentation, which the benchmarks note as its strongest quality
  ([Suzerain reviews](https://opencritic.com/game/10629/suzerain)).
- **C — Operations console.** Instruments rather than prose: a band of six gauges, cabinet occupancy rings, a decision
  queue, a directive queue on an in-force/in-court axis, and a budget waterfall. Reference: control-room dashboards, where
  the reading task is "where is the machine under strain" rather than "what is the state of the administration".

Deliberate simplifications and limits, to verify before shipping a winner: A's rail duplicates four counts that the head
also states; B prints operational controls in a document, which is unusual but keeps the screen actionable; C's rings
encode performance only, not independence or morale. All three are prototypes: only measurements and screenshots are
published, and the owner's verdict decides which one is integrated into `src/govui.js`.

## Gallery round: six more directions and why each exists (2026-12-09)

The owner's second note asked for exploration rather than more comparisons, so each new direction answers a different
question a president's screen could ask, and each borrows a different professional device:

- **D Front page** — the administration as a newspaper. Device: editorial hierarchy, a masthead, one lead story, deck,
  drop cap and columns, so the most consequential decision is also the most prominent thing on the page. Reference: the
  front-page convention described in editorial design practice ([NN/g visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy/)).
- **E Cabinet table** — the cabinet as a room. Device: spatial selection, one department open at a time instead of a list
  of twelve rows. Reference: strategy games that seat advisors around a table and open detail in the centre, e.g.
  Crusader Kings III's council view ([CK3 dev diaries](https://www.paradoxinteractive.com/games/crusader-kings-iii/news)).
- **F The building** — a floor plan as navigation. Device: rooms as information architecture, with the painted office as
  the establishing shot; a room list that states what is waiting inside. Reference: diegetic navigation in games and
  place-based wayfinding.
- **G The ledger** — a two-page institutional spread. Device: the record on the left, the administration on the right,
  running heads, ruled paper, stamps for status. Reference: institutional ledgers and annual reports rather than screens.
- **H The calendar** — the term as time. Device: a quarter axis with decisions due, orders running and cases filed, so
  "when does this administration act" is answerable at a glance. Reference: Victoria 3's timeline and alert model.
- **I The desk** — the office itself. Device: four objects (telephone, cabinet folder, signing pen, clock) open the four
  things a president does; the painted room is the interface. Reference: diegetic interfaces where the world is the menu.

Deliberate limits, to keep honest: the newspaper lead trusts one story to be the most important; the table shows one
department at a time; the floor plan asks the player to scroll a building; the ledger is quieter than it is fast; the
calendar says nothing about whether a due decision is easy; the desk hides counts behind objects until they are opened.
These are design trade-offs for the owner's shortlist to weigh, not defects to fix blindly.
