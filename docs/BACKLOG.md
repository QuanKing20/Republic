# QA backlog: defects, risk areas and validation coverage

Shared by the QA session, the core-gameplay session and ChatGPT. It lists **problems and test coverage only**; the feature catalog lives in `docs/FEATURES.md` / `docs/COMPLETION.md` and is not repeated here.

How to use it
- An item is a defect an automated check found (or a risk no check covers yet). `ID` is permanent; never reuse one.
- The QA tools read `tools/qa/known-issues.json`: a finding that matches an entry there is shown as **known** and does not fail CI. A **new** high/critical finding fails CI. When you fix an item, delete its entry from `known-issues.json` (the check then protects the fix) and move the item to "Fixed" below with the commit.
- Priority: **P0** corrupts the world or crashes; **P1** wrong rules or clearly wrong player-facing facts; **P2** inconsistency or accessibility; **P3** polish. Owner: **core** = gameplay session (owns `src/`), **qa** = QA session (owns `tools/qa`, `tests/qa-diag.test.js`), **any** = whoever touches the code first.
- Evidence comes from `node tools/qa/qa.js full --gui` at the commit this PR was made from. Re-run `node tools/qa/qa.js repro <id>` (the report prints the exact command) to reproduce a single finding. The QA session only documents defects in gameplay code; it does not change `src/`.
- Automated checks never show that the game is fun, fair or polished. Section "Not covered by automation" says what still needs a person.

## Open defects

| ID | Pri | Area | Defect (what is wrong, expected behavior) | Evidence / check | Suggested fix | Owner |
|---|---|---|---|---|---|---|
| BL-011 | P2 | Progression | Natural (non-controlled) climbers stay in their first office over 40 quarters: 0 of 6 careers reached a higher office. Blockers: "you must be N to run for U.S. House" (age), Senate/Governor fees and age. Expected: a player who starts young and plays well can reach at least Governor/Congress inside a normal long career; document the intended pace. | `obs.progress`, `node tools/qa/qa.js long` | Decide the intended career pace (a design call for core); then tune start ages/fees or add ladder rungs. Do not add success guarantees. | core |
| BL-012 | P2 | Narrative | Inbox/news repetition: only 37–41% of inbox and news lines are distinct after normalizing numbers and names (all strategies). Expected: repeated actions must not repeat the same paragraph (CLAUDE.md). | `obs.repeat-*` (observations) | List the most repeated normalized lines in the report; add variants or suppress repeats. | core |
| BL-013 | P2 | Accessibility | Dialogs (`aside.drawer`: Guide, Save and load, Person dossier) have no `role="dialog"`, do not take keyboard focus when they open, and several controls have no accessible name. | `gui.dialog`, `gui.dialog-focus`, `gui.no-name` | In `drawerH`/`openDw`: add `role="dialog" aria-modal="true" aria-label`, focus the first control, restore focus on `closeDw()`. Give icon-only buttons `aria-label` (Vote yea, Save & Load, guide items). | core |
| BL-014 | P2 | Accessibility | Several buttons show no visible focus indicator when tabbed to (first-day briefing close, tab buttons, "Open profile", person rows). | `gui.focus-ring` | Add a shared `:focus-visible` outline in `src/ui3.css`. | core |
| BL-015 | P2 | Interface | The top-bar approval chip (JOB APPROVAL 50%) has a `data-t` tooltip that shows nothing on hover, in several screens/viewports. Also confirm the 50% value is real and not a default shown to someone without an office (CLAUDE.md M18). | `gui.tooltip` key `span.chip` | Inspect `chip()` output for that chip: empty tooltip text, or tooltip hidden by the floating `#tip` logic at that position. | core |
| BL-016 | P3 | Interface | Press ticker text is cut off horizontally (2768 px of text in a 1184 px box) with no scrolling or wrapping. | `gui.clipped` | Wrap, truncate with an ellipsis and title, or make it scroll. | core |
| BL-017 | P3 | Interface | Polish list: 26 duplicated gradient/clip ids in portrait SVGs on one screen; 340×22 px age field at 420 px width; 10 px labels (NEW CAREER, JOB APPROVAL, NAME ID, INTEGRITY). | `gui.duplicate-id`, `gui.small-target`, `gui.tiny-text` | Unique ids per portrait instance; larger touch target; minimum 11–12 px labels. | core |
| BL-019 | P3 | Balance | Easy paths: the safe-seat "climber" strategy won 30 of 30 races, the organizer 22 of 23. Review whether re-election is too safe once district lean strongly favors the player. This is an observation, not proof of a defect (the bots are not skilled players). | `obs.easy-climber`, `obs.easy-organizer` | Human playtest of a safe seat vs a competitive seat; compare with `docs/research/polling.md`. | core |
| BL-020 | P2 | Memory | **Project memory recorded before success.** In a community project the opening decision ("share the stage", "open it without them") stores a memory about the opening immediately; the project can still stall afterward (`finish()` rolls success later). A stalled project would leave people remembering an opening that never happened. | Source reading: `src/projects.js:43-44` vs `finish`; check `mem.premature` (fires only if it happens in a run) | Record those memories inside `finish()` on success only. | core |
| BL-021 | P2 | Legislature | Executive-requested legislation credit is only partly verifiable: `leg.credit` reports a bill with `req=1` that was counted in the player's record, and an enacted player bill missing from it. No violation has been seen in natural runs; governor/president bots are controlled scenarios. | `leg.credit` | Playtest governor/president careers that ask the legislature for a bill; confirm who is credited and in which news line. | any |
| BL-022 | P1 | Elections | **A special election can seat the player a second time.** `STY.spe.step` (`src/stories.js`, ~line 347) seats `me` again when the player already returned to office by another route, so the player appears twice (`pos.unique` key `multi:S*`, `pos.player-seat`, `leg.committees` key `mem-dup`). Found by the natural `statesman` career. | `pos.unique`, `pos.player-seat`, `leg.committees` | Guard the step: end the story when `G.off>=0`. Root cause `RC-spe-unguarded`. | core |
| BL-024 | P1 | Courts | **A sitting justice became President while keeping the Supreme Court seat.** A federal justice appointed in quarter 7 (Devon Xiong, id 1603) is the sitting President at quarter 24 and still listed on the bench (`ct.bench` key `also-exec`). Justices are ordinary persistent people who can be drawn as candidates. | `ct.bench` | Exclude `jlv` people from candidate generation or vacate the seat when a justice wins another office. Root cause `RC-justice-in-pool` (suspected). | core |
| BL-025 | P2 | Courts | An open Supreme Court case keeps citing laws that are no longer in the states' law lists (case 4 cites law 92 of AL). `ctSet` skips a missing law silently, so a ruling can have no effect. | `ct.cases` key `ref-law` | Keep laws that open cases cite; report a missing law. `congress.js:172` is the suspected pruning. Root cause `RC-law-pruned-in-case` (suspected). | core |
| BL-026 | P3 | Interface | A "Supporters urge you to run again" inbox prompt names the election year 2036 while the game is in 2037 (prompts from q8 to q36 are still open for an idle player). Decision items must expire (CLAUDE.md audit 4). | `disp.stale` key `past:` | End the item when its election passes or office is lost. Root cause `RC-run-prompt-persists` (suspected). | core |
| BL-027 | P3 | Elections | NPC governors can serve a third and later consecutive term (e.g. Beth Carver of IL, term 3) because `govTick` retires a governor with `tr>=1` only half the time, while the player is limited to two in a row. Decide the rule (states differ) and apply it to everyone. Reopens the idea behind withdrawn BL-008 with the right field (`tr`). | `pos.eligible` key `gov-terms` | Per-state term limits from the research notes; apply in `govTick`. Root cause `RC-npc-terms-stochastic`. | core |
| BL-028 | P2 | Saves | **Loading a save changes the player's district.** For a U.S. House member the district name and industry differ after save and load ("Fox Run" industry 3 becomes "Cedar Ridge" industry 2); `loadText` calls `refreshDist()`, which re-derives the district differently from the one assigned at seating. BL-010 (`dst0`) is fixed; this is a different asymmetry. | `save.roundtrip` | Derive the district once at seating; on load only validate. Root cause `RC-load-rederives-district`. | core |
| BL-029 | P2 | Interface | Rendering the Stories tab still changes saved state: the story card builder `story.js:34-35` calls `relOf` on journalists and businesses, which stores `rel` (journalist J5 `rel` 1 becomes 0). The BL-007 fix covered only the direct call. | `disp.render-pure` | Use `relPeek` in `story.js:34-35`. Root cause `RC-relof-cache`. | core |
| BL-030 | P3 | Legislature | Residual duplicates after the BL-004 fix: 4 pairs of identical NPC bills in 77 runs (e.g. "Taxpayer Relief Act" 233 and 241 with different sponsors; was 10,654 occurrences). Likely bills filed in the same quarter or the second-chamber transfer. | `leg.duplicate-bills` | Compare against bills filed earlier in the same tick too. | core |
| BL-031 | P1 | Elections | **An NPC holds a U.S. House seat and the Presidency at the same time.** Casey Fitzgerald (id 50151, a story person) is both USH member and President at q40 of `legislator` CA/R seed 150. Found by the full run of the QA laboratory (check `pos.unique` key `multi:USH+President`). Same family as BL-022/BL-024: a person elected to a new office is not removed from the old seat. | `pos.unique` | Retire the member from the House seat (`retire`/`seatIn`) when they take the presidency. Repro: `node tools/qa/qa.js repro --strategy=legislator --st=CA --pt=R --sd=150 --q=40 --check=pos.unique`. | core |
| BL-032 | P2 | Legislature | **Bills killed because the player left the chamber stay on the live calendar.** When the player leaves the State House (OH, D, seed 1, q7) every bill the player sponsored becomes `dead` ("The bill lost its sponsor when you left that chamber.") but is still in `G.bills` instead of being moved to `G.done`; `leg.bill-state` key `live-final`. Found by a property test, shrunk to 7 quarters and one action (`file`). | `prop.career-sound` (`leg.bill-state`) | Archive the bills when `kill()` is called from the sponsor-loss path (cf. `withdraw()` in `office.js:363`, which does it correctly). Repro: `node tools/qa/qa.js props --replay='{"prop":"career-sound","value":{"st":"OH","pt":"D","aff":"","sd":1,"start":"office","se":"comp","ix":0,"nm":"Pat Doe","q":7,"acts":["file"]}}'` | core |

## Fixed

- **BL-001** — Contest seat record used the player's `G.me` (no state/district) so winners were seated with no state; `campElection` now uses the real seat. Test: `tests/backlog.test.js`.
- **BL-002** — Same root cause as BL-001 (`(G.S[m.st]||h).mood` guard added).
- **BL-003** — Scandal resignations and displaced incumbents now `retire()` into the pool instead of vanishing.
- **BL-004** — NPC bill filing and the second-chamber transfer skip bills that duplicate a live bill (`provSig`); identical companion bills are set aside. Test: `tests/dupbill.test.js`.
- **BL-005** — `prunePool` shrinks long-retired people (memories, trimmed career) instead of deleting them, so caucus rosters and sponsors keep resolving.
- **BL-006** — The currency wording no longer exists in `congress.js`/`office.js`.
- **BL-007** — Stories tab uses the pure `relPeek` instead of `relOf`.
- **BL-008** — Governors' next-election field renamed `tm`→`gq`; `tm` now means terms served only.
- **BL-009** — `remember()` refuses empty text (weightless memories are dropped, others get a fallback line).
- **BL-010** — `refreshDist()` runs in `newGame` so `dst0` exists before the first save.
- **BL-018** — Spelling fixed to American English.
- **elec.night (found by `qa full`, no BL id)** — a landslide jurisdiction (DC, lean 78) reported a 102.2% share; `shareOf` now clamps the two-party share to 0.5–99.5. Test: `tests/backlog.test.js`.

## Round 2 verification (merged `main` with PR #32; `node tools/qa/qa.js verify`: 77 jobs plus browser at 4 sizes, 458 s)

Session 1 listed BL-001..010 and BL-018 as fixed and removed their `known-issues.json` entries, so any recurrence fails CI. Independent result:

| ID | Verified | Note |
|---|---|---|
| BL-001, 002, 003, 005, 006, 009, 018 | **confirmed fixed** | No finding anywhere in the matrix; static checks clean. |
| BL-008 | closed | Was a bug in the QA check (withdrawn). The real remainder is BL-027. |
| BL-004 | **mostly fixed** | 10,654 duplicates became 4 pairs; remainder is BL-030. |
| BL-007 | **partly fixed** | Stories still mutates state through `story.js:34-35`: BL-029. |
| BL-010 | **partly fixed** | `dst0` now exists, but save/load still changes the district: BL-028. |
| BL-020 | not seen | Source reads as fixed; keep the entry until a natural project run exercises it. |
| BL-022, BL-025 | not reproduced with the old repro, but the code is unchanged and the random stream has moved, so they stay open until the source is changed. |
| BL-011..017, 019 | reproduce | Unchanged. BL-024 reproduces 22 times. |

## Not covered by automation (needs a person)

- Whether a career is enjoyable, tense, fair and understandable; whether decisions feel meaningful; whether text reads well beyond the style-guide patterns we check.
- Visual design quality, portrait quality, color harmony, animation feel.
- Realism of institutions: the checks encode the documented rules in `docs/research/`, so an undocumented or wrong rule passes.
- Long-career emotional pacing; bot strategies are scripted and cannot judge it.
- Real hardware: the portrait pipeline on the owner's GPU, touch devices, screen readers (we check names/roles, not what a screen reader says).

## Coverage gaps worth closing (risk areas without a check)

| ID | Pri | Gap | Note |
|---|---|---|---|
| BL-100 | P2 | Presidential careers are reached only by a controlled scenario; no natural run gets there. | Clearly labeled "controlled" in reports. Revisit after BL-011. |
| BL-101 | done | Courts: bench, seat uniqueness and case references are checked (`ct.bench`, `ct.cases`). | Closed in round 2; found BL-024 and BL-025. |
| BL-102 | done | Energy, justice and foreign systems have rule checks (`en.grid`, `jus.state`, `for.state`). | Closed in round 2; deepen as research notes add rules. |
| BL-103 | done | The browser audit walks all wizard steps (Back/Continue, name, every option group), types in the drafting desk, answers a negotiation, and clicks every distinct control once per tab (also as a labeled governor). | Closed in round 2. |
| BL-104 | done | Stale labels: `disp.stale` compares tab text with the calendar (found BL-026). | Closed in round 2. |
