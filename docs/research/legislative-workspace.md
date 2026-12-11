# Research note: a parliamentary workspace

Scope: the Legislature screen of Republic — what a legislature's working papers actually look like, what a
member reads while a bill is moving, and which of those conventions can carry real simulation data. This note
precedes the LEGISLATURE-INSTITUTIONAL-PILOT (branch `freebuff/legislature-pilot`); it is not a claim that the
screen already meets the standard it describes.

Status: **read and applied in the pilot prototypes** (`tools/qa/art-director/prototypes/legislature.js`).
Simplifications are listed at the end and are deliberate.

## Sources

| # | Source | What it establishes |
|---|--------|--------------------|
| 1 | UK Parliament, *About the daily business papers* — https://www.parliament.uk/about/how/publications/business | The Order Paper is the agenda for a sitting day (questions, debates, committee meetings, statements); *Votes and Proceedings* is the formal record of what the House did. |
| 2 | UK Parliament, *Divisions* — https://www.parliament.uk/about/how/business/divisions | A division is the recorded vote; the Division List records how each Member voted and is published in Hansard and *Votes in Parliament*. |
| 3 | UK Parliament, *Votes in Parliament* — https://votes.parliament.uk/ | The public division record presents each vote as **Ayes / Noes** plus a division number, date and time. Example published: "Ayes 95, Noes 289, Division 164". |
| 4 | UK Parliament, *Order Paper* (MPs' Guide to Procedure) — https://guidetoprocedure.parliament.uk/collections/Z2ohs868 | The front page is a summary of the day's business; the inside carries the detail of each item. Not everything is listed (urgent questions, statements). |
| 5 | Office of the Clerk, U.S. House of Representatives, *Roll Call Votes* — https://clerk.house.gov/Votes | The authoritative roll-call record: vote question, result, then **Yea / Nay / Present / Not Voting** totals and a **votes-by-party** table (e.g. Republican 202 Yea, 11 Nay). |
| 6 | Congress.gov, *Roll Call Votes* — https://www.congress.gov/roll-call-votes | House votes are compiled by the House Tally Clerks under the Clerk; Senate votes by the Senate Bill Clerk under the Secretary of the Senate. |
| 7 | Congressional Research Service, *Invoking Cloture in the Senate* (98-425) — https://www.congress.gov/crs-product/98-425 | Cloture on most business needs three-fifths of Senators duly chosen and sworn — 60 votes with no more than one vacancy; a rules change needs two-thirds present and voting. |
| 8 | Congressional Research Service, *The Legislative Process on the Senate Floor* (96-548) — https://www.congress.gov/crs-product/96-548 | A simple majority is insufficient to invoke cloture on legislative questions; passage follows cloture, not the other way round. |
| 9 | European Parliament, *The hemicycles* — https://www.europarl.europa.eu/plenary/en/hemicycle.html | Seating is by **political group, not nationality**; group chairs sit in the first row opposite the President. The hemicycle is an argument about alignment. |
| 10 | UK Parliament, *Hansard* — https://hansard.parliament.uk/about | The Official Report is "substantially verbatim" and also records decisions and how Members voted. |

Republic's own procedural research (`docs/research/legislative-procedure.md`) remains the authority for the
simulation's rules; this note covers presentation and information architecture only.

## Findings that shaped the pilot

1. **Two different papers, two different jobs.** The agenda (Order Paper) is prospective and numbered; the record
   (Votes and Proceedings, division list) is retrospective and exact. A member reads both at once. Republic's
   Legislature screen already has both kinds of data — bills in motion (`G.bills`) and recorded divisions
   (`b.rcl`) — but presents the record as one card among many. *Design consequence:* the record must be as
   visible as the agenda, and must never be mixed with a projection.
2. **A division is a list of names, not a bar.** The official record gives totals, a by-party table, and then
   every member's vote. A percentage bar alone hides the information a whip actually needs: who moved. *Design
   consequence:* show the four totals as counts, and keep the member list behind a disclosure rather than
   removing it.
3. **The majority is a number before it is a mood.** A chamber's business is arithmetic: seats, the number needed,
   the projected yeas, the member who is short. *Design consequence:* a numbers panel is legitimate only if every
   figure is the model's own (`members()`, `whip()`, `G.cap`) and every projection is labelled a projection.
4. **Cloture is not passage.** For the Senate the honest display shows both the majority needed to pass and the 60
   Yeas needed to end debate. Collapsing them into one "needed" figure would be a factual error.
5. **Seating is political geography.** Chambers seat members by bloc; the hemicycle is read left-to-right as a
   spectrum. Republic's `hemi()` already does this from real members and real ideology, and clicking a seat opens
   that member's dossier. *Design consequence:* the seating chart is the natural hero of a floor composition, and
   it must keep its own click behaviour rather than being redrawn as decoration.
6. **Committee work is notices, not a dashboard.** The committee stage appears in the papers as a notice: which
   committee, when, what is before it. Republic models committees, chairs, hearings and markup. *Design
   consequence:* a committee block is a table of notices with the chair's name, not a progress widget.
7. **Negotiation is a private meeting, not a modal.** Republic already renders a live meeting (`convoH()`) with
   the member's portrait, their stance on the bill and the offers on the table. That is the most distinctive
   artifact on the screen and should be allowed to take the page when it is happening.

## Comparison with strategy games (what to borrow, what not to)

- **Suzerain** makes the assembly a place with a speaker, a mood and a vote you can lose; its strength is that the
  room is shown before the count. Borrow the room, not the scripted outcome.
- **The Political Process** exposes the machinery (committee, caucus, whip count, roll call) and trusts the player
  to read it; its weakness is a spreadsheet-like surface. Borrow the machinery, not the spreadsheet.
- **Victoria 3** shows a legislature as an interest-group balance; useful for coalition arithmetic, too abstract
  for a member's working day.
- **Crusader Kings III** and **Football Manager** both teach the same lesson: a persistent character sheet beside a
  living list of business. Republic's members, relationships and memories already supply the character layer.

## Design rules derived for this pilot

- The agenda and the record are two different surfaces and must be visually distinguishable in the same screen.
- Every number names its source (seats, majority, projection, slots) and projections are never styled as results.
- The seating chart keeps the game's own `hemi()` and its `openPro()` seat clicks.
- A live meeting (`convoH()`) takes the page when it exists; it is not squeezed into a column.
- Committee and caucus blocks are notices with names attached, never anonymous counters.
- Out of office, the screen becomes a public gallery: read the docket, the seating and the divisions; no pen.
- Two compositions must share Republic's palette and typography but not its layout: one is a **floor** (a dark
  chamber with the division board and the hemicycle), one is a **paper** (an order paper with a whip's margin).
  Neither is Executive L's reading column with a sticky register.

## Deliberate simplifications

- Fictional chamber names, districts and members; only state urbanization and the model's own arithmetic are
  real. No claim is made that a state house works like the House of Commons.
- The pilot does not add a new "order paper" data structure. Every line is read from existing state
  (`G.bills`, `b.rc`/`b.rcl`, `G.ld`, `G.cm`, `G.cau`, `G.cap`); the compositions are pure presentations.
- Division lists are shown grouped by vote, not by party, because Republic's record stores member ids by vote;
  the by-party table is left to the existing roll-call desk rather than recomputed differently in two places.
- The Senate's two-thirds rule for changing standing rules is not displayed; Republic has no rules-change motion.
- The Order Paper's "future business" and "notices of questions" have no Republic equivalent and are not faked.

## Verification

- Production baseline and both candidates are measured by `tools/qa/art-director/legislature-parity.js`
  (handler inventory, clicked interactions, read-only rendering, saves, a11y, reach, both desktop widths).
- Screenshots: `QA/screenshots/art-legislature/`. Evidence: `evidence.json` in the same directory.
- Nothing in this note is marked "to verify" that was not read from the sources above.

## Polish pass (Dec 10): what the sources imply about the first screen

The independent review of the pilot measured two things the sources above predict and the first build got wrong.

- **A member opens the paper for the agenda, not for the room.** The UK Order Paper leads with the orders of the day;
  the division list is a separate record. The first build put the hemicycle above the docket, so at 1440×900 the
  member's own business began at 920px in an 829px pane. The corrected composition stands the order of business beside
  the room (377px at 1440) and keeps the division as the record above both.
- **A paper's furniture has a legible floor.** The first paper set committee tables, stamps and division captions at
  8.5–9px, below the 9.5px the rest of the interface uses. The review called it out; the corrected sheet holds 9.5px.
- **A meeting is a record of a sitting, not a panel dropped on the page.** The review found the chamber masthead
  competing with the meeting title on both designs. Both now caption the meeting ("Record of meeting" / "Live
  meeting in the chamber") and reduce the masthead to 40–59% of its resting height while it is live.
- **A gallery is a place, not a permission state.** The public gallery is now its own composition: the room, the
  record and the chamber's business, with no member's pen.

These are presentation rules derived from the sources and the measured review, not new institutional claims. The
simplifications listed above still apply: no new data structure, no invented procedure, no by-party table recomputed
in a second place.

Measured before/after: `QA/screenshots/art-legislature/polish.md` (27 rows, recomputed by
`tools/qa/art-director/legislature-polish.js`).
