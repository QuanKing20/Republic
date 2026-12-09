# Courts and Justice workspaces — Round 3 review and candidate pack

Lane: Freebuff 2, branch `freebuff/round3-courts-justice`, base `d5c9fdb` (the verified graphics base named in
coordination issue #65). Scope: recover and independently review the Courts work in PR #178 (OpenCode) and the
Justice work in PR #179 (Kilo), correct confirmed defects, and produce six structurally different, working
candidates for each workspace that the owner's Art Director gallery can review.

Nothing in `src/` changed. The shipped game, the save format, `SAVE_VER`, approved artwork and the Executive
workspace are untouched; the gallery core (`studio.js`, `prototype-pack.js`, `pack-rules.js`, `features.js`) is
reused as-is and not edited. PR #177 and the two recovered PRs are left exactly as they are.

## 1. What was reviewed, and how

Both recovered branches were fetched and read in full, then executed in separate Git worktrees so the review rests
on observed behaviour rather than on reading alone.

### PR #178 — OpenCode, Courts (`f343f6c8`)

Eight files, +784/−7: `src/govui.js`, `src/ui3.css`, `src/ui4.css`, `tests/courts-workspaces.test.js`,
`tools/qa/art-director/courts-views.js`, `docs/research/courts-workspace.md`, `DEVELOPMENT.md`,
`docs/COMPLETION.md`.

Executed in a clean worktree at that commit: `node --test tests/courts-workspaces.test.js` → **11/11 pass**.

What is strong, and is reused:

- The three-way reading of one record — the bench (who sits), the casebook (one case on file) and the strategy
  desk (composition, confirmation arithmetic, precedent) — is a real information-architecture decision, not a
  restyle. The three views share one toolbar and one model.
- The tests are honest: they compare rendered counts with `G.ct.cs` / `G.ct.pr` / `G.ct.vac`, every sitting
  justice and philosophy value with `benchOf(lv)`, prove the three structures are disjoint, prove hostile case and
  nominee text is escaped, and prove rendering does not mutate the court, the nomination or the quarter.
- The CSS anticipates the trap that caught this lane: `.shell .view .ctw-docket-row` overrides the global gold
  primary-button rule for index rows. That is the right diagnosis; the same trap is fixed here for the new classes.
- `docs/research/courts-workspace.md` cites the Supreme Court docket and opinions pages, the Federal Judicial
  Center, the Administrative Office of the U.S. Courts and a state docket, and states its simplifications.

Findings on review (none of which invalidate the work):

1. The workspace switcher is a second navigation row stacked above the jurisdiction row, so the tab opens with two
   nav bars and roughly 44 px of chrome before content. It reads as two competing levels of navigation.
2. `ctwCaseFileH` prints `Plaintiff` / `Defendant` from `c.pl` / `c.df`. Those fields do exist (`src/courts.js:27`),
   so this is correct — recorded here because the fallback text makes it look like a placeholder.
3. The strategy map places name labels at a fixed ±17/20 px offset, so two justices with close coordinates can
   collide. At nine seats it did not collide in the captured state, but it is not collision-proof.
4. `CTVIEW` is a new module-level UI variable that no other screen knows about. That is acceptable for a workspace
   switcher, but it means the chosen view is not remembered across a reload; the owner should decide whether that
   matters before integration.

### PR #179 — Kilo, Justice (`db12cb5c`)

Two files, +1105/−48: `src/justui.js` and `test-designs.js` at the repository root.

Executed in a clean worktree against a real 16-quarter Ohio state (president, one federal vacancy, `ctBench()`):

| Design | Result |
| --- | --- |
| `analyst` | renders, 49,357 characters |
| `report` | **throws** `TypeError: Cannot read properties of undefined (reading 'v')` at `justui.js:591` |
| `command` | renders, 32,510 characters |

Confirmed defects:

1. **The Official Report design cannot render.** Line 591 reads `J.sen[c]`; the model never defines `s.jx.sen`
   (sentencing multipliers live on the preview object `X.sen` in `src/justice.js`). The loop key is `"v"`, which is
   why the message names `'v'`. One of the three designs is dead on arrival.
2. **No stylesheet at all.** The diff touches only `src/justui.js` and a root-level script. Every new class
   (`analyst-kpis`, `heatmap-row`, `report-section`, `command-*`) has no rule, so the three designs render as bare
   stacked blocks. Structurally different markup, visually indistinguishable from an unstyled page.
3. **The comparison view is unreachable.** `JSUB` is declared and never read; `vJust()` switches on `JDESIGN` only.
   `jCmp()` survives as dead code, so "Compare states" disappears from the Justice tab.
4. **A fabricated figure.** The re-offending KPI is captioned `Nat. avg ~55%`. The model has no national
   re-offending average; `J.rr0` is *this state's* starting level. The same screen also labels the police benchmark
   "National average ~2.3", which is defensible only because `JPO` is the model's documented U.S. approximation.
5. **A chart that pretends.** The clearance sparkline plots `(J.clr[c] || JK[c].cl)` for every point — a constant —
   so it draws a flat line as if it were a trend. The model stores no per-quarter clearance history.
6. **No registered tests.** `test-designs.js` sits at the repository root, outside `tests/`, and only prints
   `console.log` lines; `npm test` never runs it and nothing can fail.
7. **Duplicated navigation.** Each design renders its own copy of the three-design switcher inside the report body,
   replacing the tab's real subnav rather than sitting beside it.

What is reused: the statistical framing (measures against a baseline, the conviction funnel, clearance by category,
drivers of re-offending) and the document structure of the report (numbered findings, tables, recommended readings).
The content is rebuilt on fields that exist, with the defects above removed.

## 2. What was built

Twelve working candidates, six per workspace, in the gallery's own contract
(`tools/qa/art-director/prototypes/<workspace>.js` exposing `render(dir)` for `A`–`F`, plus a matching `.css`).
Each reads the live model and calls the game's own handlers (`xNom`, `openPro`, `jDraft`, `tab`, `render`), so a
candidate is a working screen, not a picture of one.

### Courts (`prototypes/courts.js`)

| | Direction | Information architecture |
| --- | --- | --- |
| A | The bench | The courtroom: painted chamber, chief portrait, composition, the nine seats, docket rail |
| B | Casebook | One case on file: docket index, the record, the bench and precedent beside it |
| C | Bench strategy | The arithmetic: philosophy × restraint map, case pipeline, confirmation desk, precedent balance |
| D | Docket ledger | A chronological register of every case, a precedent register and a list of causes |
| E | Seat succession | The institution seat by seat: holder, appointer, service, vacancy clock, who is next |
| F | Doctrine atlas | The law by claim area: litigation, holdings and pending cases per area, precedent timeline |

A, B and C are the recovered OpenCode directions, rebuilt on the same model with the findings above addressed
(one navigation row, collision-tolerant labels, no duplicate panels). D, E and F are new: a register, a succession
view and a doctrinal atlas are three genuinely different ways to read a court that the recovered set did not cover.

### Justice (`prototypes/justice.js`)

| | Direction | Information architecture |
| --- | --- | --- |
| A | Operations board | Instruments: alarms, six gauges, the flow from offence to release, next interventions |
| B | Official report | A document: numbered findings, tables, charts, institutions, recommended readings |
| C | Analyst workbench | Statistics: measures against baseline, conviction funnel, clearance, drivers, the fifty systems |
| D | Public safety ledger | Money: appropriations by function, unit costs, the prison estate |
| E | Community brief | Outcomes for residents, and the state's rank among the fifty |
| F | Policy lab | The nine levers, their trade-offs, and the laws now running as tests |

A, B and C reuse Kilo's framing; D, E and F are new. Every figure is a stored field or arithmetic on stored fields.
The fabricated national average, the constant-value sparkline and the `J.sen` crash are gone; the comparison table
that `JSUB` used to hide is present in C and E.

## 3. Defects found and fixed while building

Each was measured in the browser, not inferred.

| Defect | Measurement | Fix |
| --- | --- | --- |
| A pill inside a list button inherited the button's dark ink | 1.39:1 ("Trial") and 1.91:1 ("Struck down") | Pills carry their own opaque surface and ink |
| Docket index rows were painted as gold primary buttons | computed `color: rgb(27,21,7)` on the selected row | `.shell .view .cv .cv-row` overrides at equal-or-higher specificity |
| "Oldest in service" read 0 quarters | `qj` is 0 on founding justices; the appointment quarter is `apt.q` | service and "most recent appointment" read `apt.q` |
| Victimisation cost was short by the state population | `J.vc` is dollars per resident, not per million residents | totals multiply by `s.pop`; the per-resident figure is shown too |
| An area with no ruling drew a full green "upheld" bar | 0 struck / 0 upheld rendered 100 % green | empty bar, dashed, with "No precedent in this area" |
| The nine-seat bench laid out 4-4-1 | grid auto-fit at 1440 | three rows of three when the bench has nine seats |
| The analyst screen had no action | 0 focusable controls, no handler | "Act on the reading" with three real draft buttons |
| The ledger left a dead band under the register | main column ended ~400 px before the rail | precedent register and a list of causes fill the column |

## 4. Evidence

All commands run on this branch at the commit that carries this note.

- `node --test tests/courts-justice-workspaces.test.js` — **7/7**. Six directions per workspace, each marked and
  distinct; every Court figure compared with `G.ct` / `benchOf` / `CLAIM`; every Justice figure with `s.jx` /
  `jTpl`; hostile captions escaped in all twelve; rendering changes neither `G.ct`, `G.ex.nom`, `s.jx` nor `R`
  (the seeded RNG); every `onclick` names a handler the game defines; the recovered defects stay fixed.
- `npm test` — **1327 pass, 0 fail** (1320 before this lane's seven).
- `node tools/qa/art-director/workspace-pack.js --screen=Courts` — 6 comparisons, noise floor 0.50 %, candidate
  difference 51.1–61.0 % of pixels, 0 rejected, 0 page errors, 0 horizontal overflow.
- `node tools/qa/art-director/workspace-pack.js --screen=Justice` — 6 comparisons, noise floor 0.50 %, candidate
  difference 51.1–55.3 %, 0 rejected, 0 page errors, 0 horizontal overflow.
- `node tools/qa/art-director/verify-workspace-pack.js --pack=qa-report/art-director/pack-courts --screen=Courts`
  and the same for Justice — `problems: []` for both: six distinct images per pack, no repeated pair, every studio
  copy present, the page blind (no direction name, no "base", no internal class), two images loaded, 0 external
  requests, and each candidate's own control still moves the model when pressed in a fresh page.
- Accessibility, per candidate: 0 controls without an accessible name, 0 images without alt text, 0 handlers that
  do not exist, 0 text elements below the WCAG AA floor, at least 6 keyboard-focusable controls.
- Captures: `qa-report/art-director/pack-courts/renders/` and `pack-justice/renders/` — a 1440×900 fold and a
  full-page capture for each of the twelve, plus the shipped screen as the baseline.

## 5. Gallery compatibility (Freebuff 1)

The gallery core is not modified. Each pack is additive and follows the contract the Executive pack established:

- `candidates.json` — `schema: republic.art.candidates/1`, one entry per candidate with `id`, `image`, a neutral
  `note` and measured `facts` (nodes, blocks, columns, difference from the shipped screen). No verdict, no ranking,
  no direction name: this is the file a gallery-first mode can read directly.
- `manifest.json` — the six A/B comparisons the existing `studio.js` page can show today.
- `index.html` — the blinded studio page built by `studio.js`, unchanged.
- `structure.json` — measurements, signatures, accessibility, functional results, rejected candidates, page errors.
- One directory per screen (`pack-courts`, `pack-justice`), unique filenames per capture, and the builder deletes
  only its own screen's directory. The earlier multi-screen overwrite cannot recur.

## 6. Limitations

- The owner's verdict is the next step; nothing here is integrated into `src/govui.js` or `src/justui.js`, and no
  direction is recommended over another in the pack.
- Captures are 1440×900. The layouts are fluid and were checked for horizontal overflow at that width only; 1920
  and 2560 were not captured for this pack.
- The two workspaces use the game's existing bench renderer (`benchH`) inside candidate A, so that candidate
  inherits the shipped bench markup. That is deliberate: it shows the owner the real bench in a new frame.
- The Justice candidates read `s.jx` only. They do not model anything new, and they do not fix the simulation.
- The recovered PRs are not merged, modified or closed by this lane.
