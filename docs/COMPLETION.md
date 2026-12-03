# Completion tracker

A system is **Complete** only when every criterion in the Definition of Completion is met and the evidence is recorded here. Otherwise it is **In progress** or **Not started**; never mark it complete to look finished.

## Definition of completion
1. Researched foundations (note in `docs/research/`).
2. Essential mechanics present and consistent with the research.
3. Internally consistent (numbers conserved, no contradictory state).
4. Connected to the other systems it affects.
5. Enjoyable, consequential gameplay (judged in a real playtest).
6. Professionally edited text (docs/STYLE.md).
7. Polished, responsive interface.
8. Robust controls under unusual interaction (rapid clicks, back-and-forth edits, odd input).
9. Edge cases tested (tests that can fail).
10. Reliable performance and save/load.
11. Graphical playtest done, screenshots reviewed.

## Systems
Priority order: core political career first.

| System | Status | Done | Open acceptance items |
| --- | --- | --- | --- |
| Character creation | In progress | Name suggestions by presentation; appearance presets (feminine/neutral/masculine) with per-feature freedom; portrait differences by presentation; tests | Playtest rapid preset/feature switching; review remaining wizard text against STYLE.md; confirm save/load keeps the chosen look |
| Roll calls and legislative voting | In progress | Yea/Nay/Present/Not Voting model; federal quorum and Yeas>Nays; state majority of members elected; cloture 60; override thresholds; deterministic attendance; player may vote Present; voting records keep all four codes; tests | Per-state override thresholds (documented simplification); verify House/Senate rule wording against rules.house.gov / rules.senate.gov; audit inbox/news wording for old yes/no labels |
| Bill procedure and committees | In progress | Procedure exists (fileBill→procTick) | Compare with real committee/Rules/floor flow; audit text |
| Core legislative career (Office, Legislature, People) | In progress | Memories, relationships, deals, hearings | Full graphical playtest of a 4-year term; text audit |
| Campaigns and elections | In progress | Contest engine, primaries, election night | Playtest; text audit |
| Executive government | In progress | Agencies, orders, cabinet | Playtest; text audit |
| Courts | In progress | Cases, precedent, nominations | Playtest; text audit |
| Economy and fiscal | In progress | Cohort engine, macro, federal ledger | Research notes for baselines; text audit |
| Justice (state) | In progress | Policing, courts, prisons | Replace scaled rates with BJS/FBI data |
| Energy | In progress | Power sector, policies, stories | Replace rounded EIA baselines with downloaded values |
| Stories and almanac | In progress | Engine, templates | Repetition review; text audit |

Status changes are recorded in DEVELOPMENT.md with the date.
