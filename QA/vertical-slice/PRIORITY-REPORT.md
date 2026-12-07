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
