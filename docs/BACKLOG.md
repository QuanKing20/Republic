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
| BL-012 | P2 | Narrative (partly fixed: court nominations, budget cuts, out-of-office lead, retirements; bill-specific lines remain by design) | Inbox/news repetition: only 37–41% of inbox and news lines are distinct after normalizing numbers and names (all strategies). Expected: repeated actions must not repeat the same paragraph (CLAUDE.md). | `obs.repeat-*` (observations) | List the most repeated normalized lines in the report; add variants or suppress repeats. | core |
| BL-015 | P2 | Interface | The top-bar approval chip (JOB APPROVAL 50%) has a `data-t` tooltip that shows nothing on hover, in several screens/viewports. Also confirm the 50% value is real and not a default shown to someone without an office (CLAUDE.md M18). | `gui.tooltip` key `span.chip` | Inspect `chip()` output for that chip: empty tooltip text, or tooltip hidden by the floating `#tip` logic at that position. | core |
| BL-017 | P3 | Interface | Polish list: 26 duplicated gradient/clip ids in portrait SVGs on one screen; 340×22 px age field at 420 px width; 10 px labels (NEW CAREER, JOB APPROVAL, NAME ID, INTEGRITY). | `gui.duplicate-id`, `gui.small-target`, `gui.tiny-text` | Unique ids per portrait instance; larger touch target; minimum 11–12 px labels. | core |
| BL-019 | P3 | Balance | Easy paths: the safe-seat "climber" strategy won 30 of 30 races, the organizer 22 of 23. Review whether re-election is too safe once district lean strongly favors the player. This is an observation, not proof of a defect (the bots are not skilled players). | `obs.easy-climber`, `obs.easy-organizer` | Human playtest of a safe seat vs a competitive seat; compare with `docs/research/polling.md`. | core |
| BL-020 | P2 | Memory | **Project memory recorded before success.** In a community project the opening decision ("share the stage", "open it without them") stores a memory about the opening immediately; the project can still stall afterward (`finish()` rolls success later). A stalled project would leave people remembering an opening that never happened. | Source reading: `src/projects.js:43-44` vs `finish`; check `mem.premature` (fires only if it happens in a run) | Record those memories inside `finish()` on success only. | core |
| BL-021 | P2 | Legislature | Executive-requested legislation credit is only partly verifiable: `leg.credit` reports a bill with `req=1` that was counted in the player's record, and an enacted player bill missing from it. No violation has been seen in natural runs; governor/president bots are controlled scenarios. | `leg.credit` | Playtest governor/president careers that ask the legislature for a bill; confirm who is credited and in which news line. | any |
| BL-025 | P2 | Courts | An open Supreme Court case keeps citing laws that are no longer in the states' law lists (case 4 cites law 92 of AL). `ctSet` skips a missing law silently, so a ruling can have no effect. | `ct.cases` key `ref-law` | Keep laws that open cases cite; report a missing law. `congress.js:172` is the suspected pruning. Root cause `RC-law-pruned-in-case` (suspected). | core |
| BL-027 | P3 | Elections | NPC governors can serve a third and later consecutive term (e.g. Beth Carver of IL, term 3) because `govTick` retires a governor with `tr>=1` only half the time, while the player is limited to two in a row. Decide the rule (states differ) and apply it to everyone. Reopens the idea behind withdrawn BL-008 with the right field (`tr`). | `pos.eligible` key `gov-terms` | Per-state term limits from the research notes; apply in `govTick`. Root cause `RC-npc-terms-stochastic`. | core |
| BL-030 | P3 | Legislature | Residual duplicates after the BL-004 fix: 4 pairs of identical NPC bills in 77 runs (e.g. "Taxpayer Relief Act" 233 and 241 with different sponsors; was 10,654 occurrences). Likely bills filed in the same quarter or the second-chamber transfer. | `leg.duplicate-bills` | Compare against bills filed earlier in the same tick too. | core |
| BL-033 | P2 | Legislature | **Root cause found.** On a failed-bill prompt, choosing "reintroduce" runs `refile(b)` (office.js:241,267) but never closes the inbox item (`done()` is only called on the other branch), and `refile` checks for no live twin. The prompt stays open, so every later click or quarter files the same bill again: one failed bill (id 166) was refiled in three consecutive quarters, leaving identical live bills 263 and 275 by the same sponsor (`leg.duplicate-bills`). Reproduces on main and on the PR #42 merge candidate: `node tools/qa/qa.js repro --strategy=planner --st=OH --pt=D --sd=108 --q=28 --check=leg.duplicate-bills` (main: 4 findings). Expected: close the item with a result line, and refuse a refile when an identical bill by this sponsor is live in that chamber, saying which one. Not covered by PR #42, which fixed NPC filing only. | core | Found by a natural planner career (instrumented `refile` calls: q25, q26, q27 for bill 166). |
| BL-034 | P3 | Performance | Engine hot spots measured on a 91 ms tick (PR #42 already caches `comebacks` and writes one autosave per advance): `V()` ≈19% of a tick (≈4,100 calls/quarter, mostly `procTick > holdHearing > witCands > evidence`), `stepS` ≈17%, GC ≈6%. Autosave (`sv("A")`) costs ≈18 ms of a ≈47 ms harness tick (≈38%). Candidates: memoize `V(member,bill)` per quarter and bill version, skip hearings for bills that cannot be scheduled. Any change must keep 60-quarter saved state byte-identical. | core | Measurements in docs/QA-LAB.md. |
| BL-035 | P2 | Portraits | **ChatGPT-owned.** A library that lists an identity whose image file is missing (partial copy, sparse curation, a deleted file) shows a broken picture: `pfImg` and `pfThumb` (src/pface.js) emit `<img>` with no error fallback, so the procedural face is never drawn. Measured with `node tools/qa/qa.js portraits --ids=40 --missing=60`: 9 broken images on People, 4 on Chamber. The owner directive requires a procedural fallback for sparse/missing assets. Suggested: an `onerror` handler that swaps in `portraitSvg` (or a one-time `HEAD`-free index check of which files exist at build time in `build_index.py`). | chatgpt | Rendering cost itself is fine: see docs/QA-LAB.md. |

## Fixed

- **BL-036 / BL-037** — the ledger no longer judges noise: thin or overlapping evidence yields an "Inconclusive" verdict (`lgStory.thin`), reactions (`lgRemember`, `lgConf`-scaled `mdVuln`, `grpJudge`, `lawReview`) need evidence strength 2 or more, and the `law.ledger-null` check treats it as no visible effect. NPC refiles choose the change by identified cause (`failCause`, `refiles`: wait, narrow, find a partner, fix the defect, give up). Tests: `tests/lawreact.test.js`, `tests/mind.test.js`.

- **BL-033** — the failed-bill prompt now closes with a result line after "reintroduce" (`refile` returns the result; `inboxAct` closes the item), refuses an identical live twin by name (`liveTwin`), keeps the prompt open only when the schedule has no room, and finds bills already archived. Amended texts and later reintroductions stay allowed. Tests: `tests/backlog.test.js`. (Found by Session 2; its write-up is on `claude/qa-lab2`.)

- **save.roundtrip (senator attributes after load)** — `relinkMe` replaced the player's state-senate seat (no `st`, but `dist` and `cls`) with the live player object; it now leaves any seat record that carries `dist` or `cls`. **BL-026** — decision items carry the election year (`yr`) and end with that election or when office is regained (`staleInbox`). **Duplicate NPC bills** — `billDup` also checks bills waiting for the executive and amended versions; a bill sent over from the other chamber is set aside when an identical bill already passed both chambers, and an amended twin counts as a companion. **Governor term limits** — the per-state rule table (13 none, nine lifetime, Virginia one, others two) governs the player, the home governor and every NPC governor (`docs/research/candidacy.md`); the QA check `pos.eligible` now asks the game for each state's cap. Tests: `tests/backlog.test.js`, `tests/govlimits.test.js`.
- **BL-031** — `enthrone` finds the seat by id when the winner is a copy of the member, so nobody holds a seat and an executive office. **BL-032** — `abandonBills` moves sponsor-less bills to `G.done`. Tests in `tests/backlog.test.js`.
- **BL-022** — a special-election candidacy lapses when the player is already back in office (no second seat). **BL-024** — justices are never eligible as candidates. **BL-028** — loading keeps the district assigned at seating (`refreshDist(1)`). **BL-029** — story cast lists use `relPeek`. Tests: `tests/backlog.test.js`.
- **BL-013** — all three dialogs (profile, guide, game menu) are `role=dialog aria-modal` with a name; focus moves in on open, Tab/Shift+Tab stay inside, Escape closes, focus returns to the opener; rail buttons have names. Remaining QA `gui.no-name` reports on closed Guide categories and Vote yea/nay buttons are false positives (text exists; `innerText` is empty inside closed `<details>`): tool issue for Session 2. Real-browser check: `tools/playtest-a11y.js`.
- **BL-014** — guaranteed `:focus-visible` outline at the end of `ui3.css` (the active tab and several link buttons had their ring overridden).
- **BL-016** — the press ticker wraps instead of cutting items off.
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
| BL-100 | P2 | Natural careers are not reaching the presidency (a controlled scenario does). Round 5, current main: planners from citizen and organizer starts reach the State House and U.S. House but lose about half of their elections, hold 1 enacted law, 0-4 of 10 allies and standing 0-3 of 10 with party leaders; no governor or senator office was reached, so a presidential run was never legal in practice. See docs/QA-LAB.md "Natural careers beyond the legislature". | Clearly labeled "controlled" in reports; agent improvements pending (read the poll before declaring, more than one slot a quarter on relationships). Design questions for core: no action builds lasting ties with supportive colleagues; a defeat resets years in office. Core added (branch claude/careers-relationships): cumulative vs consecutive service, co-sponsorship, mentorship, durable bonds, network upkeep, executive asks, endorsement slate from all chambers; networker QA strategy shows allies 0.5 -> 2.5 of 100 quarters (6 seeds). QA to re-measure natural careers. |
| BL-101 | done | Courts: bench, seat uniqueness and case references are checked (`ct.bench`, `ct.cases`). | Closed in round 2; found BL-024 and BL-025. |
| BL-102 | done | Energy, justice and foreign systems have rule checks (`en.grid`, `jus.state`, `for.state`). | Closed in round 2; deepen as research notes add rules. |
| BL-103 | done | The browser audit walks all wizard steps (Back/Continue, name, every option group), types in the drafting desk, answers a negotiation, and clicks every distinct control once per tab (also as a labeled governor). | Closed in round 2. |
| BL-104 | done | Stale labels: `disp.stale` compares tab text with the calendar (found BL-026). | Closed in round 2. |
