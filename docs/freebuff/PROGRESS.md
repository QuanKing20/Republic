# Polish progress

Started 2026-12-25 on branch `freebuff/polish`.

Systems, in order. Mark each one DONE only after two full passes in a row find nothing wrong.

1. courts — in progress (pass 1, 2026-12-25)
   - Checked: read `desktop-preview/src/courts.js`, the Courts tab in `govui.js`, and the court nomination paths in `exec.js`/`congress.js`. Played 10 scripted careers in OH, TX, CA, AL, MA, NJ, VA, SC, GA, MI (both parties, all five court-selection methods), 90–120 quarters each. Checked federal rules against https://www.uscourts.gov/about-federal-courts/educational-resources/about-educational-outreach/activity-resources/supreme-court-procedures
   - Fixed: judicial vacancy item printed a random age (`48+floor(rnd()*14)`) instead of the nominee's real age. Now prints `ageOf(m)`. Test: `tests/court-nominee-age.test.js`.
   - Still wrong (not fixed this pass): hidden 50%/quarter state-justice retirement hazard at age 72; reversed appeals precedent stays in the precedent list and counts at half weight; `cfWhy()` says "Senators objected" for state chambers; stale `blk` case ids on permanently void provisions after old cases are trimmed.
   - Existing failure seen: `tests/court-consensus.test.js` fails before and after this change (its precondition about the confirming chamber).
   - Tests: new test fails before fix, passes after. Focused court suite 90 pass, 1 pre-existing fail. Launcher pin test passes.
2. justice — not started
3. economy — not started
4. budget and taxes — not started
5. committees and bills — not started
6. governor powers — not started
7. president powers — not started
8. press — not started
9. disasters — not started
10. relationships — not started
11. campaigns — not started
12. elections — not started
