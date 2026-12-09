# Courts workspace: research note

Read before rebuilding the Courts tab on 2026-12-09. The simulation itself was already researched in
`docs/research/criminal-justice.md` (courts as state institutions) and the milestone 7 notes in `DEVELOPMENT.md`.
This note covers the **interface** of an appellate court: what a court actually publishes, and which parts of that
record a player needs on screen.

## Authoritative sources

| Source | What it establishes |
| --- | --- |
| Supreme Court of the United States, "Opinions of the Court" and "Docket Search", https://www.supremecourt.gov/opinions/opinions.aspx and https://www.supremecourt.gov/docket/docket.aspx | A case is identified by docket number, caption and term; the public record carries the question presented, the procedural posture, the disposition and the vote. |
| Supreme Court of the United States, "Justices", https://www.supremecourt.gov/about/justices.aspx | The bench is a fixed set of named seats with appointment history; the Chief Justice is a distinct office, not a rank based on seniority. |
| Administrative Office of the U.S. Courts, "Court Role and Structure", https://www.uscourts.gov/about-federal-courts/court-role-and-structure | District court → court of appeals → Supreme Court; the Supreme Court is not the first court to hear most matters. |
| Federal Judicial Center, "The Supreme Court", https://www.fjc.gov/history/courts/supreme-court | The Court's composition changed over time; a seat is a durable institution that outlives the person holding it. |
| Ohio Supreme Court, "Case Docket", https://www.supremecourt.ohio.gov/courts/case-docket/ | State supreme courts publish the same essentials: case number, parties, filings, entries and the final decision. |
| CourtListener / RECAP docket view, https://www.courtlistener.com/ | A usable docket index separates the list of cases from the selected case record; caption, number, court, date filed and status are the retrieval keys. |

## Findings applied

1. **Three legitimate ways to read a court.** The same record supports a public/ceremonial view (who sits, what the
   court is hearing), a professional case-file view (caption, docket number, issues, procedural entries, votes), and an
   analytical view (composition, vote arithmetic, precedent, age and succession). The workspace offers all three without
   inventing a second court: they read `G.ct`, `G.ex.nom` and the enacted-law references.
2. **The bench is the institution.** Portraits, seats, appointment history and the Chief Justice belong together. A
   docket without faces is a database; faces without a docket are a poster.
3. **A case file is not a feed.** The professional view keeps the docket index visible while one case is open, and
   shows the procedural history in order. Repeated "Open" buttons in a long feed make the reader lose the case.
4. **A strategy view must show real quantities.** The useful quantities already exist: philosophy, restraint, age,
   appointment party, vacancy, projected confirmation vote, claim area and precedent direction. The view may arrange
   them, but it must not turn them into an invented "win probability" or a fake risk score.

## Documented simplifications

- Cases are fictional and arise only from laws and executive orders actually enacted in this save.
- The Supreme Court sits with nine justices and the state court with seven; real states vary.
- There is one appeal tier and one final tier; real appellate procedure has more discretionary steps.
- Votes are explainable additive scores, not hidden probabilities; the UI only shows the terms the engine already
  publishes.
- Oral argument, concurrences and dissents are not modelled separately. The UI shows the vote and the named terms
  behind it.

## Verification

Executed on 2026-12-09 against the live model, not a fixture page:

- `node --test tests/courts-workspaces.test.js` — 10/10. The suite compares every rendered count with
  `G.ct.cs` / `G.ct.pr` / `G.ct.vac`, every sitting justice and philosophy value with `benchOf(lv)`, and every nominee
  projection with `n.proj`; it also proves the three structures are disjoint, the shared controls (`xNom`, `openPro`,
  case selection, staff pick) survive in all three, hostile case/nominee text is escaped, and rendering does not change
  `G.ct`, `G.ex.nom`, the inbox or the quarter.
- `cmd /c "npm test"` — 1324/1324 passing, 161 files.
- `node tools/audit-m16.js` — no errors, defects or overflow; `node tools/qa/screen-shots.js --only=Courts` — three
  captures (1440/1920/2560), 0 defects, 0 page errors.
- `node tools/qa/art-director/courts-views.js --tag=round2` — all three views at 1440/1920/2560 under one synthetic
  state; nine full and nine fold captures, 0 defects, one state fingerprint before and after each sweep.

The 2560 capture exposed the body zoom (1.333): full-page heights must be multiplied back out or the bottom is cut.
The capture tool now records the zoom and uses it, and the fingerprint check proves the capture never edits the court.
