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
| BL-001 | P0 | Elections | A state's House delegation can be one seat short of its apportionment (TX seated 37, apportionment says 38). Expected: seats per state always equal the apportionment table. | `elec.chambers` key `ush-state`; `src/congress.js:16`, `src/campaign.js:29` | Find the code path that leaves a House seat unfilled or removes a member without seating a successor (`unseat` / `retire` / special election); fill from `G.pool` or call `seatIn`. | core |
| BL-002 | P1 | Campaign | `campElection(yr,out,mood)` throws `Cannot read properties of undefined (reading 'mood')` during `tick` in some careers (the unhandled exception aborts the quarter). | `play.exception` key `tick\|career.js:…mood`; `src/career.js:127` | Guard the missing election-night record (`out` undefined when the player did not run) before reading `.mood`. | core |
| BL-003 | P1 | Legislature | 40+ live or archived bills name a sponsor id that no longer resolves to a person (e.g. bill 226, sponsor 1317). Expected: sponsors are persistent people (CLAUDE.md: never delete people). | `leg.bill-state` key `sponsor`; `src/congress.js:fileBill`, `lawOf`, `src/campaign.js:retire` | Find where a sponsor can be removed from `who()` resolution (retired people not looked up in `G.pool`?). Either make `who()` resolve retired ids or re-point the bill on retirement. | core |
| BL-004 | P1 | Legislature | **Incomplete duplicate-bill detection.** NPCs file the same bill many times: a healthy 14-quarter game holds 5 identical "Minimum Wage Act"s in the Senate, 4 "Jobs Competitiveness Act"s in the House, some by the same sponsor. Expected: a bill identical in provisions to one already moving in that chamber is merged or refused, whatever its title or sponsor. | `leg.duplicate-bills`; `src/world.js` NPC bill generation, `src/congress.js:fileBill`, `src/drafting.js` (player duplicate warning) | Add a provision-signature check in `fileBill` (the QA check shows the signature to use) and have `genBill` pick another agenda item. | core |
| BL-005 | P1 | Caucuses | A caucus member id (118 in "Infrastructure Caucus") does not resolve to a person. | `ref.people` key `cau-mem` | Same cause family as BL-003: caucus rosters keep ids of people who left; drop or look up retired members. | core |
| BL-006 | P1 | Text | Stale currency wording: two decision buttons say "Reach out (1 capital)" and "Reintroduce it (1 capital)", but the game has no political capital (CLAUDE.md, `docs/help.js` says so). Expected: cost expressed as the real cost (schedule slot). | `static.terms`; `src/office.js:276`, `src/congress.js:49` | Reword to "(1 slot)" if that is what the action uses; confirm the action does use a slot. | core |
| BL-007 | P2 | Interface | Rendering the Stories tab changes saved state (`disp.render-pure`): rendering must be a pure function of state (CLAUDE.md). The diff shows the story/scoops counters moving. | `disp.render-pure` key `mutate:Stories`; `src/ui.js:render0`, `src/storyui.js` | Move whatever writes `scoops`/seen-flags from the renderer to an explicit action or the tick. | core |
| BL-009 | P2 | Memory | Over a thousand memories have no text (`{"k":"note","w":-1,"t":""}`), e.g. for Noor Reyes. A memory with no text cannot be shown or explained. | `mem.entries` key `text`; `src/office.js:remember` | Make `remember()` refuse empty text, or find the caller passing `""`. | core |
| BL-010 | P2 | Saves | A save → load round trip is not an exact copy: `dst0` (the district a legislator was first drawn in) is present before saving and absent after. Harmless today if nothing reads it after a reload, but it breaks the "compare saved JSON of an original and a loaded game" rule in CLAUDE.md. | `save.roundtrip` key `diff`; `src/sim.js:saveCore/loadText/relinkMe` | Include `dst0` in the saved shape, or stop creating it lazily at render. | core |
| BL-011 | P2 | Progression | Natural (non-controlled) climbers stay in their first office over 40 quarters: 0 of 6 careers reached a higher office. Blockers: "you must be N to run for U.S. House" (age), Senate/Governor fees and age. Expected: a player who starts young and plays well can reach at least Governor/Congress inside a normal long career; document the intended pace. | `obs.progress`, `node tools/qa/qa.js long` | Decide the intended career pace (a design call for core); then tune start ages/fees or add ladder rungs. Do not add success guarantees. | core |
| BL-012 | P2 | Narrative | Inbox/news repetition: only 37–41% of inbox and news lines are distinct after normalizing numbers and names (all strategies). Expected: repeated actions must not repeat the same paragraph (CLAUDE.md). | `obs.repeat-*` (observations) | List the most repeated normalized lines in the report; add variants or suppress repeats. | core |
| BL-013 | P2 | Accessibility | Dialogs (`aside.drawer`: Guide, Save and load, Person dossier) have no `role="dialog"`, do not take keyboard focus when they open, and several controls have no accessible name. | `gui.dialog`, `gui.dialog-focus`, `gui.no-name` | In `drawerH`/`openDw`: add `role="dialog" aria-modal="true" aria-label`, focus the first control, restore focus on `closeDw()`. Give icon-only buttons `aria-label` (Vote yea, Save & Load, guide items). | core |
| BL-014 | P2 | Accessibility | Several buttons show no visible focus indicator when tabbed to (first-day briefing close, tab buttons, "Open profile", person rows). | `gui.focus-ring` | Add a shared `:focus-visible` outline in `src/ui3.css`. | core |
| BL-015 | P2 | Interface | The top-bar approval chip (JOB APPROVAL 50%) has a `data-t` tooltip that shows nothing on hover, in several screens/viewports. Also confirm the 50% value is real and not a default shown to someone without an office (CLAUDE.md M18). | `gui.tooltip` key `span.chip` | Inspect `chip()` output for that chip: empty tooltip text, or tooltip hidden by the floating `#tip` logic at that position. | core |
| BL-016 | P3 | Interface | Press ticker text is cut off horizontally (2768 px of text in a 1184 px box) with no scrolling or wrapping. | `gui.clipped` | Wrap, truncate with an ellipsis and title, or make it scroll. | core |
| BL-017 | P3 | Interface | Polish list: 26 duplicated gradient/clip ids in portrait SVGs on one screen; 340×22 px age field at 420 px width; 10 px labels (NEW CAREER, JOB APPROVAL, NAME ID, INTEGRITY). | `gui.duplicate-id`, `gui.small-target`, `gui.tiny-text` | Unique ids per portrait instance; larger touch target; minimum 11–12 px labels. | core |
| BL-018 | P3 | Text | "rostrum at the centre" in a scene description uses British spelling (docs/STYLE.md requires American English). | `static.terms`; `src/scenes.js:84` | "center". | core |
| BL-019 | P3 | Balance | Easy paths: the safe-seat "climber" strategy won 30 of 30 races, the organizer 22 of 23. Review whether re-election is too safe once district lean strongly favors the player. This is an observation, not proof of a defect (the bots are not skilled players). | `obs.easy-climber`, `obs.easy-organizer` | Human playtest of a safe seat vs a competitive seat; compare with `docs/research/polling.md`. | core |
| BL-020 | P2 | Memory | **Project memory recorded before success.** In a community project the opening decision ("share the stage", "open it without them") stores a memory about the opening immediately; the project can still stall afterward (`finish()` rolls success later). A stalled project would leave people remembering an opening that never happened. | Source reading: `src/projects.js:43-44` vs `finish`; check `mem.premature` (fires only if it happens in a run) | Record those memories inside `finish()` on success only. | core |
| BL-021 | P2 | Legislature | Executive-requested legislation credit is only partly verifiable: `leg.credit` reports a bill with `req=1` that was counted in the player's record, and an enacted player bill missing from it. No violation has been seen in natural runs; governor/president bots are controlled scenarios. | `leg.credit` | Playtest governor/president careers that ask the legislature for a bill; confirm who is credited and in which news line. | any |
| BL-022 | P1 | Elections | **A special election can seat the player a second time.** `STY.spe.step` (`src/stories.js:~347`) seats `me` again when the player already returned to office by another route, so the player appears twice (`pos.unique` key `multi:S*`, `pos.player-seat`, `leg.committees` key `mem-dup`). Found by the natural `statesman` career. | `pos.unique`, `pos.player-seat`, `leg.committees` | Guard the special-election step with `G.off>=0 && seatOf(G.me)` before seating; add a regression test. Root cause `RC-spe-unguarded`. | core |
| BL-024 | P1 | Courts | **A sitting justice became President while keeping the Supreme Court seat.** A federal justice appointed in quarter 7 (Devon Xiong, id 1603) is the sitting President at quarter 24 and still listed on the bench (`ct.bench` key `also-exec`). Justices are ordinary persistent people who can be drawn as candidates. | `ct.bench` | Exclude `jlv` people from candidate generation or vacate the seat when a justice wins another office. Root cause `RC-justice-in-pool` (suspected). | core |
| BL-025 | P2 | Courts | An open Supreme Court case keeps citing laws that are no longer in the states' law lists (case 4 cites law 92 of AL). `ctSet` skips a missing law silently, so a ruling can have no effect. | `ct.cases` key `ref-law` | Keep laws that open cases cite; report a missing law. `congress.js:172` is the suspected pruning. Root cause `RC-law-pruned-in-case` (suspected). | core |
| BL-026 | P3 | Interface | A "Supporters urge you to run again" inbox prompt names the election year 2036 while the game is in 2037 (prompts from q8 to q36 are still open for an idle player). Decision items must expire (CLAUDE.md audit 4). | `disp.stale` key `past:` | End the item when its election passes or office is lost. Root cause `RC-run-prompt-persists` (suspected). | core |
| BL-023 | P2 | Elections | Election-night state share is not clamped: a state shows 103.63 % for one candidate (DC). `src/contest.js:51` returns `sh:d` unclamped. | `elec.night` key `state-sh` | Clamp shares to 0–100 and renormalize the field. Root cause `RC-share-unclamped`. | core |

## Fixed

| ID | What | How it was verified |
|---|---|---|
| BL-008 | **Withdrawn: false positive in the QA check.** `pos.eligible` read the story engine's `tm` (a quarter deadline) as a term count. It now uses `tr` (terms served). | `tests/qa-diag.test.js` (governor in a third consecutive term). |
| BL-006 | Fixed in PR #32 (verified on its head: `static.terms` finds none). The known-issue entries stay until PR #32 merges so `main` stays green. | `node tools/qa/qa.js verify` on the merged tree. |


## Round 2 verification (newest code: PR #32 head merged into main, `node tools/qa/qa.js verify`)

`verify` runs the full matrix plus the browser audit and lists, for every `known-issues.json` entry, whether it **reproduces** or was **not seen**. "Not seen" is not proof of a fix when the run's random stream changed; the entry is only removed after the cause is read in the source or a targeted repro passes.

| ID | Status on PR #32 head | Root cause (`tools/qa/diag/roots.js`) |
|---|---|---|
| BL-001, BL-002 | reproduce | `RC-seat-state`: the player incumbent's seat/`G.me` has no `st`, so the replacement member gets `st:undefined` (wrong seat count, then `G.S[m.st].mood` throws). |
| BL-003, BL-005 | reproduce | `RC-prune-pool`: `campaign.js:14 prunePool` deletes retired people 28 quarters later while bills and caucuses still name them. |
| BL-004 | **still reproduces** (10 654 occurrences) although PR #32 reports it fixed: the fix appears to cover only the player-side detector, not NPC `genBill`. | `RC-npc-bill-flood` (suspected). |
| BL-006 | **fixed** (verified). | |
| BL-007 | reproduces | `RC-relof-cache`: `relOf` writes `m.rel` while rendering. |
| BL-009 | reproduces | `RC-empty-memory`: `remember(..., "")` at `stories.js:121,124,229`. |
| BL-010 | reproduces | `RC-dst0-lazy`: `refreshDist` lazily creates `dst0`. |
| BL-013, BL-014 | reproduce | `RC-dialog-semantics`, `RC-focus-cascade`. |
| BL-015 .. BL-019 | reproduce | (interface/text/balance, no single cause) |
| BL-020 | not seen (consistent with the fix and `tests/projectmemory.test.js`). | |
| BL-011 | partly closed: natural `statesman` careers reach a higher office in 7 to 11 of 12 runs (80 quarters) but none reach governor or president yet. | |
| BL-022, BL-023 | new, found by the natural `statesman` career. | `RC-spe-unguarded`, `RC-share-unclamped` |

Coverage gaps closed in round 2: BL-101 (`ct.bench`, `ct.cases`), BL-102 (`en.grid`, `jus.state`, `for.state`), BL-103 (browser audit walks every wizard step, Back/Continue, name persistence, every option group, then starts the career), BL-104 (`disp.stale`). BL-100 remains open: no natural run reaches the presidency. The browser audit now also types in the drafting desk, answers a negotiation conversation, and clicks about 110 to 135 distinct controls per scenario (including a labeled governor scenario), flagging controls that change nothing.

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
| BL-101 | done | Courts: bench, seat uniqueness and case references are checked (`ct.bench`, `ct.cases`). | Closed in round 2. |
| BL-102 | done | Energy, justice and foreign systems have rule checks (`en.grid`, `jus.state`, `for.state`). | Closed in round 2; deepen as research notes add rules. |
| BL-103 | done | The browser audit walks all wizard steps (Back/Continue, name, every option group) and starts the career. | Closed in round 2. |
| BL-104 | done | Stale labels: `disp.stale` compares tab text with the calendar. | Closed in round 2; add per-tab comparisons as tabs stabilize. |
