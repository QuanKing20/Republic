# Polish progress

Started 2026-12-25 on branch `freebuff/polish`.

Systems, in order. Mark each one DONE only after two full passes in a row find nothing wrong.

1. courts — in progress (pass 1, pass 2 and pass 3, 2026-12-25)
   - Pass 1 — Checked: read `desktop-preview/src/courts.js`, the Courts tab in `govui.js`, and the court nomination paths in `exec.js`/`congress.js`. Played 10 scripted careers in OH, TX, CA, AL, MA, NJ, VA, SC, GA, MI (both parties, all five court-selection methods), 90–120 quarters each. Checked federal rules against https://www.uscourts.gov/about-federal-courts/educational-resources/about-educational-outreach/activity-resources/supreme-court-procedures
   - Pass 1 — Fixed: judicial vacancy item printed a random age (`48+floor(rnd()*14)`) instead of the nominee's real age. Now prints `ageOf(m)`. Test: `tests/court-nominee-age.test.js`.
   - Pass 2 — Checked: re-read `courts.js`, the Courts tab in `govui.js`, and the confirmation helpers in `exec.js`. Played 10 scripted careers (same 10 states, both parties, all five methods), 100 quarters each: 0 runtime errors, 182 seated judicial nominees with printed age equal to seated age, 32 closed cases with one appeals ruling reversed at a higher level. Opened https://www.brennancenter.org/our-work/analysis-opinion/life-tenure-rarity-state-supreme-courts (state terms, mandatory retirement ages, Rhode Island life tenure) and https://www.courts.michigan.gov/siteassets/publications/benchbooks/appeals-opinions/appeals-opinions.pdf?r=1 (a reversed decision is no longer binding precedent).
   - Pass 2 — Fixed: when the Supreme Court reversed an appeals ruling, both rulings stayed in `G.ct.pr` and the reversed one still counted at half weight in `ctPrecN()`, and the Precedent card counted it as a standing ruling. Each precedent now records its case id (`cid`) and a higher-tier ruling replaces the lower ruling of the same case. Test: `tests/court-precedent-reversal.test.js` (fails before fix, passes after).
   - Pass 3 — Checked: re-read `courts.js`, the Courts tab in `govui.js`, and the court nomination and confirmation paths in `exec.js`, and listed the rules, numbers and choices (the `CTSEL` table, case stages, retirement hazards, precedent, arguments, nominations and confirmations). Played 10 scripted careers in OH, TX, CA, AL, MA, NJ, VA, SC, GA, MI (both parties, all five selection methods), 100 quarters each, plus a Rhode Island career: 0 runtime errors. In the Rhode Island career 5 state justices left the bench at ages 70–72 despite the state's life tenure. The probe also saw 79 bench cards that printed the philosophy label twice. Opened https://www.brennancenter.org/our-work/analysis-opinion/life-tenure-rarity-state-supreme-courts (updated 2 Oct 2024): 47 states use fixed terms, only Rhode Island gives its justices life tenure, Massachusetts and New Hampshire have a mandatory retirement age of 70, and 31 states impose age limits (most common age 70).
   - Pass 3 — Fixed: state retirement rules contradicted the opened page. Massachusetts and New Hampshire now retire justices at 70; Rhode Island gives life tenure and no longer gets the hidden 50%/quarter age-72 retirement hazard; `ctSelText()` now says “mandatory retirement age of 70” for MA/NH and “hold the seat for life” for RI. Test: `tests/court-retirement-age.test.js` (4 tests; fails before fix, passes after).
   - Still wrong (not fixed): the other states' mandatory retirement ages still use the generic age-72 hazard (only MA, NH and RI were verified against the page); retirement news says "appointed by a D governor" for justices who were elected by voters (`apt.by` is "the voters"); `cfWhy()` says "Senators objected" and the vacancy item says "Senate's middle" for state chambers (including the Nebraska Legislature); stale `blk` case ids on permanently void provisions after old cases are trimmed; the bench card repeats the philosophy label ("Age 64 · liberal" then "liberal · …").
   - Tests: pass 1 test and pass 2 test fail before their fixes and pass after. Focused court suite (108 tests): 105 pass, 0 fail, 3 skipped. Launcher pin test passes. (`tests/court-consensus.test.js` failed in pass 1 against the unmodified file too; it passed in this run.)
   - Pass 3 — Tests: `tests/court-retirement-age.test.js` (4 tests) fails on the unmodified `courts.js` and passes after the fix. Focused court suite (112 tests): 109 pass, 0 fail, 3 skipped. Launcher pin test (2 tests): passes.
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
