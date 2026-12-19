# CAREER-FIX-1219 — Election filing repair evidence

Mission: CAREER-FIX-1219 (dispatch NEXT-1219-v2). Assignment comments: #65 `7872548495`, `7872655382`.
Branch: `freebuff/career-filing-fix-1219`. Owner: `fb2-career-fix-1219`.
Base: `c42c7868c9008968498d17ef0e697bd3565adfd9` (latest TECH-QD #386 head at branch time).
No production merge; no spending; no production data writes.

## Repair

`src/career.js` only:

- `kindFor(yr)` for State Senate now checks the target calendar seat (`calSeatM("ss", yr)`) and handles states with no Senate (`!G.sen.length`). The old check used `seatUpC(G.home, "SS", yr, G.me)` (player's current class), while `avail("ss", yr)` and `buildContest` use the target class. This made the office card available and then silently converted the declared `ss` run into a House `seat` run, producing a false `G.fld`/mismatch and a bogus House ballot.
- Target seat selection is preserved: `avail("ss", nx)` / `kindFor` use `raceSeat("ss", yr)` / `calSeatM("ss", yr)`, matching `buildContest`. The fix does not create a ballot when no target seat is on the ballot.
- `setRun` now performs all validation (hold, open, known office, availability, deadline, legal eligibility) and the held-nomination refusal BEFORE any write to `G.me.nr`, `G.run`, `G.cst` or `G.camp`. A same-race repeat remains a no-op even when nomination is held; any other refused switch leaves the sit-out marker and all state unchanged.

No RNG, threshold, calendar, or simulation changes. Saves/assets/pins preserved.

## Unit and focused checks

- `tests/career-fix-1219.test.js`: 7/7 pass. Covers all trigger states/parties, target seat + genuine registration, no-seat/off-cycle/unqualified/no-funds/deadline/held-nomination atomic refusals, repeat declaration no duplicate, save/load round trip, refusal after load, and natural FL/R win -> `State Senator` (`off=3`) and OH/R loss -> `Former official` (`off=-1`) via the real `elect()` resolver.
- Existing focused suites: 52/52 pass (`audit4`, `calendar`, `campaign-lifecycle`, `ch66-election-lifecycle`, `career-coverage`).
- Evidence checks: `tests/career-fix-1219-evidence.test.js` pins panel hash, base/branch/owner, exact source tree hash, clean raw runs, registration checks, save parity, natural outcomes and summary denominators.

## Real-UI frozen panel

Panel: `docs/career-fix-1219/panel.json`, SHA-256 `510ebb023147ce6c25cbbf2610f14b565dc5b6d8ad213e8258f4fe7c6ad114bf`.
Artifact: exact worktree `index.html` + `src/*.js` (Playwright opens it directly; `#368` artifact NOT used). Entry SHA-256 `3eeb5f701e14a953585da1529de67c0a4c7a23f4fc21cfb3533836cc1306235b`; source tree SHA-256 `930b348134589a4c61d47d80fd2b6a49ec97ea34ac4c8fea604a735007ee403a`.
Wizard profile fixed in every case: Jordan Ellis, age 40, teacher, education+health, safe district, State House start. Only real wizard clicks/typing and real UI controls; the harness uses read-only `page.evaluate` snapshots.

Cases at q23 (target election 2034):

| Case | State/Party/Seed | Old trigger (avail ss true, player-class check false) | Result |
| --- | --- | --- | --- |
| fl-r-9103 | FL/R/9103 | yes, target 1551 class 1 | Registered legitimate State Senate (`ss`, campaign id 12, target seat matches), save parity exact, lost 2034 primary, left House seat -> Former official |
| oh-r-9105 | OH/R/9105 | yes, target 41 class 1 | Registered (`ss`, id 12), save parity exact, lost primary, Former official |
| tx-d-9105 | TX/D/9105 | yes, target 1561 class 1 | Natural blocked filing: 852 of 1,000 signatures collected before the real deadline with 4-slot budget; no filing, no state change, save parity exact |
| mn-d-9105 | MN/D/9105 | yes, target 1561 class 1 | Registered (`ss`, id 12), save parity exact, lost primary, Former official |
| nv-d-9105 | NV/D/9105 | yes, target 1551 class 1 | Registered (`ss`, id 12), save parity exact, lost primary, Former official |
| ne-d-9105 | NE/D/9105 | control, `G.sen.length=0` | No-state-Senate refusal shown; no Declare candidacy control; state unchanged, save parity exact |

The old trigger condition at q23 is observed in all 5 trigger cases (`seatUpTarget=true`, `seatUpMe=false`), and in the repaired source all 4 eligible filers register to `ss` with `targetMatchesCampSeat=true`, `fl=1`, `registered=true`, `mismatch=false`, `kindForIsSS=true`. The TX case cannot reach the ballot under the fixed policy: 852/1,000 signatures by the real q28 deadline; it is reported as natural-blocked, not as a success or failure.

### Exact denominators (from `summary.json`)

- Panel cases: 6; wizard completed: 6; trigger cases: 5; no-seat controls: 1.
- Old trigger observed: 5/5 trigger cases; `seatUpTarget=true` 5/5; `seatUpMeOld=false` 5/5.
- Legitimate registrations: 4/5 trigger cases; natural blocked filing: 1/5 (TX D, 852/1000); no-seat refusal observed: 1/1 control.
- Filers with target seat match: 4/4; false mismatch in final runs: 0/4.
- Save/load pairs: 10 total, 10/10 exact `saveText` hash + fields + registration (4 post-registration, 4 post-outcome, 1 post-natural-block, 1 no-seat control). Each pair saves in slot 2, advances one real quarter ($q+1$), loads slot 2, checks `loadedQ=q`, then advances again for the next step.
- Registered elections attempted: 4; election nights observed: 4; primary losses: 4; general-election losses: 4; higher-office wins: 0; winners leaving office after loss: 4.
- Natural blocked filings: 1 (TX D); final failures: 0; page errors: 0; console errors: 0.

### Honest limits

- All four filers lost the 2034 primary under the fixed campaign policy (fundraise only) and then left their House seat because the House seat was on the same ballot. No natural higher-office win occurred in the real-UI panel; the win progression to `State Senator` is verified by the focused unit fixture using the same real `elect()` resolver and no forced RNG.
- FL seed 9103 is used instead of 9105 because FL 9105 no longer satisfies the old q23 trigger in the repaired source (its q23 target is class 0 with `avail(ss)=0`). The failed FL 9105 setup attempt is retained under `raw/attempts-panel-v1/` and its screenshots under `shots/attempts-panel-v1/`. The first version of the panel also had an off-by-five wizard age slider; the corrected harness drives the real slider to age 40 by reading `inputValue()` and using arrow keys (age at q23 is 45 after elapsed years; eligibility minimum is 25).
- The TX D raw failure from the first harness version (before natural-block recording) and the NE control assertion bug are retained under `raw/attempts-panel-v2/`; neither is counted as final evidence.
- Real-UI refusal atomicity witnesses cover the no-seat refusal and natural blocked TX filing; deadline, unqualified/no-funds, and held-nomination atomicity are covered by the focused unit tests with before/after state hashes.

## Reproduce

From `C:/Users/dquan/Projects/Republic-career-fix` (worktree, branch `freebuff/career-filing-fix-1219`):

```bash
node --test tests/career-fix-1219.test.js tests/career-fix-1219-evidence.test.js
node --test tests/audit4.test.js tests/calendar.test.js tests/campaign-lifecycle.test.js tests/ch66-election-lifecycle.test.js tests/career-coverage.test.js
NODE_PATH="C:/Users/dquan/Projects/Republic/node_modules" node tools/qa/career-fix/career-fix.cjs --all
node tools/qa/career-fix/summarize.cjs
node tools/qa/career-fix/receipts.cjs
```

The harness writes each raw run to `docs/career-fix-1219/raw/<case>.json` and screenshots to `docs/career-fix-1219/shots/<case>/`. `summary.json` and `summary.csv` are generated from raw runs; `receipts.json` and `screenshot-manifest.json` hash all final evidence and retained attempts.

## Files

- Repair: `src/career.js`.
- Tests: `tests/career-fix-1219.test.js`, `tests/career-fix-1219-evidence.test.js`.
- Harness: `tools/qa/career-fix/career-fix.cjs`, `summarize.cjs`, `receipts.cjs`.
- Frozen panel + summary: `docs/career-fix-1219/panel.json`, `summary.json`, `summary.csv`, `receipts.json`, `screenshot-manifest.json`.
- Final raw: `docs/career-fix-1219/raw/{fl-r-9103,oh-r-9105,tx-d-9105,mn-d-9105,nv-d-9105,ne-d-9105}.json`.
- Retained failed attempts: `docs/career-fix-1219/raw/attempts-panel-v1/fl-r-9105.json`, `docs/career-fix-1219/raw/attempts-panel-v2/{tx-d-9105,ne-d-9105}.json`, plus their screenshots under `docs/career-fix-1219/shots/attempts-*`.
- Draft PR and issue receipts are posted to #65/#63 and the PR; no production merge or spending.
