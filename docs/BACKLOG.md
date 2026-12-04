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
| BL-101 | P2 | Courts: no check that decisions of a court cite a law/order that exists, or that justices' seats are unique. | Add to `checks-world.js` (`auth.*`). |
| BL-102 | P3 | Energy, criminal justice and foreign systems are covered only by finite/range checks, not by rule checks. | Add invariants as the research notes define them. |
| BL-103 | P3 | GUI audit does not drive the full new-career wizard on every starting option, only step 1. | Extend `tools/qa/gui/gui.js` scenarios. |
| BL-104 | P3 | No text check for "stale labels" (a label that no longer matches state) beyond `disp.header`/`disp.seats`. | Add per-tab comparisons as tabs stabilize. |
