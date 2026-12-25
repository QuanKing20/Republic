# Freebuff polish: courts (passes 1 and 2)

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

## Pass 2 (2026-12-25)

### What I checked

- Re-read `desktop-preview/src/courts.js`, the Courts tab in `govui.js`, and the confirmation helpers in `exec.js`.
- Played 10 scripted careers again in the same 10 states (both parties, all five court-selection methods), 100 quarters each. Result: 0 runtime errors, 182 seated judicial nominees with printed age equal to seated age, 32 closed cases. One appeals ruling was reversed at a higher level.
- Opened and saved these real-world pages:
  - https://www.brennancenter.org/our-work/analysis-opinion/life-tenure-rarity-state-supreme-courts — 47 states use fixed terms; 31 states impose mandatory retirement ages (most common age is 70); Massachusetts and New Hampshire require retirement at 70; only Rhode Island grants life tenure.
  - https://www.courts.michigan.gov/siteassets/publications/benchbooks/appeals-opinions/appeals-opinions.pdf?r=1 — a decision that has been fully reversed is no longer binding precedent.

### What I found

Worst problem in this pass: **a reversed appeals ruling stayed in the precedent list and still shaped later cases.**

`ctAdv()` added a new precedent entry at appeals and again at the Supreme Court. When the Supreme Court reversed the appeals ruling, both entries stayed in `G.ct.pr`. `ctPrecN()` counted both: the reversed appeals ruling counted at half weight in the old direction, and the Precedent card reported both an upheld and a struck ruling. Real-world rule: a reversed decision is no longer binding precedent.

### The fix

- `desktop-preview/src/courts.js`: each precedent entry now records its case id (`cid`), and a higher-tier ruling in the same case removes the earlier entry for that case before adding the new one.
- Added `tests/court-precedent-reversal.test.js` (OH and TX). It forces an appeals strike and a Supreme Court uphold, then checks that only the Supreme Court ruling remains, that `ctPrecN()` equals the full Supreme Court weight (not half), and that the Precedent card shows `1 upheld` and `0 struck`. It failed before the fix and passes after.
- Re-pinned `desktop-preview/tools/runtime-profile/inventory.json` and `INVENTORY_SHA` in `launch.cjs`. `tests/launcher-inventory-pin.test.js` passes.

### Still wrong (seen, not fixed)

- `ctBench()` gives every state justice a 50% chance per quarter to retire once they turn 72. This applies to every state, including Rhode Island (life tenure in the source page), and ignores the 70 retirement age in Massachusetts and New Hampshire.
- Retirement news for a justice elected by voters says "appointed by a D governor" when their party matches the governor's party.
- `cfWhy()` says "Senators objected" and the vacancy item says "Senate's middle" for state chambers, including the Nebraska Legislature.
- Old `blk` entries on permanently void provisions keep pointing at case ids that were trimmed from `G.ct.cs`.
- The bench card prints the philosophy label twice ("Age 64 · liberal" on one line, then "liberal · precedent-minded").

### Tests run

- New test: `node --test tests/court-precedent-reversal.test.js` — fails before the fix, passes after.
- Focused court suite (court/courts/m7/nominee/confirmation/successor tests, 108 tests): 105 pass, 0 fail, 3 skipped.
- `node --test tests/launcher-inventory-pin.test.js` — passes.

### What I did not check (both passes)

- I did not run the complete project test suite; I ran the focused court tests, the new tests and the launcher pin test.
- I did not look at the Court screen in a browser or review screenshots for these changes.
- I did not re-check each state's supreme court selection rule against its own official court website. The existing table has a research note that already marks those rows "to verify".

## Pass 3 (2026-12-25)

### What I checked

- Re-read `desktop-preview/src/courts.js`, the Courts tab in `govui.js`, and the court nomination and confirmation paths in `exec.js`. Listed the rules, numbers and choices: the `CTSEL` table, case stages (injunction, trial, appeal, Supreme Court), retirement hazards, precedent weights, argument fit, nominations and confirmations.
- Played 10 scripted careers in OH, TX, CA, AL, MA, NJ, VA, SC, GA and MI (both parties, all five selection methods), 100 quarters each, plus a Rhode Island career. Result: 0 runtime errors. In the Rhode Island career, 5 state justices left the bench at ages 70–72, even though Rhode Island gives life tenure. The probe also saw 79 bench cards that printed the philosophy label twice.
- Opened and saved https://www.brennancenter.org/our-work/analysis-opinion/life-tenure-rarity-state-supreme-courts (updated 2 Oct 2024): 47 states use fixed terms; only Rhode Island gives its justices life tenure; Massachusetts and New Hampshire have a mandatory retirement age of 70; 31 states impose mandatory age limits, most commonly 70.

### What I found

Worst problem in this pass: **the state retirement rules contradicted the opened page.**

`ctBench()` gave every state justice the same hidden retirement hazard: a 50% chance each quarter to leave once they turn 72. That forced Rhode Island justices out despite life tenure, and it let Massachusetts and New Hampshire justices serve past their mandatory retirement age of 70. `ctSelText()` also said all term-0 appointment states serve "to the mandatory retirement age" without naming 70, and said the same for Rhode Island.

### The fix

- `desktop-preview/src/courts.js`: Massachusetts and New Hampshire state justices now retire at 70. Rhode Island state justices have no age-based retirement hazard (life tenure). Other states keep the existing age-72 hazard because their individual ages were not verified. `ctSelText()` now says "mandatory retirement age of 70" for MA and NH and "hold the seat for life" for RI.
- Added `tests/court-retirement-age.test.js` (4 tests for MA, NH, RI and the selection text). Each test failed on the unmodified `courts.js` and passes after the fix.
- Re-pinned `desktop-preview/tools/runtime-profile/inventory.json` and `INVENTORY_SHA` in `launch.cjs`. `tests/launcher-inventory-pin.test.js` passes (2 tests).

### Still wrong (seen, not fixed)

- Other states' mandatory retirement ages still use the generic age-72 hazard. Only MA, NH and RI were verified against the page.
- Retirement news says "appointed by a D governor" for justices who were elected by voters (`apt.by` is "the voters").
- `cfWhy()` says "Senators objected" and the vacancy item says "Senate's middle" for state chambers, including the Nebraska Legislature.
- Old `blk` entries on permanently void provisions keep pointing at case ids trimmed from `G.ct.cs`.
- The bench card prints the philosophy label twice ("Age 64 · liberal" then "liberal · …"); the probe saw 79 such cards.

### Tests run

- New test: `node --test tests/court-retirement-age.test.js` — fails before the fix (MA and NH: seat still filled at 70; RI: justice leaves at 75; text lacks the rule), passes after (4/4).
- Focused court suite: 112 tests, 109 pass, 0 fail, 3 skipped.
- `node --test tests/launcher-inventory-pin.test.js` — passes (2/2).
- Did not run the complete project test suite, and did not view the Court screen in a browser.

## Pass 4 (2026-12-25)

### What I checked

- Re-read `desktop-preview/src/courts.js`, the Courts tab in `govui.js`, and the court nomination and confirmation paths in `exec.js`/`congress.js`. Listed the rules, numbers and choices: the `CTSEL` table, case stages, retirement hazards, precedent weights, argument fit, and nominations and confirmations.
- Played 10 scripted careers in OH, TX, CA, AL, MA, NJ, VA, SC, GA and MI (both parties, all five selection methods), 100 quarters each: 0 runtime errors. The probe saw 4 retirement news items that called a voter-elected justice "appointed by a D/R governor" and 9 bench cards that said "appointed YYYY by the voters".
- Checked the election rule against https://www.brennancenter.org/our-work/analysis-opinion/life-tenure-rarity-state-supreme-courts (updated 2 Oct 2024): most state supreme court justices serve fixed terms and are reselected by the voters, not appointed by a governor for life.

### What I found

Worst problem in this pass: **justices elected by the voters were described as appointed.**

`ctBench()` built the retirement news with `j.p==ch.p ? "appointed by a "+j.apt.p+" governor" : "appointed by "+j.apt.by`. When an elected justice shared the governor's party, the news said a governor appointed them. When the parties differed, it said "appointed by the voters". The bench card always said "appointed YYYY by the voters" for elected justices.

### The fix

- `desktop-preview/src/courts.js`: the retirement news now says "elected by the voters" when `apt.by` is "the voters".
- `desktop-preview/src/govui.js`: the bench card now says "elected YYYY" for those justices instead of "appointed YYYY by the voters".
- Added `tests/court-elected-justice-text.test.js` (4 tests: OH, TX, GA retirement news and the bench card). All 4 failed before the fix and pass after.
- Re-pinned `desktop-preview/tools/runtime-profile/inventory.json` (both `src/courts.js` and `src/govui.js`) and `INVENTORY_SHA` in `launch.cjs`. `tests/launcher-inventory-pin.test.js` passes (2 tests).

### Tried and undone

I tried a 50-state retirement-age table from Ballotpedia. It changed the seeded simulation and made the existing `tests/court-confirmation-balance.test.js` fail (34 failed votes of 134, over the 25% limit). I undid that change; it is not in this commit. Other states still use the generic age-72 hazard.

### Still wrong (seen, not fixed)

- Other states' mandatory retirement ages still use the generic age-72 hazard. Only MA, NH and RI have verified rules.
- `cfWhy()` says "Senators objected" and the vacancy item says "Senate's middle" for state chambers, including the Nebraska Legislature.
- Old `blk` entries on permanently void provisions keep pointing at case ids trimmed from `G.ct.cs`.
- The bench card prints the philosophy label twice ("Age 64 · liberal" then "liberal · …"); the probe saw 73 such cards.

### Tests run

- New test: `node --test tests/court-elected-justice-text.test.js` — fails before the fix, passes after (4/4).
- Focused court suite: 116 tests, 113 pass, 0 fail, 3 skipped.
- `node --test tests/launcher-inventory-pin.test.js` — passes (2/2).
- Did not run the complete project test suite, and did not view the Court screen in a browser.

## Pass 5 (2026-12-25)

### What I checked

- Re-read `desktop-preview/src/courts.js`, the Courts tab in `desktop-preview/src/govui.js`, and the court nomination and confirmation helpers in `desktop-preview/src/exec.js`. Listed the `CTSEL` table, case stages, retirement hazards, precedent weights, arguments, and nominations.
- Played 10 scripted careers in VA, SC, NE, OH, TX, CA, MA, NJ, GA and MI (both parties, all five selection methods), 80 quarters each: 0 runtime errors. In VA and SC (legislative election) the probe saw 962 bench cards say “appointed YYYY by Governor …” and initial history say “Appointed to the … by Governor …”. Replacement justices there had history “Confirmed to the …” while the news said “elected by the legislature”. In CA (merit selection) a governor's replacement appointee was marked “Confirmed to the …” although no confirmation vote is held.
- Opened and saved https://www.brennancenter.org/our-work/research-reports/how-state-judges-are-selected (published 21 Apr 2026): “Two states, Virginia and South Carolina, provide for the direct selection of judges by the state legislature”; 14 merit-selection states have the governor choose from a nominating commission list, and 14 appointment states require confirmation by the legislature or another body.

### What I found

Worst problem in this pass: **justices chosen by the legislature were described as appointed by the governor.**

The game uses legislative election for VA and SC (`lg`), but `ctInit()` built their initial benches with a governor as the appointer, so every bench card said “appointed YYYY by Governor …” and the history said “Appointed … by Governor …”. `ctSeat()` always set `apt.by` to a governor and wrote “Confirmed to the …” for every state seat, including legislative-election states and merit-selection states that hold no confirmation vote. Retirement news in VA and SC named the governor as the source of the seat and said the governor would name a successor.

### The fix

- `desktop-preview/src/courts.js`: initial benches in legislative-election states record `apt.by="the legislature"` with history “Elected to the … by the legislature”. `ctSeat()` records `apt.by="the legislature"` and history “Elected … by the legislature” for those states, records `apt.by="Governor …"` with “Appointed … by Governor …” for other non-confirmation state methods (pe, ne, mr), and keeps “Confirmed …” only for confirming states and the federal bench. Retirement news says “elected by the legislature” and “The legislature will elect a successor” in legislative-election states.
- `desktop-preview/src/govui.js`: bench cards for those justices say “elected YYYY by the legislature”.
- Added `tests/court-legislative-election-text.test.js` (7 tests: VA and SC initial bench, replacement justice, retirement news; CA merit-selection history). All 7 failed before the fix and pass after. Re-pinned `desktop-preview/tools/runtime-profile/inventory.json` and `INVENTORY_SHA` in `launch.cjs`.

### Tests run

- New test: `node --test tests/court-legislative-election-text.test.js` — fails before the fix (7/7), passes after (7/7).
- Focused court suite (126 tests): 123 pass, 0 fail, 3 skipped.
- `node --test tests/launcher-inventory-pin.test.js` — passes (2/2).
- The same 10-career probe after the fix saw 0 “appointed … by Governor” bench cards in VA and SC (was 962) and 0 runtime errors.

### Still wrong (seen, not fixed)

- Other states' mandatory retirement ages still use the generic age-72 hazard. Only MA, NH and RI have verified rules.
- `cfWhy()` says “Senators objected” and the vacancy item says “Senate’s middle” for state chambers, including the Nebraska Legislature.
- Old `blk` entries on permanently void provisions keep pointing at case ids trimmed from `G.ct.cs`.
- The bench card prints the philosophy label twice (“Age 64 · liberal” then “liberal · …”).
- An interim appointee in an election state who later wins an election still shows “appointed … by Governor”.

### What I did not check (this pass)

- I did not run the complete project test suite, and I did not view the Court screen in a browser.

### What I did not check (pass 5)

- I did not run the complete project test suite, and I did not view the Court screen in a browser.

## Pass 6 (2026-12-25)

### What I checked

- Re-read `desktop-preview/src/courts.js`, the Courts tab in `desktop-preview/src/govui.js`, and the court nomination helpers in `desktop-preview/src/exec.js`. Listed the `CTSEL` table, case stages, retirement hazards, precedent weights, arguments and nominations.
- Played 10 scripted careers in OH, TX, CA, AL, MA, NJ, VA, SC, GA and MI (both parties, all five selection methods), 80 quarters each: 0 runtime errors.
- The probe rendered both benches every quarter. It saw 12,916 bench cards print the philosophy label twice (“Age 64 · liberal” then “liberal · textualist”) across 800 snapshots, in every state and on both benches. It also saw 167 stale `blk` case ids out of 1,321 on permanently void provisions in the last snapshot (MI).

### What I found

Worst problem in this pass: **the bench card printed each justice’s philosophy label twice.**

`benchH()` in `govui.js` printed `Age ${age} · ${ph(m.ph)}` on the meta line and then `${ph(m.ph)} · ${METH[m.me]}` on the next line. Every card on the Courts tab repeated the same label, and the probe counted 12,916 such cards. The stale `blk` ids are deeper in the lawbook and less visible, so they stay on the list.

### The fix

- `desktop-preview/src/govui.js`: the second line now starts with the method (`${METH[m.me]}`). The philosophy label stays on the meta line with the age because one layout hides the second line. No rule or number changed; the seeded simulation is untouched.
- Added `tests/court-bench-card-label.test.js` (2 tests: OH and VA state benches). Each test checks that every card names the philosophy label once and still keeps the label on the age line with the method on the next line. Both failed before the fix and pass after. A separate 20-career probe (10 states, both parties, 80 quarters each) saw 2,836 of 2,836 state bench cards repeat the label before the fix and 0 after, with 0 runtime errors.
- Re-pinned `src/govui.js` in `desktop-preview/tools/runtime-profile/inventory.json` and `INVENTORY_SHA` in `launch.cjs`. `tests/launcher-inventory-pin.test.js` passes (2 tests).

### Still wrong (seen, not fixed)

- Other states’ mandatory retirement ages still use the generic age-72 hazard. Only MA, NH and RI have verified rules.
- `cfWhy()` says “Senators objected” and the vacancy item says “Senate’s middle” for state chambers, including the Nebraska Legislature.
- Old `blk` entries on permanently void provisions keep pointing at case ids trimmed from `G.ct.cs` (167 of 1,321 in the last pass 6 snapshot).
- An interim appointee in an election state who later wins an election still shows “appointed … by Governor”.

### Tests run

- New test: `node --test tests/court-bench-card-label.test.js` — fails before the fix (2/2), passes after (2/2).
- Focused court suite (128 tests): 125 pass, 0 fail, 3 skipped.
- `node --test tests/launcher-inventory-pin.test.js` — passes (2/2).
- Did not run the complete project test suite, and did not view the Court screen in a browser.
