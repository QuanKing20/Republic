# CH67: distinct Stories and Lawbook workspaces (V8.4.5, comparison only)

Branch `claude/chamber-stories-lawbook-1218`, exact base #350 CH63-R1 `1a05550fe7d56157602e775a67295b3f81260a7a`. **No production merge, no default switch, no new assets, no spending, no CH65 file edits.** `src/`, `index.html`, saves and every earlier overlay are untouched (test-enforced).

## Build and switches
`node tools/package.js`, then the `comparison-v8_4` .. `_v8_4_4` builds, then `python3 tools/qa/comparison-v8_4_5/build.py` (copies `dist/ChamberV844` to `dist/ChamberV845`, adds `chamber-ch67.css/js`, writes `CH67.json` with hashes).
`?ch67s=A|B` (Alt+Shift+J cycles off/A/B) for Stories; `?ch67l=A|B` (Alt+Shift+M) for the Lawbook. Independent of each other and of `?ch52`, `?ch59`, `?ch63`. Default off: no auto default. Desktop only.

## Problems found in V8.4.4 (screenshots `docs/ch67/sidebyside/`, original column)
- Lawbook: ten status tiles fill the first viewport; at 1440x900 **zero** actual laws are visible (measured: 0 rows above the fold; the first law starts at the footer). "Laws the legislature passed without you" (about 1,200 px) sits above the lawbook.
- Stories: a banner plus a stats header push the decision under the fixed quarter bar; the empty state is one sentence; the papers take a third of the width at all times.

## Design rationale
Both Stories variants are rendered from the real model (`sxStatus`, `sxOpen`, `G.sx`) and reuse production markup for the decision (`sxDecH`, `sxOptsH`, `sxCastH`, `sxPartH`), so every option is the production `sxDo` button with its real cost and lock reason. Both Laws variants use the **CH52 CH63-R1 classifier verbatim** (`CH52.lawCats/itemCat/itemWhy/lawBadge`), so labels, counts and the "Unresolved / Carried out / Struck down" semantics are unchanged. The production banner is shrunk to a 64 px strip; original sections (papers, who remembers you, measured outcomes, laws passed without you) are moved, not dropped, into collapsed panels.

| | Idea | Best for |
|---|---|---|
| **Stories A: case workbench** | Files listed on the left grouped by Needs decision / Open here / Elsewhere / Closed; the selected file fills the right with the decision first, then what happened, stakes, people, and a per-file chronology. | Working one situation at a time, deliberately. |
| **Stories B: agenda** | No selection step: every live decision is a card on the agenda with its options on it, lanes by urgency (Decide, Awaiting, Briefings, Elsewhere, Closed), and a right-hand chronology of every stored development across all files. | Clearing the quarter's obligations at a glance. |
| **Laws A: register** | Search box and ten compact status chips with counts; a dense table (law, enacted, level, status); the selected law's provisions (label, reason, dates, outcomes, court case numbers) and history in a sticky pane. | Looking things up and comparing. |
| **Laws B: statute book** | Vertical status rail with search, laws grouped into chapters by year of enactment, each law an expandable entry with provisions and history in place. | Reading the record chronologically. |

Honest states: no open situation names the state, bills before the legislature, actions left and next election, with real links (Chamber, Drafting, People). Empty lawbook explains each provision label and links Drafting and the Chamber. History uses only stored fields (enactment quarter, start/end quarters, court case numbers); the record has no ruling dates, and the panel says so. "Draft a repeal or amendment" only opens Drafting (it does not prefill, to avoid overwriting a draft).

## Evidence (`verify.json`, `negative.json`, `screens/`, `sidebyside/`; `tools/qa/ch67/verify.cjs`, `negative.cjs`; headless Chromium, axe-core 4)
- Failures 0, page errors 0. Seeds 5, 11, 23; fixtures sparse and populated for both screens.
- Default off: V8.4.5 with no switch has identical Stories/Laws text to V8.4.4 (24/24). G hash and RNG state unchanged across off, A, B (72/72).
- Classification: chip counts and every row's status set equal an independently written classifier over engine rows; provision labels in each opened law equal the expectation; search (in place, same input node, 0 renders), no-match message, per-status filter counts and clear all verified in A and B.
- Authentic transitions: 3 seeds x 8 real steps (enact, court pause, strike, reverse, repeal, expiry, repeal of struck law, hand-built void) x A and B: 48/48 records, 0 wrong. (CH63-R1 had 24/24 for one variant.)
- Actions: the same first live decision clicked in the original, A and B on three seeds yields identical saved state and the same option (3/3). Every option of every live decision exists as an `sxDo` button with the engine's lock state. Counts of live/local/elsewhere files and file or card counts equal the engine.
- Sizes 1280x720, 1440x900, 1920x1080, 2560x1600: no horizontal overflow; first control reachable and unobscured. Measured at 1440x900 populated Laws: actual laws above the fold 0 (original), 11 (A), 12 (B); interactive controls in view 1, 25, 25. Stories populated: controls in view 5, 12, 7. Sparse Stories shows fewer words than the original (599/636 vs 645 characters) but 4 working controls instead of 0. See `verify.json` `sizes`.
- Keyboard: Tab reaches search, chip, row/summary and file buttons; Enter/Space activates; visible focus ring. axe on main content, both variants, populated and sparse: 0 violations (8 pages; first run had 2, fixed).
- Negative control (`negative.json`): breaking the classifier on purpose changes the chip counts and is detected in A and B.

## Limits and open items
- Same as CH63: one machine, fixture states, no human or assistive-technology run, no real browser zoom, not tested against CH61/CH65. The keyboard search probe typed "justice", which matches nothing in that fixture (0 rows); title search is covered by the fill test.
- **Engine, not changed here:** `repealLaw` clears `it.blk`, so the court provenance of a provision struck or paused and later repealed is lost (shown only as Repealed). Needs a separate simulation change after a provenance audit.
- Stories B's chronology uses stored quarter numbers only and shows the 14 newest developments. The 64 px banner is a trade-off against the "every screen has a banner" rule; a taller banner would cost about 90 px of the first view.
- Review judgment needed: which of A/B (if either) should be promoted; no integration or acceptance is claimed.
