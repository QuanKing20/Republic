# Vertical slice — Office defects, Stories, People, Elections

Tested source (sha256 prefix, first 16 hex):
`src/screens.js fb620de230bf5b49` · `src/storyui.js a40bbb4dfb7aef4b` · `src/ui4.css cfa34088339bd900` ·
`src/story.js 5506e1b39541ba25` · `src/hq.js 2a6cdbef60bbd56a`.
The commit that carries these files is reported with the PR/issue comment; every capture below was
taken after those files were final, on this branch (`freebuff/office-release-review`).

## Priority 1 — Office defects

| Defect | Cause | Fix | Evidence |
| --- | --- | --- | --- |
| President shown “Out of office: what now?” | The controlled presidential fixture set `G.off`/`setExec` but did not clear an off-year story the earlier ticks had spawned. The live game could also show such a file between election night and the next tick. | Fixture now clears the stale file and is still labelled a controlled scenario; the desk never counts an off-year file for a sitting official (`officeWork`), and the story engine closes it on the next tick with “You returned to office.” | `office/president-1440.png`, `tests/office-decisions.test.js` (2 tests) |
| Governor/President offered a door (“Open the Executive tab”) where a decision belonged | The desk only knew inbox rows and app-destinations. | New `officeExecDeskH`: a pending nomination shows the three real hopefuls with the Senate’s current arithmetic (`cfV`), a vacancy offers a real shortlist (`openNom`), a court vacancy offers a real nomination (`ctNom`), and otherwise the two best-supported orders are offered with their legal authority (`ordAuth`) and affected groups. Every control calls the same model helper as the Executive tab (`xNom`, `xOrder`). | `office/president-1440.png`, `office/governor-1440.png`, `tests/office-decisions.test.js` |
| A quiet member’s first control was navigation (“Your election”) | The chamber briefing’s header carried the tab links. | The briefing now leads with an act and its price: rally public support for a stalled bill ($8k + one schedule slot), a House discharge petition, or drafting a bill when none is moving. Tab links moved below the act; read-only files are never the first control. | `office/house-1440.png`, `office/legislator-1440.png`, `tests/office-decisions.test.js` (3 tests) |
| Information density and hierarchy | Decisions and status competed in one stack. | The executive decision is a dedicated sheet (portrait, record, arithmetic, one key); the act row is ruled off from the briefing; the rail keeps its dossier rhythm. | all Office captures |

Reconciliation with #141 (`chatgpt/next-acceptance-validation`): its only Office-unique change is the
“Enacted law → review outcomes” row in `officeBillsH`; it is ported here and tested. No competing
branch was created.

## Priority 2 — Stories as political briefings

The case file is now read in the order a politician reads it: people (portrait chips with their
relationship to you), what is at stake, the decision with its deadline and every option, then the
recorded consequences, then how the story started, its developments and the press. The illustrative
scene follows the decision instead of pushing it below the fold. Schedule slots and dollar figures
are printed as a price on the key (`opt-cost`) rather than buried in the label; locked options keep
their reason. Kinds carry their own accent rule and, where approved art exists, their own scene.

At 1440×900 the first option row begins at y=800 (fold ≈845); at 1920×1080 at y=761.
Evidence: `stories/decision-1440.png`, `stories/decision-1920.png`, `stories/decision-2560.png`,
`stories/decision-3840.png`; tests in `tests/story-briefing.test.js` (6).

Design reference: `QA/vertical-slice/mockups.html` (story decision with stated cost), drawn before
implementation.

## Priority 3 — People and relationships

Dossiers already carried portrait, career, votes, character, alignment, ties, ally/feud and dated
memories. This pass makes the negotiation control state its real effect (“their view of the bill can
change, and what they ask for is recorded”) as well as its cost, and endorsement asks state their
cost and that an endorsement is standing, not votes (`askEnd` banked value).

## Priority 4 — Elections

Verified the existing separation: the race panel labels its number a “polling estimate” with a margin
of error, the presidential model labels “projected electoral votes … three-way model”, and election
night separates LIVE/FINAL reporting from the “Official result”. Endorsement rows now state their
cost. **Not redesigned this pass:** debates, election-night reporting layout and the declaration
sequence; see Remaining.

## Priority 5 — Graphical QA

- `npm test`: 1016 pass, 0 fail (13 new tests: 7 Office decisions, 6 story briefing).
- `node tools/audit-m16.js`: no errors, no defects, no overflow.
- `tools/qa/office-shots.js --desk`: 36 captures (1440, 1920, 2560, 3840 × 9 roles), 0 defects,
  0 page errors, 16 scene assets verified unaltered; every role’s first control is an act and is
  above the fold.
- `tools/qa/screen-shots.js --tag=final-ui`: 45 captures (15 workspaces × 3 widths), 0 defects,
  0 page errors.
- `tools/qa/office-perf.js`: nav 33.6 ms, paint-ready 50 ms, frames p95 16.8 ms, CLS 0, 0 long
  tasks, render 2.6 ms.
- `node tools/package.js`: `dist/Republic` (62 source files) + `dist/Republic.zip`;
  `build-check` BUILD OK, 59 files, 0 errors.

Approved portraits and scenes were not replaced; the scene manifest check reports 16 unchanged.

## Remaining weaknesses (not claimed as done)

1. Executive desks at these quarters open on a real vacancy, so the first click is “Ask staff for a
   shortlist” and the nominee choice is the second. Collapsing this into one sheet is the next step.
2. Stories beyond the corruption/constituency/election kinds reuse approved scenes; no new artwork
   was added. A kind-specific illustration set is still missing.
3. People: the relationship distribution renders flat (all neutral) at career start because nobody
   has dealt with the player yet — honest, but visually weak. No alliance graph.
4. Elections: full campaign/election-night redesign (debates, reporting board, declaration as an
   event) remains.
5. 3840×2160 is verified for Office and Stories only; other workspaces are verified at 1440–2560.
6. No new rendering technology was introduced in this pass. The baseline above is the reference for
   the next attempt; nothing is claimed faster.

---

## Pass 2 — fold, state and national constituencies, campaign results, relationships (2026-12-07)

Parent commit `dae981d` on `freebuff/office-release-review`. Every capture below was taken on
this working tree; source digests (sha256, first 8): `screens.js be527183`, `storyui.js
bc609be5`, `hq.js a505d625`, `career.js 3282f010`, `ui4.css c5ed557c`, `menu.js 13517d2e`.
Research note for the election work: `docs/research/election-reporting.md`.

### 1. Stories: the decision was under the fixed quarter bar (blocking defect, fixed)

Measured with `tools/qa/decision-fold.js` on the same fixture (a real story engine decision
with two priced options, one locked option and one decline), not by reading Y coordinates:

| width | bar top | options before | options after | before | after |
| --- | --- | --- | --- | --- | --- |
| 1280×720 | 649 | 799–930 | 599–648 (first row) | 0 of 4 usable | first row fully visible, rest one scroll |
| 1440×900 | 829 | 805–917 | 708–820 | **4 of 4 covered**, first row half hidden | **4 of 4 fully visible**, hit-testable |
| 1920×1080 | 1009 | 808–883 | 712–787 | visible | visible |
| 2560×1440 | 1346 | 1105–1211 | 971–1077 | visible | visible |
| 3840×2160 | 2061 | 1162–1274 | 1162–1274 | visible | visible |

Keyboard focus before the change left the last option at 842–898 with the bar at 829 (under
it); after the change it lands at 746–802. `scroll-padding-bottom: 96px` now applies to the
whole shell, so focus and `scrollIntoView` can never park a control under the bar. Hit tests
at the top, middle and bottom edge of every option return the control itself. At the end of
the scroll nothing is under the bar at any width.

What changed, in order of measured effect: the situation header lost its duplicate title and
its second introductory paragraph (143 → 97 px); the screen banner no longer repeats the
title or carries a subtitle (128 → 56–72 px at short heights); the cast and its "People and
institutions" label share one row (−21 px); the stakes block and the decision padding are
tighter (−22 px); a 720 px-tall window drops the banner heading entirely. No text was
removed from the file: the people, the stakes, the record and the history are all still
above or below the decision, in the same order the earlier tests pin.

Evidence: `QA/vertical-slice/campaign/story-decision-1440.png` (all four options visible,
with their prices), `QA/screenshots/screens/campaign/final/decision-{1280,1440,1920,2560,3840}.png`.

### 2. The presidential constituency panel described a district (fixed)

`distH()` built the governor's and president's panel from a district archetype: the whole
nation read "Competitive: evenly split; drifting <party>" and "incomes at the national
average", and the governor read the archetype's industry label as the state's economy. The
panel now branches by the level of office, using figures that level keeps:
- **President** — the states' own partisan split (24 of 50 lean Democratic, 26 Republican),
  which chamber they face, and population-weighted unemployment and pay.
- **Governor** — the state's lean and competitiveness, the chamber that holds the
  legislature, and the state's unemployment and pay against the national average.
- **Member** — unchanged: district competitiveness, industry and drift.

Tests: `tests/office-constituency.test.js` (5). Evidence:
`QA/vertical-slice/office/president-1440.png`.

### 3. Election night and the official result (one real defect found and fixed)

- The night keeps its count. `G.camp` is discarded when a race resolves, so the result had
  nowhere to live; `mkNight` now records the shares, the candidates, the reporting areas and
  the last published poll on the night itself. Elections consequently **leads** with an
  official result: winner, shares, how each kind of area reported, the last poll against the
  outcome in points, and a link back to the night.
- `audit-m16` caught a crash this introduced: a presidential result has no single national
  `V`, so recording it naively threw inside the 420-quarter stress run. Presidential shares
  are now weighted across the states that reported (the same computation the result line
  prints) and the case is covered by a test.
- Presentation: the night's illustration is a slim band under the LIVE masthead; the
  duplicate "current edition" folio that overlapped the race title is gone. Numbers that were
  printed as a percentage of a percentage ("5676.8% Democratic") are fixed.

Tests: `tests/people-coalition.test.js` (5, including the presidential night). Evidence:
`QA/vertical-slice/campaign/{election-night,official-result}-1440.png`. `campaign-shots`
reports 0 controls under the bar in any state at any width, at rest or at the end of scroll.

### 4. People: relationships that can be read, including when there are none

People had one trust bar per card and a distribution that is all-neutral at the start of a
career. It now carries a coalition block — nearest member, coolest member, open alliances,
open rivalries — and a dated ledger, "What this chamber remembers", built from the memories
the game already stores (a carried amendment, an unanswered letter, a broken promise, with
the weight). When nobody has dealt with the player the block says so instead of drawing a
flat chart that looks like data. "Most trusted" is only used at ≥15; below that the label is
"Closest so far". Tests: `tests/people-coalition.test.js`. Evidence:
`QA/vertical-slice/people-1440.png`.

### 5. Artwork review (no replacement, no generation)

Three environments inspected at full size; findings in `docs/ART-COHERENCE.md`. Only
`campaign-hq.webp` is recommended for replacement: it is flatter and more graphic than the
painted offices, repeats one laptop and one chair about ten times, and contains nothing
specific to a campaign (no district map, walk lists, phones or posters). The Oval Office and
legislative office are kept; their defect is a desk with no working equipment, invisible at
the banner crop and not worth reopening the image for.

### 6. Graphics technology (measured, not adopted)

- Rendering is not the slow part. Chrome, 1440×900, 120 quarters: tick 20–34 ms, **render
  8–10 ms**, autosave 89–138 ms, heap 35 MB, DOM 542 nodes, save 787k characters. A new
  renderer or framework has nothing to win here; it was not introduced.
- The remaining cost is persistence, so it was measured directly
  (`tools/qa/save-codec-bench.js`, Node zlib): a 200-quarter career is **5,677 kB of JSON**,
  **2,513 kB in the stored RPP1 form** the game already writes, 1,370 kB if that JSON were
  gzipped (-6, 65 ms) and 1,087 kB with brotli q5 (83 ms). Compressing the *stored* text
  again reaches 1,989 kB — 21% smaller for ~49 ms per save, half the current autosave budget.
  Conclusion: the game's own packing is already doing the work; a second compressor is not
  justified, and the quota wall is answered by the existing IndexedDB path (`?storage=idb`),
  not by another codec. Both codecs round-trip losslessly (verified in the tool).

### Checks run on this tree

- `npm test`: **1027 / 1027 pass** (a run that overlapped two other browser suites failed 7
  tests in five files and two devtools fingerprints with Windows subprocess errors
  `0xC0000142`; all five files and both tests pass 67/67 when run alone, so the failures were
  contention, not regressions).
- `node tools/audit-m16.js`: no errors, no defects, no overflow (after the presidential-night
  fix; the crash above was reported by this tool).
- `office-shots --desk`: 36 captures, 0 defects, 0 page errors, 16 scenes unchanged, every
  role's first control an act and above the fold (president: "Vet three candidates" 653–708
  at 3840).
- `screen-shots` (15 screens × 3 widths): 45 captures, 0 defects, 0 page errors.
- `decision-fold`: 0 covered controls at 1280/1440/1920/2560/3840.

### Remaining weaknesses (not fixed here)

- `campaign-hq.webp` is still the one environment in a different visual language; replacing
  it needs owner authorization for generation.
- The executive nomination is two deliberate clicks: staff vet the candidates, then the
  player nominates. Listing names at render time is forbidden (it consumes the generator's
  random stream), and moving the shortlist into the tick would perturb every later seed, so
  the first click is presented as the act it is rather than removed.
- At 1920 and 2560, long pages still let mid-page buttons pass under the fixed bar while
  scrolling (the office picker on Elections). They are reachable, measured clean at the end
  of the scroll, and clearing it entirely would mean a nested scroll container that changes
  how every screen preserves its scroll position.
- Stories still reuse one painted scene per kind; there is no new art for the newest kinds.
- The 1280×720 window needs one scroll to reach the second option row (the first row is
  visible at rest, measured).
- People has no relationship graph; the coalition block and the memory ledger are the
  evidence-backed alternative to inventing edges the model does not keep.

---

## Pass 3 - reconciled onto the #145 integration queue (2026-12-07)

Integrated revision `ab0659d` (branch `freebuff/integration-145`), rebased onto the queue head
`9bb3025`, which is `chatgpt/staging-reconcile-dec7`. Digests of the reconciled sources (sha256,
first 8): `screens.js e579c4c8`, `hq.js 17023c33`, `career.js c15b18f9`, `storyui.js df72eed4`,
`ui4.css edb35912`, `menu.js 3589cf15`. Nothing here is a new feature: this is the measured
desktop pass applied to the shared candidate.

### How the overlap was resolved

- `career.js`, `menu.js`, `storyui.js`: three-way patch applied with no conflicts; Claude 1's
  simulation work and ChatGPT's HQ/Stories markup are untouched.
- `hq.js` and `screens.js`: a plain file-level merge could not be used. The incoming patch was
  applied to the exact queue text of both files, so that:
  - `chvSync`/`CHVO` (the chamber-follows-office block) survives in `screens.js`;
  - `officialH()` is added above the existing `vE()` and the ladder order is preserved;
  - `distH()` branches by level of office without touching the rest of the screen.
  Verified by counting the staging-only symbols, not only by the new tests.
- `ui4.css`: the queue already carries `html{scroll-padding-bottom:130px}` (kept, it is larger
  than the 96 px measured on the alpha branch) and its own story-file styling (kept). The
  Stories compaction had to be re-applied on top: without it the fold regressed to two options
  clipped by 10 px at 1440x900. The queue's scoped `.hq-role` Elections affordance is not
  overridden by the older batch-1 rule.
- `QA/vertical-slice/`: the queue had no evidence directory; the report and five captures are
  added at this revision.

### Measured result on the reconciled revision

`tools/qa/decision-fold.js` (whole control, hit test at top/middle/bottom edge, focus, end of
scroll). 0 covered controls at every width:

| width | bar top | options | hidden | hit test |
| --- | --- | --- | --- | --- |
| 1280x720 | 649 | 596-645 (first row) | 0 | yyy |
| 1440x900 | 829 | 675-787 (four options) | 0 | yyy |
| 1920x1080 | 1009 | 680-755 | 0 | yyy |
| 2560x1440 | 1346 | 931-1037 | 0 | yyy |
| 3840x2160 | 2061 | 977-1089 | 0 | yyy |

At 720 the first option row is visible at rest; the second row is one scroll away and clears the
bar at the end of the scroll. Keyboard focus lands fully above the bar at every width.

### What was verified in the browser at `ab0659d`

- `office-shots --desktop-only`: 42 captures, 0 defects, 0 page errors, across all seven desktop
  roles (citizen, organizer, state representative, state senator, governor, president, former
  official), one portrait id per career, no missing or altered scene.
- `screen-shots --only=Office,Stories,People,Elections,Legislature`: 15 captures, 0 defects,
  0 page errors.
- `campaign-shots`: 12 captures (decision, night, result at four widths), 0 page errors, nothing
  under the bar at the end of the scroll, 0 controls covered in the decision.
- `audit-m16`: no errors, no defects, no overflow. One earlier run failed on a 1 s navigation
  timeout and passed on the next attempt; that is reported as a flake, not a pass.

Visual check of the four captures committed here: the decision shows all four options with their
slot prices above the bar; the official result reads 53.4% / 46.6% with the poll comparison and
the three area rows in real percentages; People shows the coalition block ("Closest so far",
"Coolest toward you", alliances and rivalries) and a dated memory ledger; the president's
constituency panel reads 24 of 50 states and the House balance, with weighted unemployment and
pay, not a district archetype.

### Tests

`npm test` on `ab0659d`: 1179 of 1180 pass. The single failure is
`qa-lab.test.js` "a career in any legal starting configuration plays" (`check law.ledger-null`
expected `null`, got a judgement string). It fails identically at the untouched queue head
`9bb3025` in a separate worktree, so it is a pre-existing queue defect in the QA lab, not a
regression from this reconciliation; it is left for its owners rather than suppressed. The
targeted suites for the reconciled systems (constituency, coalition, story briefing, Office
decisions, quiet quarter, relationships, workspace identity, desktop design, chamber follows
office, Claude 2 props replay, game, policy) pass 89 of 90 with that same failure.
Claude 1's preserved systems pass: `career-dual-office` (governor who wins a Senate seat leaves
the governorship), `political-intelligence`, `npc-politics`, `office`.

---

## Pass 4 - owner review: Stories hand-off, readability, hierarchy, focus (2026-12-07)

Reconciled onto the #145 queue at `9bb3025`; the integration branch `freebuff/integration-145-r2`
carries these commits after `cbf08ba`. Evidence screenshots in `QA/vertical-slice/owner/`.

### 1. Ballot access is an Elections workflow, not a story menu

The "Gathering signatures" file posted three slot options inside Stories, so the execution of a
ballot-access drive read like a narrative choice. It now works the other way round:

- The story file is the trigger. `grTick` opens it without asking a question, titled "The ballot
  is not open to you yet", with "What happened", the signature count and the deadline.
- It carries a "Where this is handled" block that names Elections and links to the drive.
- Elections owns the work: a **Petition drive** card at the top of the page for a citizen who
  still needs signatures - counted progress (`62 of 100`), the state's rule, the filing window,
  and three costed actions (door to door, volunteers, petition firm), each spending a real slot
  or dollars. `balDrive("seat")` now routes to the same implementation, so there is one counter
  instead of two.
- `sxAskOf` no longer assumes every template has an `ask`; a briefing without a decision is a
  legal state. New tests in `tests/grassroots.test.js` cover the hand-off, the slot charge and
  the card being absent for an officeholder.

### 2. Readability measured, not guessed

`tools/qa/contrast-report.js` computes WCAG contrast for the sampled pairs; the measurement
caught a real defect the eye alone had not: the selected candidacy card painted light metadata
on the brass fill at **1.1:1**. After the pass:

| pair | before | after |
| --- | --- | --- |
| secondary and metadata on navy | 8.01 | 11.11 |
| secondary on a highlighted card | 7.60 | 10.54 |
| story guidance line | 8.19 | 12.04 |
| result figure labels | 7.96 | 11.17 |
| paper body ink | 7.43 | 10.17 |
| paper metadata ink | 5.70 | 10.17 |
| locked option reason | 8.83 | 9.87 |
| selected card on a brass fill | **1.10** | 11.02 |

Small metadata is 12.5 px rather than 11-12. `tools/qa/owner-review-shots.js` repeats the
measurement on the rendered page (computed ink over the nearest painted surface) and fails below
4.5:1; at 1440 and 1920 the three reviewed screens now report 10-16:1 on every sampled element.

### 3. One card-state system, and no option promoted by position

Available, selected, locked, inactive and recommended now have single meanings in `ui3.css`:
available is quiet, selected carries the brass edge, locked is dashed and muted with its reason,
inactive is dimmed but readable, and `rec` is the only fill that pulls the eye. Story options
were using the bright primary style for whichever option came first; they now all render as
equal available choices, and a story option is never marked recommended.

### 4. Stories answers four questions and folds the rest

The file now reads: **What happened** (latest development with its date), **What is at stake**,
the decision with costs on the keys, and **Where this is handled** when another screen owns the
work. "How this started", developments, the recorded part and the press are inside one
`<details>` record; the right column folds "Elsewhere, and who remembers you" behind a summary,
so three separate panels no longer compete with the decision. Cases without a live decision
still state their stakes.

### Checks at this revision

- `npm test`: 1188 of 1189. The single failure is the pre-existing `qa-lab` `check law.ledger-null`
  case, reproduced at `9bb3025` without these changes.
- `decision-fold`: 0 covered controls at 1280x720, 1440x900, 1920x1080, 2560x1440, 3840x2160;
  the first option row is visible at rest at 720.
- `screen-shots` (15 screens x 3 widths): 45 captures, 0 defects, 0 page errors - this run also
  caught the State screen regression the first version of the brass rule caused, which is fixed
  by scoping that rule to Elections.
- `office-shots --desktop-only`: 42 captures, 0 defects, all seven desktop roles.
- `campaign-shots`: 12 captures, 0 page errors, nothing trapped under the bar at the end of the
  scroll; the shell now carries the bar's height as bottom padding, which is what closed the
  last trapped-button case at 2560.
- `owner-review-shots`: 6 captures (citizen Stories, citizen Elections, Office decision at 1440
  and 1920), page errors none, every measured text sample clears 4.5:1.
- `audit-m16`: no errors, no defects, no overflow.
