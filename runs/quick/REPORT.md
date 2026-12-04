# Republic QA report

Mode **quick** · 2026-12-04 22:50:49 · 7.2s · commit `eda4d8f` · 4 parallel jobs

> Automated checks find contradictions, crashes and implausible numbers. They are **not** evidence that the game is enjoyable, balanced, fair or visually polished; those judgements need a human playtest (see docs/QA.md, "What this does not prove").

**5 findings**: 0 new, 5 already in the backlog. 5 medium

## Coverage

- 9 careers, 108 simulated quarters (27 game years) across 9 strategies and 2 states
- 42 diagnostic checks run on each of 9 careers, repeatedly (every 4 quarters; render and save checks every 12)
- static checks over 55 source files, determinism replays, synthetic save-migration loads

## Root causes

Findings that share one defect. Fix the cause once; the symptoms disappear together.

### RC-relof-cache · Rendering recomputes and stores relationships (confirmed; 5 occurrences, 1 findings: QA-660731)

relOf(m) (office.js) writes `m.rel` as a side effect. After the first fix (Stories tab uses relPeek) the story card builder (story.js:34-35, used while drawing) still calls relOf on journalists and businesses. Because memory weights decay with the quarter, the stored value changes between a tick and the next render, so drawing the Stories tab changes saved state.

- **Where:** `src/story.js:34`, `src/story.js:35`, `src/office.js:relOf`
- **Evidence:** Rendering the Stories tab on idle/OH/D/105 at quarter 21 changes journalist J5 `rel` from 1 to 0.
- **Fix:** Make relOf pure (return the value, do not store), or refresh `rel` for everyone once per tick.
- **Backlog:** BL-007, BL-029

### RC-npc-bill-flood · NPC bill generation repeats the same agenda item (suspected; 19 occurrences, 3 findings: QA-1cf38f, QA-ee127b, QA-59ac08)

genBill (world.js) chooses an agenda item from the sponsor's beliefs without checking what is already moving in the chamber, so members who share an issue file identical provisions; the drafting desk's duplicate warning only guards the player.

- **Where:** `src/world.js:genBill`, `src/congress.js:fileBill`
- **Evidence:** A healthy 14-quarter game holds five identical 'Minimum Wage Act' bills in the Senate.
- **Fix:** Check the provision signature against live bills (the QA check shows the signature) and pick another item or cosponsor the existing bill.
- **Backlog:** BL-004

### RC-load-rederives-district · Loading a save re-derives a U.S. House or state-senate member's district and changes its name and industry (confirmed; 3 occurrences, 1 findings: QA-62baae)

loadText calls refreshDist() (sim.js:51). For offices 3 and 4 refreshDist rebuilds `me.dst` from the seated member's `ar` and `dist` and the archetype tables, but the district that was assigned when the player won the seat came from another path (career.js applyContest / seatPlayer). The two derivations disagree, so after a save and reload the player's district has a different name and industry (and the seated member's `dst` changes with it).

- **Where:** `src/sim.js:51`, `src/congress.js:213`, `src/career.js:121`
- **Evidence:** node tools/qa/qa.js repro --strategy=statesman --st=CA --pt=R --sd=149 --q=20 --check=save.roundtrip: U.S. House member's district changes from "Fox Run" (industry 3) to "Cedar Ridge" (industry 2) after saveText()/loadText().
- **Fix:** Make refreshDist idempotent: derive the district once at seating and store it; on load only validate it (never recompute for a seated member).
- **Backlog:** BL-028

## Known findings (tracked in docs/BACKLOG.md)

### QA-660731 · MEDIUM · interface · Rendering a screen changed the game or consumed random numbers

- **Check:** `disp.render-pure` (seen 5 times) · **Known:** BL-029 (open)
- **Expected:** Rendering must not create people, consume rnd() or mutate G (CLAUDE.md rule).
- **Actual:** rendering Stories changed saved state near: ...t","skep":0.6,"mem":[],"log":[],"scoops":0,"reg":0,"rel":0},{"id":"J5","nm":"Devon Nguyen"
- **Source:** `src/ui.js:57`
- **Reproduce:** `node tools/qa/qa.js repro --strategy=grassroots --st=OH --pt=D --sd=103 --q=0 --check=disp.render-pure`

### QA-1cf38f · MEDIUM · legislature · Two live bills in the same chamber do exactly the same thing

- **Check:** `leg.duplicate-bills` (seen 15 times) · **Known:** BL-030 (open)
- **Expected:** Filing a bill whose provisions are identical to one already moving through the same chamber is blocked or merged, whatever its title or sponsor.
- **Actual:** bills 14 "Health Access Act" and 80 "Health Access Act" (sponsors 1071, 1331) carry identical provisions in USS
- **Source:** `src/congress.js:45`, `src/drafting.js`
- **Reproduce:** `node tools/qa/qa.js repro --strategy=climber --st=TX --pt=R --sd=102 --q=12 --check=leg.duplicate-bills`

### QA-ee127b · MEDIUM · legislature · Two live bills in the same chamber do exactly the same thing

- **Check:** `leg.duplicate-bills` (seen 2 times) · **Known:** BL-030 (open)
- **Expected:** Filing a bill whose provisions are identical to one already moving through the same chamber is blocked or merged, whatever its title or sponsor.
- **Actual:** bills 35 "Infrastructure Jobs Act" and 70 "Infrastructure Jobs Act" (sponsors 1536, 1543) carry identical provisions in SH
- **Source:** `src/congress.js:45`, `src/drafting.js`
- **Reproduce:** `node tools/qa/qa.js repro --strategy=chaos --st=TX --pt=R --sd=104 --q=12 --check=leg.duplicate-bills`

### QA-59ac08 · MEDIUM · legislature · Two live bills in the same chamber do exactly the same thing

- **Check:** `leg.duplicate-bills` (seen 2 times) · **Known:** BL-030 (open)
- **Expected:** Filing a bill whose provisions are identical to one already moving through the same chamber is blocked or merged, whatever its title or sponsor.
- **Actual:** bills 51 "Safe Streets Act" and 52 "Safe Streets Act" (sponsors 92, 1535) carry identical provisions in SS
- **Source:** `src/congress.js:45`, `src/drafting.js`
- **Reproduce:** `node tools/qa/qa.js repro --strategy=comeback --st=TX --pt=R --sd=108 --q=12 --check=leg.duplicate-bills`
- **Scenario:** controlled (state was edited to reach a rare situation); confirm by natural play before treating as a player-visible defect.

### QA-62baae · MEDIUM · saves · Save and load do not reproduce the same game

- **Check:** `save.roundtrip` (seen 3 times) · **Known:** BL-028 (open)
- **Expected:** Loading a save into a fresh game and saving again produces identical state; the save fits in browser storage.
- **Actual:** reloaded game differs from the saved one at .G.me.dst.ind: 6 vs 5; .G.me.dst.nm: "Lakeside" vs "Maple Heights"; .G.me.dst.no: 4 vs 1
- **Source:** `src/sim.js:44`, `src/sim.js:51`, `src/sim.js:42`
- **Reproduce:** `node tools/qa/qa.js repro --strategy=congress --st=OH --pt=D --sd=107 --q=0 --check=save.roundtrip`
- **Scenario:** controlled (state was edited to reach a rare situation); confirm by natural play before treating as a player-visible defect.

## Strategy comparison

| Strategy | Runs | Quarters | Races won | Win % | Bills filed | Enacted | Decisions/yr (multi-option) | Slot use | Distinct text |
|---|---|---|---|---|---|---|---|---|---|
| legislator | 1 | 12 | 1/1 | 100 | 6 | 0 | 17.7 (16) | 31% | 68% |
| climber | 1 | 12 | 1/1 | 100 | 4 | 0 | 19.3 (17.7) | 67% | 69% |
| grassroots | 1 | 12 | 0/0 | 0 | 0 | 0 | 23.7 (19.3) | 100% | 65% |
| chaos | 1 | 12 | 1/1 | 100 | 3 | 0 | 24 (22.3) | 31% | 61% |
| governor (controlled) | 1 | 12 | 0/0 | 0 | 0 | 0 | 20.7 (18.3) | 17% | 68% |
| president (controlled) | 1 | 12 | 0/1 | 0 | 0 | 0 | 18 (16) | 33% | 78% |
| congress (controlled) | 1 | 12 | 1/1 | 100 | 0 | 0 | 17.3 (15.7) | 6% | 71% |
| comeback (controlled) | 1 | 12 | 0/1 | 0 | 0 | 0 | 14.3 (13.7) | 79% | 70% |
| statesman | 1 | 12 | 1/1 | 100 | 2 | 0 | 16 (14.7) | 98% | 70% |

## Backlog items against this run

| Item | Check | Key | Status | Occurrences |
|---|---|---|---|---|
| BL-011 | `obs.progress` |  | not seen in this run | 0 |
| BL-012 | `obs.repeat-*` |  | not seen in this run | 0 |
| BL-013 | `gui.dialog` |  | not seen in this run | 0 |
| BL-013 | `gui.no-name` |  | not seen in this run | 0 |
| BL-014 | `gui.focus-ring` |  | not seen in this run | 0 |
| BL-015 | `gui.tooltip` |  | not seen in this run | 0 |
| BL-016 | `gui.clipped` |  | not seen in this run | 0 |
| BL-017 | `gui.duplicate-id` |  | not seen in this run | 0 |
| BL-017 | `gui.small-target` |  | not seen in this run | 0 |
| BL-017 | `gui.tiny-text` |  | not seen in this run | 0 |
| BL-019 | `obs.easy-*` |  | not seen in this run | 0 |
| BL-013 | `gui.dialog-focus` |  | not seen in this run | 0 |
| BL-020 | `mem.premature` |  | not seen in this run | 0 |
| BL-022 | `pos.unique` | `multi:S` | not seen in this run | 0 |
| BL-022 | `pos.player-seat` |  | not seen in this run | 0 |
| BL-022 | `leg.committees` | `mem-dup` | not seen in this run | 0 |
| BL-024 | `ct.bench` | `also-` | not seen in this run | 0 |
| BL-025 | `ct.cases` | `ref-law` | not seen in this run | 0 |
| BL-026 | `disp.stale` | `past:` | not seen in this run | 0 |
| BL-027 | `pos.eligible` | `gov-terms` | not seen in this run | 0 |
| BL-028 | `save.roundtrip` |  | reproduces | 3 |
| BL-029 | `disp.render-pure` |  | reproduces | 5 |
| BL-030 | `leg.duplicate-bills` |  | reproduces | 19 |

"Not seen" is not proof of a fix: it is a candidate for removal from tools/qa/known-issues.json once `node tools/qa/qa.js verify` confirms it on the wider matrix and the cause has been read in the source.

## Time per stage

- static checks: 1.9s
- careers and scenarios: 5.3s

## Limits of this run

- Graphical checks were not run in this mode (use --gui or run full).
- Controlled scenarios (governor, president, congress, comeback) edit state once to reach rare situations; their findings are labeled and need natural-play confirmation.
- Careers are scripted by simple strategies, not people: unfun or confusing gameplay is invisible to them.
- Migration tests use synthetic downgrades of current saves; real archived old saves are not available.
- The headless game has no layout engine: visual and layout checks only happen in the graphical stage.
