# Freebuff polish: courts (pass 1)

Date: 2026-12-25
Branch: `freebuff/polish` (started from `claude/good-build-c221827e`)

## What I did

- Created `docs/freebuff/PROGRESS.md` with the twelve systems in order, all marked "not started".
- Started on the first system: **courts**.
- Read `desktop-preview/src/courts.js`, the Courts tab in `desktop-preview/src/govui.js`, and the court-nomination paths in `desktop-preview/src/exec.js` and `desktop-preview/src/congress.js`.
- Listed the rules, numbers and choices in the courts system: seven state selection methods from `CTSEL` (pe/ne/mr/ap/lg), nine federal seats, state seat counts and terms, vacancy and retirement hazards, three-judge appeals, full-bench Supreme Court, injunctions, partial invalidation, precedent, arguments, and the nomination and confirmation steps.
- Played ten scripted careers in ten states, both parties: OH (D), TX (R), CA (D), AL (R), MA (D), NJ (R), VA (D), SC (R), GA (D), MI (R). This covers all five selection methods: partisan election, nonpartisan election, commission appointment with retention, appointment with confirmation, and legislative election. Each career ran 90–120 quarters: legislator first, then governor, and president for two careers. The script answered court argument items and judicial vacancy items and checked for runtime errors, bad numbers, impossible ages, missing cases and bad text.
- Checked the federal court rules against an official page I opened: U.S. Courts, "Supreme Court Procedures", https://www.uscourts.gov/about-federal-courts/educational-resources/about-educational-outreach/activity-resources/supreme-court-procedures — nine Justices, appointed by the President, confirmed by the Senate, and holding office during good behavior. The game matches this: nine federal seats and presidential nomination with Senate confirmation.

## What I found

Worst problem: **the judicial vacancy item printed a fake age for each nominee.**

`ctNom()` built the inbox body with `age ${48+Math.floor(rnd()*14)}` for each candidate. That number was rolled when the item text was written. It did not use the candidate's real age (their birth year, from `ageOf(m)`). A player choosing a justice saw one age in the vacancy item and a different age on the bench after appointment. The printed age could also be years away from the real one, which matters because age affects retirement and how long a justice serves. The same expression also consumed three random numbers while writing text.

## The fix

- `desktop-preview/src/courts.js`: the vacancy body now prints `${ageOf(m)}` for each nominee. No rule or number was changed.
- Added `tests/court-nominee-age.test.js`. It builds a judicial vacancy item in four states (OH, TX, NJ, GA) and asserts that every printed age equals the nominee's real age. It failed before the fix (`OH: Boris Kim is 52, the item says 57`) and passes after.
- Re-pinned the desktop runtime: `desktop-preview/tools/runtime-profile/inventory.json` and `INVENTORY_SHA` in `launch.cjs` after the `src/courts.js` edit. `tests/launcher-inventory-pin.test.js` passes.

## Still wrong (seen but not fixed in this pass)

These were found by reading and probing, and are left for later passes:

- `ctBench()` gives every state justice a 50% chance per quarter to leave once they turn 72 (`a>=72&&lv=="S"?.5:0`). The written research note says mandatory retirement ages are not modeled, and the Court tab text does not tell the player about this rule.
- An appeals ruling that is later reversed by the Supreme Court stays in the precedent list and still counts toward `ctPrecN()` (at half weight). Reversed precedent should not bind later cases.
- `cfWhy()` always says "Senators objected mainly to …" even when the confirming chamber is a state senate or the Nebraska Legislature.
- Closed cases older than 24 quarters are removed from `G.ct.cs`, but old `blk` entries (for provisions that stay void) keep pointing at the removed case id. The invalidation itself still works; the reference is just stale.

## Tests run

- New test: `node --test tests/court-nominee-age.test.js` — fails before the fix, passes after.
- Focused court suite (17 files, 91 tests): 90 pass, 1 fails. The failure is `tests/court-consensus.test.js` ("the chamber that confirms is controlled by the other party"). I checked it against the unmodified branch version of `desktop-preview/src/courts.js` and it fails there too, so it is not caused by this change.
- `node --test tests/launcher-inventory-pin.test.js` — passes.

## How to reproduce

Run the new test from the repo root:

    node --test tests/court-nominee-age.test.js

A manual check in the game: start a career as governor in Ohio, let a state Supreme Court vacancy arise, and open the vacancy item. The age shown for each nominee before appointment now equals the age on their bench card after appointment. Before the fix they differed.

## What I did not check

- I did not run the complete project test suite; I ran the focused court tests, the new test and the launcher pin test.
- I did not look at the Court screen in a browser or review screenshots for this change.
- I did not re-check each state's supreme court selection rule against its own official court website. The existing table has a research note that already marks those rows "to verify".
