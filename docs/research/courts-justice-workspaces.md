# Courts and Justice workspaces: research note

Read before building the Round 3 Courts and Justice candidates (2026-12-09). The simulation itself is already
researched in `docs/research/criminal-justice.md` and the milestone 7 and 14 notes; this note covers only what the
**interface** may claim, because the candidates add visualisations (an ideology map, a conviction funnel, unit
costs) that could imply more than the model knows.

## Authoritative sources

| Source | What it establishes | Used for |
| --- | --- | --- |
| Supreme Court of the United States, "Justices", https://www.supremecourt.gov/about/justices.aspx | The bench is a fixed set of named seats with an appointment history; the Chief Justice is a distinct office. | The seat register and succession view (Courts E), the chief's place in the bench hero (Courts A). |
| Supreme Court of the United States, "Docket Search", https://www.supremecourt.gov/docket/docket.aspx | A case is identified by docket number, caption and term; the public record carries the question, posture, disposition and vote. | The docket ledger (D) and the case file (B). |
| Administrative Office of the U.S. Courts, "Court Role and Structure", https://www.uscourts.gov/about-federal-courts/court-role-and-structure | Trial → appeals → final court; the last court is not the first to hear most matters. | The four-stage procedural strip and the pipeline. |
| Martin–Quinn Scores, http://mqscores.lsa.umich.edu/ | Academic measures place justices on a single liberal–conservative dimension derived from votes. | Justifies a one-dimensional philosophy axis **as a game field**, not as a claim about real justices. |
| Segal & Cover, "Ideological Values and the Votes of U.S. Supreme Court Justices", *APSR* 83(2), 1989 | The values–votes relationship is measurable and widely replicated. | Same: the axis is meaningful, but the game's values are its own. |
| FBI Uniform Crime Reporting, "Clearances", https://ucr.fbi.gov/crime-in-the-u.s | Clearance is reported by offence category and is far lower for property than for violent crime. | The clearance table and the "clearance follows workload" note. |
| Bureau of Justice Statistics, "Recidivism of Prisoners Released in 30 States in 2005", https://bjs.ojp.gov | Re-arrest within three years is the standard recidivism window in U.S. statistics. | The three-year re-offending measure and its label. |
| Bureau of Justice Statistics, "Prisoners" series, https://bjs.ojp.gov | Population, capacity and occupancy are reported separately from admissions and releases. | The stock-versus-flow distinction on the operations board and the ledger. |
| Vera Institute of Justice, "The Price of Jails", https://www.vera.org | Per-person incarceration cost is a real accounting quantity, not a per-prisoner fine. | The unit-cost panel (Justice D). |

## Findings applied

1. **A court publishes a record, not a dashboard.** Docket number, caption, term, question, posture, disposition and
   vote are the retrieval keys. The casebook and the ledger are built from those keys and nothing else.
2. **A seat outlives its holder.** Appointment, appointer and service belong to the seat. The succession view reads
   the seat's appointment quarter (`apt.q`), not a person's join counter — the recovered implementation read `qj`,
   which is zero on founding justices and reported "0 quarters" for a chief appointed seven years earlier.
3. **Ideology is one axis in this model, and the model says so.** `ph` (−1 liberal to +1 conservative) and `rs`
   (restraint) are stored fields with an explainable vote model behind them. The map must never be presented as a
   Martin–Quinn score or as a prediction of a real court.
4. **Clearance and conviction are different stages.** Clearance is an arrest outcome; conviction is a court outcome
   after processing. The funnel keeps them apart and shows the backlog cutting the middle, which is what the model
   actually does (`J.prA`, `J.cvA`, `J.cr`, `J.bl`).
5. **Stock and flow are not interchangeable.** Prison population is a stock; admissions and releases are flows. A
   sentence imposed years ago is still being served, so the screen never implies that today's admissions set today's
   population.
6. **Per-resident and per-state totals are different numbers.** `J.vc` and `J.b.*` are per-resident model dollars.
   A total must multiply by the state population; the recovered draft printed the per-resident figure as a state
   total, short by a factor of the population.

## Documented simplifications

- Cases, justices and nominees are fictional and arise only from laws and orders actually enacted in the save.
- The federal bench is nine seats and the state bench is seven; real states vary.
- There is one appeal tier and one final tier.
- Votes are additive explainable scores, not probabilities; the screens show only the terms the engine publishes.
- Concurrences and dissents are not modelled separately.
- The model's starting re-offending rate (55 %) is a game baseline, not the BJS three-year figure; the screen labels
  it "start", never "national average".
- Costs are model dollars on the game's state budget, not a claim about any real state's appropriations.

## Verification

- `node --test tests/courts-justice-workspaces.test.js` — 7/7: every rendered figure is compared with the model,
  hostile text is escaped, rendering consumes no RNG and mutates nothing.
- `node tools/qa/art-director/workspace-pack.js --screen=Courts|Justice` — six candidates each, 0 rejected,
  0 page errors, 0 horizontal overflow at 1440×900.
- `node tools/qa/art-director/verify-workspace-pack.js` — blind page, distinct images, working controls, no
  external requests.
- Full suite: 1327 pass, 0 fail.

Status: the presentation claims above are verified against the code. The external figures in the sources table are
used only to justify the *shape* of each visualisation; no external number is printed on screen.

## Round 3: production screens (2026-12-09)

- **The atlas locator is an interaction contract.** `tools/qa/gui/gameplay-art-preview.js` clicks
  `[aria-label="Judicial report"] .subnav` → "Federal courts". #178's redesign moved the switch and the gate timed out
  after 30 s. The production screen keeps one `.subnav` with `aria-pressed`, and a test asserts the structure.
- **A measure row holds measures.** Six numeric values with the condition as a note, per the Harvard visualization
  guidance on consistent scales already cited above; a sparkline is drawn only from quarters the model recorded.
- **No invented national average.** #179 printed "Nat. avg ~55%"; the standing panel ranks the state against the other
  states' own model values instead, and a test recomputes the ranking independently.
- **A vacancy is part of the institution.** Nine seats read as a 3×3 bench; the empty seat is a brass medallion with
  "nomination pending", not a missing portrait.
- **Procedure is the model's.** Docket stages (injunction, trial, appeal, Supreme Court) and the margin printed on a
  closed case come from `ctAdv`/`ctClose`, not from a second description of the process.
