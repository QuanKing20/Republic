## Dec 10 LEGISLATURE M1/M2 POLISH: the agenda on the first screen, a finished paper (`freebuff/legislature-polish`)

Branch from `1ebde832` (the accepted PR #189 candidates). Both compositions keep their institutional identity; `src/`,
`index.html`, `assets/` and the Executive L/L2 files are byte-untouched (the runner diffs them, the test asserts the
diff is empty). Nothing is wired into the shipped renderer.

**What the independent review measured, and what changed.**
- **M1's agenda was below the fold** — 920px at 1440 and 1169px at 1920 in an 829/1009px first screen. The member's
  order of business now stands beside the room instead of under it: 377px at 1440 and 381px at 1920, with the whole
  seating plan ending at 752px/886px. The plan no longer runs past the first screen.
- **M1's public gallery is its own page** — a visitors' gallery masthead, the room, the recorded division and the
  chamber's business — instead of the member page with the controls removed.
- **M1's record and arithmetic** — the division carries a carried/not-carried verdict, and the chamber's numbers
  (seats, majority, cloture, projection, slots) stand beside it instead of below the plan. "Campaign" sits beside
  "Open" in each order row, not under the stage rail as a fifth stage; the section header groups its count with its
  title.
- **M2's seat preferences** are labelled fields with a drawn chevron and readable placeholders ("Choose a committee",
  "No second choice") rather than two white native dropdowns showing "—".
- **M2's furniture floor** rose from 8.5px to 9.5px, and the orders column is finished with "Chamber business" —
  other members' bills with the whip's projection — 50.5% → 75.7% filled at 1440 (49.7% → 81.4% at 1920).
- **A live meeting outranks the masthead** in both: it is captioned ("Record of meeting" / "Live meeting in the
  chamber") and the masthead steps back to 40% (M1) and 59% (M2) of its resting height.
- **Depth and state** — layered shadows and a vignette on M1's surfaces, a double-ruled sheet with a deckle edge on
  M2, and session lines read from the model (bills before the chamber, divisions recorded, slots left).

**Measured before/after, not asserted.** `tools/qa/art-director/legislature-polish.js` reads the baseline evidence
(`LEG_BASELINE=1` on `1ebde832`) and the polish evidence, recomputes 27 rows and exits 1 when a goal did not move.
All 27 met, 14 moved in the intended direction. The captures differ 37.9% (M1) and 18.3% (M2) at 1440, 41.7%/17.6% at
1920 — the paper keeps its layout and changes its furniture, the floor changes its composition. 18/18 clicked
controls still act on the model, 24/24 contract gates pass for each candidate, 0 low-contrast text nodes, saves
round-trip byte-identically. Median render + mount: M1 12.1 → 16.9 ms, M2 16.6 → 14.1 ms (the chamber-business table
adds whip projections; the number varies run to run and is reported, not hidden).

**Checks:** `node tools/qa/art-director/legislature-parity.js` exit 0, `rejects []`; `node
tools/qa/art-director/legislature-polish.js` exit 0; `node --test tests/art-director-legislature.test.js` 13/13
(including a negative control that feeds the comparison a worse candidate and requires it to fail).

**Open:** independent visual acceptance is still Freebuff 2's; the fixtures remain one state and one seed per role;
the meeting fixture is staged; production integration is not attempted.

## Dec 10 LEGISLATURE INSTITUTIONAL PILOT: two chamber compositions, both contract-passing (`freebuff/legislature-pilot`)

First institutional workspace after Executive. Built on `8cb41169` on a separate branch; the approved Executive L and
L2 files, `src/`, `index.html` and `assets/` are byte-untouched (the runner diffs them against the base revision and
the test asserts the diff is empty).

**Research first.** `docs/research/legislative-workspace.md` records the sources (UK Order Paper / Votes and
Proceedings / Division List; the House Clerk's roll-call record and by-party table; CRS on Rule XXII and the Senate
floor; the European Parliament's hemicycle seating rules), what a member actually reads, what was deliberately
simplified, and why the agenda and the record are two surfaces.

**Two compositions, not a reskin.**
- **M1 "The Division Floor"** — a dark chamber: the painted chamber behind a scrim as the masthead; the recorded
  division as four counts with the names behind a disclosure; the game's own `hemi()` as the room (its seat clicks
  intact); a numbers rail (seats, majority, projection, schedule); the order of business with a four-stage
  progression; committees with chairs; caucuses; recorded divisions; routine business.
- **M2 "The Order Paper"** — a legislative paper: `ORDER PAPER` masthead, numbered orders of the day, committee
  notices, members' notices, leadership, and a whip's margin carrying seats / majority / cloture (Senate) /
  projection / slots, a compact division box and an engraved seating plan.

Neither is L's reading column. They differ over 64% of the 1440 capture.

**Preservation is measured, not claimed.** `tools/qa/art-director/legislature-parity.js` reads the shipped `vL()`
handler inventory across seven fixtures (state representative, committee chair, state senator, U.S. House, U.S.
Senate, out of office, a live negotiation), requires every gameplay handler family in both candidates (two named
relocations: the chamber tabs and the per-bill open become in-place picks), then clicks real controls and reads the
model before/after. 18/18 interactions act on the model. Rendering is read-only, saves round-trip byte-identically
(`SAVE_VER` 11), the public gallery offers no member control, and the page's seats, majority, division tiles and
figures are read back from the model and asserted.

**PR #187's contract judges it.** All twelve common gates have pass receipts at 1440×900 and 1920×1080 for both
candidates; `functionalGate` returns pass, `failed: []`, `missing: []`. 0 low-contrast text nodes in 20 measurements,
0 unreachable controls, 0 px overflow, 0 clipped text. Median render (same state, 5 runs): shipped 7.4 ms, M1 11.9 ms,
M2 12.4 ms.

**Defects found and fixed in this pass.** A prototype root named `.lg` collided with production's chart legend
(`display:flex`) and laid the whole floor out as one row; two coexisting sheets recoloured each other through shared
component classes (the paper's division box turned navy) — every shared component is now scoped to its composition.
A body-level `data-lg` attribute was being read instead of the root's `data-ch`. Painted portraits inside collapsed
business report `naturalWidth 0`; `checkVisibility()` distinguishes "not painted" from "broken", and `decode()` on a
loading `file://` webp can hang, so the measure races it.

**Checks:** `node tools/qa/art-director/legislature-parity.js` exit 0, `rejects []`; `node --test
tests/art-director-legislature.test.js` 11/11; `node --test tests/art-director*.test.js` 103/103.

**Open:** opt-in QA only — no settings toggle and no shipped-renderer change; independent artistic acceptance is
Freebuff 2's; one state and seed per role; the negotiation fixture is staged; production bill cards are reused inside
both compositions. Evidence: `QA/screenshots/art-legislature/` (30 captures, `evidence.json`, `report.md`).

## Dec 9 EXECUTIVE-L2 INTEGRATION PREFLIGHT: opt-in, judged by PR #187's contract (`freebuff/u1-u2-152`)

Third pass. The candidate is a **runtime adapter**, not a replacement: it wraps the game's own `render` once and,
only while `EXL2.on`, mounts L2 into the Executive tab. `src/govui.js`, `src/screens.js`, `src/exec.js` and the
shipped CSS contain no reference to it; the default screen is captured beside it from the same saved state.

- **PR #187's contract is used, not imitated.** `tools/qa/institutional-design/contract.js` is vendored verbatim from
  `chatgpt/institutional-design-contract` (same `L_REFERENCE`, 12 common gates, 2 viewports), and the verdict is
  `functionalGate(receipts)` itself: **pass**, `failed: []`, `missing: []` at 1440×900 and 1920×1080.
- **Receipts carry measured evidence**, not booleans: 11/11 required handlers (shipped 60 controls, candidate 63);
  0 low-contrast nodes; authority-meter luminance Δ 0.24; 21/21 images complete, 0 undecoded (SVG portraits have no
  intrinsic width, so `naturalWidth` was the wrong test and `decode()`/`complete` is the right one); 0 clipped text
  elements; 0px overflow; statuses present as words.
- **It survives play:** Enter on a focused decision option resolves it and remounts the desk; a quarter advanced at
  the election hands over to the dossier; the Courts tab is production; switching back remounts; adapter off
  restores `.exec-spread` and removes `data-exp`. Focus follows a remount (this first failed because the restore
  searched only `[onclick]` and queue entries are links).
- **Integration conflicts found and resolved:** shipped cream ink on parchment (14.5:1 after the paper re-inks it);
  header height (measured 94px, `--exl2-top` set before mounting instead of trusting 102px); handler re-render;
  focus loss; portrait crops counted separately from clipped text; and L2 now passes with `executive-l2.css` alone,
  with no dependency on the material or L stylesheets.
- **Checks:** `node tools/qa/art-director/integration.js` exit 0 (`verdict: pass`, 4 captures, gameplay true, save
  identical, 1,285,666 bytes, version 11); `node --test tests/art-director-integration.test.js` **7/7**;
  `node --test tests/art-director*.test.js` **86/86**; parity and material evidence regenerated after the source
  changes.
- **Limitations:** no settings toggle in the game and nothing loads the adapter unless a QA script injects it; one
  seed for the gates; functional receipts only — independent artistic acceptance remains **HOLD**.

### Register readability (same pass)

The queue was cutting the names it exists to carry. Measured before: titles 12px on one line with an ellipsis
(`Washington’s order: Federal ho…`), due labels 8.5px uppercase. After: titles 12.5px over two lines with the whole
name in `aria-label`, due labels 10px sentence case (`in 2 quarters`), cabinet measurements 10.5px. The runner now
records computed sizes and asserts `titleSize >= 12.5`, `dueSize >= 10`, `dueUpper === false`, `unnamed === 0`,
`seatNoteSize >= 10` for both in-office roles; 2 of 4 long titles clamp in the edge state and both keep their name.

## Dec 9 EXECUTIVE-L2 EDGE COVERAGE: backlog, setbacks, disputes, emergencies, conference reports (`freebuff/u1-u2-152`)

Second pass on L2. L is still byte-identical; the desk gained the two measurements it had dropped and the runner now
proves the edge states instead of describing them.

- **Restored the shipped cabinet's measurements.** Each seat now carries `budget ±x% · N unresolved cases · court
  setbacks · staffing · morale`, in the model's own units (`a.bk × 12`, the cabinet tile's own multiplier). Measured:
  in a state whose agency is understaffed the roster reads `41 unresolved cases · 2 court setbacks · staffing 38`,
  and the shipped screen shows the same backlog (`production: true` in evidence).
- **Conference reports are described as compromises.** A bill whose own history contains `conference vote` is headed
  *Conference report* with a provenance line above the shipped signature row; the bills without that history are not.
- **The desk refuses to serve someone else.** `L2` renders `LO` when `exLv()` is null: out of office it hands over,
  wears the dossier's stylesheet and offers 0 executive handlers, instead of drawing a pen nobody holds.
- **Edge states from the model's own constructors:** `exDisaster()` for a wildfire, `mkOrder("F")` + the dispute
  decision exec.js posts (clicking *Sue* files a real case), and the history `conference()` writes. Clicked: 3/3
  (`disputeSue`, `emergencyDeclare`, `conferenceReport`), 18/18 interactions in total.
- **Natural negotiations, six seeds:** pressing the desk's own Submit in 6 of 6 seeds (40 quarters each) returned a
  talks state with 3 named demands, and Accept concluded all six budgets. A harness defect was found and fixed here:
  Submit re-renders the page, so the mounted desk disappears before a probe can read it.
- **Saves and long runs:** seven states reload byte-identically and render identically, `SAVE_VER` stays 11; 24
  quarters with the desk drawn every quarter (career end → dossier hand-over; and a re-appointed run for the desk
  itself) with no agency fault, no unreadable roster line and a stable save.
- **Checks:** `node tools/qa/art-director/parity.js` exit 0, rejects `[]`, 16 captures; `node --test
  tests/art-director-parity.test.js` **14/14**; `node --test tests/art-director*.test.js` **79/79**; `material.js`
  exit 0 (L unchanged).
- **Finding, not worked around:** the model never grants federal emergency power (`emOn("F")` is always null; only
  `E.em.S` is ever written), so the federal emergency card is unreachable in production.

## Dec 9 EXECUTIVE-L-PRODUCTION-PARITY: L kept, its desk completed, three roles (`freebuff/u1-u2-152`)

PR #187 approved a shared artistic identity with institution-specific designs, and the owner loves Candidate L.
This pass keeps L byte-identical (`sha256 653b7c8e…4d11d`, pinned by a test), adds **L2** as the production-parity
extension of it and **LO** as the observer's dossier. `src/screens.js`, `src/govui.js` and the shipped CSS are
untouched; no merge, spending or mobile work; `review.js`/`preference.js` are Freebuff 2's.

- **Every Executive interaction now exists and is clicked.** The runner reads the shipped `vX()` screen and its
  handlers (59/63/15 controls for President, Governor, observer), then requires and exercises 14 handler families:
  decision options, budget step/submit/accept, sign, veto, nominate, staff-nominate, dismiss, issue and revoke
  orders, dossier, courts, legislature — **15/15 pass**, each comparing the model before and after a single real
  click. The shipped rail's section jumps are *relocated* to inline desks and that is recorded, not imitated.
- **Three compositions, not one template.** The President keeps L's reading column and sticky register; the
  Governor gets a two-sheet spread (≥1560 px) over a register band and is titled for the state; the observer is a
  slate dossier with a portrait, **zero** parchment and **zero** executive actions, stating that the branch is not
  theirs. Measured: titles, plates, register position, columns and parchment counts all differ; parchment matches
  documents exactly (5/5, 8/8, 0/0).
- **Readability, composition, scrolling, accessibility.** Body stays 14 px with a 232 px margin note; below 1520 px
  the five instruments move to their own ruled row instead of crowding the byline at 18 px; the register gains a
  “The desks” list that lands budget/orders/signature/cabinet in the reading position. Rendering is read-only for
  all three roles (`saveText()` identical, no person created); 63/62/9 controls reachable and hit-tested, 0
  overflow, **0** WCAG AA text failures in 10 state × width measurements.
- **Defects found and fixed here:** the L baseline capture was unstyled (its stylesheet was not injected, so the
  first pixel comparison measured a missing file); the shipped signature row set cream ink on parchment (1.04–1.66:1)
  and the paper now re-inks it; six harness defects (unserialisable probes, a frozen page clock that deadlocked an
  image decode, three wrong selectors, a historical-nomination read) were fixed in the runner, never in an assertion.
- **Reusable methods:** `tools/qa/art-director/directions.js` (extract/hash one direction), `EXPROTO.renderString`
  (markup without a page), and inventory-derived parity (production controls are read, not hand-listed).
- **Checks:** `node tools/qa/art-director/parity.js` exit 0, rejects `[]`; `node --test
  tests/art-director-parity.test.js` **8/8**; `node --test tests/art-director*.test.js` **79/79**;
  `node tools/qa/art-director/material.js` exit 0 with K→L pixel changes reproduced exactly (64.60/71.67/65.83/72.90%).
- **Evidence and hold:** `QA/screenshots/art-executive-parity/` (14 PNGs at both resolutions for both roles plus
  immutable L, `report.md`, `production-inventory.md`, `evidence.json`). Independent artistic acceptance remains
  **HOLD**; L is preserved, not certified better.

## Dec 9 ART-MATERIAL-DEC9: a mixed-material Executive alternative from K (`freebuff/u1-u2-152`)

Assignment #65 7567035147. The owner recorded that Candidate K “still looks great” but was **uncertain**
about its light background: not a rejection, not an approval. K stays immutable at `baf7cadd`; direction L is
one coherent darker alternative built from the same state and production handlers. `src/screens.js` is
untouched; no merge, spending, mobile work or owner gallery.

- **Material, not arbitrary recolour.** The workspace becomes a dark desk (board `#12100c`, rail `#0e0c09`,
  engraved instrument panels); parchment (`#f0e6d2`) is reserved for the only real documents — the three
  decision memoranda. The painted office plate stays at 134 px. Measured: 3 paper elements = 3 light
  surfaces, board luminance 0.005, all three instruments dark; body 14 px, type steps 5 → 3.
- **Decision priority and composition.** Matters are sorted by deadline (stable), the first carries a
  **Priority** flag and oxblood spine, the desk names the first due, and the sticky rail repeats the queue
  as jump links. The rail pins at 102 px below the header; the first decision's actions clear the bottom bar
  by 146 px. Body copy runs 476 px (~65 characters) beside a 232 px “Why it matters” margin note.
- **Function preserved and measured.** 6/6 options dispatch their own `inboxAct(id, option)` in both K and
  L; labels/handlers match production `itemH` (`productionParity: true`); Enter on a focused option
  dispatches; `bSet` moves 0→+1→0 in both states; rendering leaves `saveText()`, queue and people identical.
  20/20 state-A and 16/16 state-B controls are reachable and hit-tested at their centre; 0 a11y, overflow
  or page errors. K/L pixel change 64.60%/71.67% at 1440/1920 in state A.
- **Defects fixed during the pass:** actions were moved into the text column (first memo 315 → 251 px); the
  runner was corrected from 1920×900 to a real 1920×1080; the sticky rail was moved out from under the
  94 px header; the cleared desk no longer says “Decisions awaiting you”.
- **Checks:** `node tools/qa/art-director/material.js` all contracts pass; `node --test
  tests/art-director-material.test.js` **8/8** (K kept as baseline, J as the truncation negative control;
  evidence hashes and source blobs are pinned).
- **Evidence and hold:** `QA/screenshots/art-material-dec9/` holds K-before/L-after at 1440×900 and
  1920×1080 in both states, full pages, `report.md`, `production-inventory.md`, `critic-handoff.md` and
  `evidence.json`. `production-inventory.md` lists the missing signature desk, nominations, orders, budget
  submission, program and governor/observer variants. Independent artistic acceptance is **HOLD** for
  Lane 2; L is a candidate, not certified better.

## Dec 9 ART-REFINE-DEC9: the rejected Executive brief rebuilt from the independent critique (`freebuff/u1-u2-152`)

Assignment #65 7565953409, from start `a7819c68`. Freebuff 2's rejection of Candidate J (#184) is the brief, not
a style note. Direction K keeps the game's own actions and changes the page: every queued matter in full, a framed
paper sheet on the dark desk, one portrait per person, an adjustable ledger, and a populated post-decision state.
No gallery, merge, spending or mobile work; `src/screens.js` is untouched.

- **The functional defect is gone.** J's third matter was one generic `Decide` that approved as drafted and hid
the body and two options. K renders **3/3 matters** with body, reasons and **6/6 options**; each dispatches its
own `(id, option)` and resolves the item (6/6 measured). Labels and handler strings match production `itemH`
(`productionParity: true`). Rendering is pure (`saveText()` identical; queue and people unchanged).
- **Reach measured, not assumed.** Every control scrolls clear of the fixed bar: **17/17** at 1440, **16/16**
after the desk is cleared, **150 px** trailing clearance, 1,995 px content in an 829 px column. The Education
budget control moves the real model 0 → +1 → 0 in both states.
- **Material and hierarchy.** A 16 px dark mat and a 3.61:1 paper edge replace the cream expanse (paper/mat
18.48:1); a painted 120 px office plate bridges the shell and the page. The President's portrait appears **once**
in the whole document (the shell); the masthead carries the room, not a duplicate face. Body copy is **14 px**
with **5 measured type steps** to a 40 px display; buttons are square document actions, not web pills.
- **Empty state is real.** After all three matters are decided through `inboxAct`: 0 matters, 6/7 confirmed,
budget still open, 16 controls reachable. A settled budget is a sentence rather than seven 0% rows, and the
department review (staffing, morale, money) carries the lower column.
- **Measured change vs the rejected J:** 38.92% of pixels at 1440, 42.00% at 1920. The full page is taller
(1,885 px vs 836 px) because full context and options were restored; that is a deliberate trade, not a score.
- **Checks:** `node tools/qa/art-director/refine.js` all contracts pass; `node --test
tests/art-director-refine.test.js` 6/6 (J is the negative control); all Art Director suites **63/63**.
- **Evidence and hold:** `QA/screenshots/art-refine-dec9/` holds J-before, K-after and state B at both widths,
full-page captures, `report.md`, `critic-handoff.md` and `evidence.json`. Independent artistic acceptance is
**HOLD** until Lane 2's repaired critic reviews the images; this pass does not certify K as better.

## Dec 9 ART-EVOLVE-DEC9: defects fixed, then one real Executive evolution cycle (`freebuff/u1-u2-152`)

Review 7562998122's intake/archive defects are corrected first, with negative tests, and then one bounded design
cycle was run on Executive. No gallery page was built for the owner and no merge was made.

- **Archive:** an explicitly rejected design can no longer become an elite (rejection outranks support; an exhausted
  niche reports no elite); synthesis excludes every component of a rejected design; preferences are credited to the
  side named by `winner`; `memory()` verifies the ledger chain and refuses a broken one; duplicate detection is by
  verdict digest, so legacy/sessionless exports cannot be counted twice; owner records are `pack-verified` only after
  every shortlisted render is re-hashed at its recorded path against the published digests; missing structure is
  `skipped`, never a default niche; niches include the workspace. Suite 14/14, all Art Director tests 57/57.
- **Owner gallery-v7 export:** the published 1440/1920 SHA pairs match the local v7 assets exactly; the record now
  carries them and ingest returns `pack-verified`.
- **Cycle:** direction G (owner-liked layout and artwork) was rendered as the before at 1440/1920, then a new
  composition J was built: portrait-led two-column morning brief, paper ledger kept, cabinet as a portrait ribbon.
  Three correction rounds from measured findings (clipped money strip → two full memos + compact third; seven “DO”
  plates → docket codes; unbalanced columns → record and money moved under the decisions; portrait profile restored
  as a labelled control). Result: **1,490 → 836 px tall (−44%)**, 13 → 6 blocks, 4 → 2 column roots, new niche
  `Executive|2|dense|two|brief` among 70 designs, 40.82%/48.74% pixel change at 1440/1920, no objective gate failures
  at either width, budget action moves the real model.
- **Evidence and hold:** `QA/screenshots/art-evolve-dec9/` holds before/after, full-page captures, `report.md`,
  `critic-handoff.md` and `evidence.json`. Independent artistic acceptance is **on hold**: no Lane 2 critic artifact
  and no runnable vision model on this machine. The cycle is developer-measured, not certified better.

## Dec 9 Lane 1 Art Director: owner feedback by kind, review-bound evidence, and a quality-diversity archive (`freebuff/u1-u2-152`)

Owner redirection (issue #65, comment 7562205701) put feedback intake and candidate evolution ahead of further
visual polish. No new gallery was built, no game source changed, and `review.js`/`preference.js` were left to
ChatGPT's #183.

- **Feedback is stored in the shape it was given.** `tools/qa/art-director/feedback.js` writes an append-only,
  hash-chained ledger with separate channels: finalist pairs (the only training evidence), ties, rejections,
  unanswered decisions, shortlists and component marks. A shortlist is one "kept" observation and states
  `absoluteApproval: false`; nothing infers a ranking or an approval from it.
- **Session and manifest binding.** The gallery and studio pages now derive a per-review session id, key their
  saved answers by the manifest digest (so two runs on one machine cannot merge), and export both. A bound
  verdict is accepted only when the digest recomputes, the session is present and the pack it names still records
  the same digest; an edited image or a rebuilt pack is refused, and old files are labelled `legacy`, never
  verified. Built gallery packs are immutable — rebuilding in place is refused.
- **The owner's gallery-v7 record** (`owner-feedback/executive-v7.json`) records favorites 2, 4 and 7, artwork
  good on 2 and 7, layout good on 7, no finalist comparison and no blanket rejection. The original verdict file is
  not on this machine, so the record says `verdictFileStatus: missing` and cites the transcript instead; the local
  v7 pack verifies the image digests when it exists (`pack-verified`).
- **Quality-diversity archive.** `tools/qa/art-director/archive.js` keeps one elite per measured composition
  (columns, block density per viewport, page depth, how the page opens), never per colour, scores only by owner
  statements about the exact bytes, and proposes empty niches. Synthesis takes a component only from a design the
  owner marked good on that component, and refuses with a reason when no such evidence exists.
- **Benchmark, local packs:** 8 packs, **63 designs, 8 occupied niches of 144, 49 ms**; 245 pairs differ
  structurally, 7 share a composition and **6 of those 7 are near-identical recolours**. That is the measured case
  for "materially different compositions".
- **Tests.** New `tests/art-director-feedback.test.js` 9/9: bound verdict accepted, edited image / missing session /
  rebuilt pack refused, page carries manifest and session key, immutable pack, channel separation, ledger tamper and
  replay detection, owner-v7 record semantics, archive niche/recolour behaviour, evidence-only fitness and
  synthesis refusal. All Art Director suites **52/52**.

## Dec 9 Lane 1 review 7561844893: ancestry is proved from the candidate's history, and paths cannot leave the root (`freebuff/u1-u2-152`)

The independent review accepted the Press interface work and held provenance: `assertReachable()` treated a successful
by-SHA fetch in a shallow clone as proof that the commit is an ancestor of HEAD. It is not. A host serves any commit
reachable from any ref, so a sibling branch's tip is served and resolves locally while lying outside the candidate's
history. Independently reproduced in a disposable repository (main plus an unrelated sibling branch, depth-one clone of
main): `fetch --depth=1 origin <sibling>` succeeded, `cat-file -e` succeeded, `merge-base --is-ancestor` correctly failed.

- **Ancestry is walked, not inferred.** `requireAncestor()` asks `merge-base --is-ancestor` first; in a shallow checkout
  it deepens the candidate's own history in bounded steps (128, 512, 2048 commits) and, if the boundary still hides the
  commit, unshallows once — all with `--filter=blob:none`, so no image blob is fetched. Every answer comes from the local
  graph; if the relation cannot be proved the test fails closed. A commit origin serves is used to obtain objects, never
  to establish ancestry.
- **Cost of the honest check, measured against GitHub** from a CI-shaped depth-one clone of `10a0f25c`:
  `fetch --deepen=128 --filter=blob:none` took **1.8 s and added 2 MB for 358 commits** (the checkout already carries
  370 MB of working-tree blobs), after which `513d45ba` was a proved ancestor. The blobless by-SHA fetch for the tree and
  hash checks is unchanged.
- **Path validation restored.** `!s.file.includes("\\\\")` matched two backslashes, not one, so a single `\` passed; a
  `..` segment that resolved outside the evidence root also passed. `evidenceFile()` now rejects absolute paths, drive
  letters, any backslash, parent-directory segments, and any resolution outside the repository root, and it is the only
  way the image tests reach a file.
- **Negative fixtures, so the rules can fail.** One new test builds the sibling-branch repository in a temp directory,
  clones it depth-one and full, proves that the by-SHA fetch and cat-file accept the sibling, then requires the shallow
  checkout to deepen for a real ancestor, requires both checkouts to reject the sibling, and requires the full checkout
  to need no fetch. A second test feeds the path validator single-backslash, double-backslash, UNC, `..`, absolute and
  drive-letter fixtures plus a real path that must resolve. Provenance suite 6 → 8 tests.

## Dec 9 Lane 1 CI repair: the atlas follows the Press interface, and evidence survives a shallow checkout (`freebuff/u1-u2-152`)

Two hosted jobs failed on PR #181 for defects in the checks, not in the game. Both were reproduced locally before
being corrected, and neither correction relaxes what is asserted.

- **The visual atlas waited for a banner Press no longer has.** `tools/qa/gui/gameplay-art-preview.js` waited for
  `main.view>.scene.editorial-hero` on the Press screen, which the newspaper front replaced; the hosted job timed out
  on that locator. The reader-facing assertions now use Playwright's accessible roles — the running head
  (`heading level 2`, exact outlet name) and the `Editions` navigation, whose pressed button must name the visible
  paper and whose four buttons are the three outlets plus Poll Watch. The computed-ink and plate checks stay in one
  explicit component contract (`main.view>.press-front`), and still require a dark paper (luminance < 0.1), light ink,
  the decoded `news-room` plate and no generic scene banner stacked above it. The screen atlas no longer assumes one
  hero shape: Elections keeps the painted editorial hero, State is checked for its `.rp-mast`, Press for its
  `.press-front`, and the two mastheads must have no `.scene` banner above them.
- **The provenance suite required history a hosted checkout does not carry.** A `--depth=1` clone (CI's default) does
  not contain the commits the manifest names, so `git cat-file` and `rev-parse <rev>:src` failed on jobs 148533510750.
  The suite now fetches exactly the named commits — full-SHA arguments through `execFileSync`, never a shell — with
  `--depth=1 --filter=blob:none`, because every check reads source trees, not the repository's image blobs. When the
  clone is shallow it also asked origin for the commit by SHA. **That was not an ancestry proof** — a host serves any
  commit reachable from any ref, including a sibling branch's tip — and it has since been replaced by the chain walk
  recorded above. A server without partial-clone support falls back to a plain depth-one fetch; no assertion is skipped.
  Measured on commit `513d45ba`: tree-only **61.5 KiB in 0.77 s**, the same commit's full snapshot **369 MiB in 8.8 s**.
- **Historical integrity and candidate freshness were the same assertion, which is why later work broke it.** The old
  test demanded `git diff <capture> HEAD -- src index.html` be empty, so any legitimate integration after the capture
  invalidated published evidence. Integrity stays timeless (the capture names a real, reachable commit whose `src`
  tree and `index.html` blob are exactly the recorded ones; every image hash and both-width before image still
  match). Freshness is now its own test against the checkout: the candidate must descend from the reviewed capture,
  and if its game source has moved on, the page must name the revision it shows and never claim to be the current
  build. New images can therefore be captured when they are made, without rewriting history.
- **Tests.** `tests/visual-preview-provenance.test.js` 6/6 in a real `--depth=1` clone whose origin was GitHub
  (4.1 s, two tree-only fetches) and 6/6 in the full checkout; `tests/workspace-executive-press.test.js` 21/21, with a
  new banner contract test pinning that Press and Nation own their screens, so the atlas and the interface cannot
  drift apart again; `node tools/qa/gui/gameplay-art-preview.js` (desktop profile, the command CI runs) completes at
  1440 and 420 with `screen-atlas` at both widths; full `npm test` **1362/1362** (198 s). No game source, save format or artwork
  changed in this pass.

## Dec 9 U5: one Executive room, one visual language, and the gallery checks that were too weak (`freebuff/u1-u2-152`)

The owner's second review asked for a production Executive interface synthesised from the shortlist instead of a sixth
gallery, a shared premium language across the five workspaces, real UI research, and a narrow fix of the gallery
verification defects in #63. This pass changes presentation only; simulation, saves and approved artwork are untouched.

- **The Executive room is now the President's desk.** A masthead plate sits over the painted office, with five engraved
  instruments (approval, coalition, economy, standing, next test) read as a single row of dials. Decisions are a ruled
  ledger, not a stack of cards. The cabinet is a portrait wall with performance rings and one line of standing business;
  the budget and the orders register are documents below the fold. Nothing on the page is a bare number: every
  instrument names its source, every ring its measure. `cabH`/`adminStripH` were replaced by `cabWallH`/`execRailH`/
  `execQuietH`; `vX` builds its main column lazily so the same code renders for a legislator (verified in the harness for
  all five tabs).
- **A shared kit, not five restyles.** `src/institution.js` is the visual grammar: `rpMastH` (plate + kicker + rule),
  `rpStatsH` (engraved instrument row), `rpFigureH` (numbered chart plate with caption and source), `rpRingH`,
  `rpBarH`, `rpLedgerRowH`. Nation gets an atlas masthead with map-and-trend figures; Economy and Energy their numbered
  plates (Energy also a capacity-mix bar); Press becomes a newspaper artefact with its edition above the wire. The
  global banner is suppressed for Executive, State and News because each now owns its masthead.
- **Research.** `docs/research/executive-command-center.md` records what CK3, Victoria 3, Suzerain, Football Manager and
  RimWorld actually do with a national dashboard, what Republic was missing against each, and the one rule taken from each.
- **Gallery verification, fixed at the cause (#63).** Six narrow defects, all in the existing tools:
  1. Every candidate is photographed from one validated `saveText()`/`loadText()` snapshot, restored before each
     capture at each width — the "identical state" claim is now proved, not assumed (a click could previously move the
     state for the next candidate).
  2. The functional check is a per-screen contract (`selector`/`reset`/`read`), so Courts and Justice can prove their
     own real control and the Executive budget step is measured from zero for every direction (C and D previously read
     as "did not move" because A had already filled the request).
  3. The action check runs after the last capture and restores again, so no screenshot ever shows a clicked state.
  4. Accessibility is measured at each width, and rejection is evaluated per width: a design can pass at 1440 and clip
     or lose a name at 1920.
  5. The studio export verifies the hash of **every** rendered width, not only the first, before crediting a verdict.
  6. `restore` passes one argument to Playwright (the two-argument call fails the whole build) and progress is printed
     per capture.
- **Evidence.** `node tools/qa/art-director/gallery.js --into=8`: 9 directions, 21 renders, **0 rejects**, all nine
  click reports `changed: true` from a zeroed request, noise floor 0.5 %, minimum pairwise difference 28.74 %; the pack
  records `accessibilityByWidth` (0 unnamed controls, 0 AA failures, 0 px overflow at both widths).
  `node tools/qa/art-director/verify-gallery.js --screen=executive --version=8`: hash-bound export with both widths,
  0 errors, 0 external requests. `node tools/qa/visual/workspaces.js`: 5 screens × 2 widths, 0 page errors, 0 external
  requests, 0 missing art, no overflow; output in `qa-report/visual-preview/` (`preview.json`, `index.html`, `shots/`).
- **Tests.** 3 new pins in `tests/art-director-gallery.test.js` (wide-render tamper refused, contract-driven action,
  restore-before-capture order and per-width accessibility), 10/10; `art-director-studio`, `art-director`,
  `executive-prototypes` green.
- **Open.** Courts/Justice previews belong to Freebuff 2; the owner's verdict still decides which synthesised room ships.

# Development log

## Dec 8 U1 and U2: the command bar leaves the content plane, and the last reading samples (`freebuff/visual-u1-u2`, stacked on consolidated #152)

Closes the two findings the independent review left open on the visual lane (coordination ledger #65, comment 7501056132).
Only presentation, the visual audit and its tests changed: no simulation, storage, scanner, workflow or asset file is touched.

- **U1, the real defect.** The bar was a fixed overlay, so it *painted over* content: on the Stories petition decision at
  1920×1080 the bar's top sat at y=1009 while the decision block ran from y=724 to y=1494, and the row of outreach buttons
  at y=959-1052 was 47 % covered at every probe point (42 % of one label at 2560). Bottom padding cannot move content that
  is drawn over, so the shell is now a frame: `body:has(.shell)` is a 100vh column, `#bar` is `position:relative` with the
  rail offset, and `.shell > .main` is the scroll region that ends exactly at the bar's top edge (1008.5 px at 1920,
  1345.72 px at 2560; measured, no sub-pixel overlap). The desktop zoom (`body.style.zoom` 1.333 at 2560) is divided back
  out of the frame height, or the frame would be 4/3 too tall and push the bar off-screen.
- **Scroll plumbing.** The window no longer scrolls, so the four places that moved it move the column instead: `appMain()`
  (`ui.js`, guarded because the test harness has no `querySelector`), the render snapshot/restore in `menu.js`, a finished
  conversation returning to the top (`office.js`), and the skip link.
- **The audit follows the same region.** `pageRoom`/`pageTo`/`pageEnd` read the column (inlined, since Playwright serialises
  the function source), the end-of-page view scrolls it, `reach()` steps the nearest scrollable ancestor, the page's own
  column is left out of the pane walk (it is measured by the page pass), and horizontal overflow is read from the column's
  `scrollWidth` so a clipped body cannot hide a reflow defect. Label probes keep the 1 px inset the hit grid already had: the
  single surviving label finding was a probe 0.07 px above the seam on a control that was 35/35 reachable.
- **U2, measured inks.** The muted ramp was raised at the token (`--mut` `#c6d1de`→`#dbe2eb`, `--clarity-muted`
  `#c0c7d0`→`#d5dce5`), and seven individual pairs were fixed where they were read: press mast labels 5.39-6.05→7.1-10:1,
  the case-file kind label 5.06-5.19→9-10:1 (mixed towards white so each case keeps its hue), the decision slot price
  6.57→7.7:1, the candidacy status 6.66→8.4:1, negative differences 5.87-6.39→7.3:1 (also `--no`), trail coverage
  5.67→7.4:1, and the election-cycle labels that inherited `opacity:.8` from `style.css` (6.40-6.53→9.1:1). The record
  disclosure under a case was an 11 px-tall click target and is now 25 px.
- **Result, same command both sides** (`node tools/qa/visual-audit.js --game --views=desktop`, 11 scenarios × 6 views,
  0 page errors, coverage complete): **186 → 9 findings**; high 4 → 0, medium 2 → 0; `occlusion.hit-test` 26 → 0,
  `occlusion.edge-strip` 9 → 0, `occlusion.label` 3 → 0, `contrast.comfort` 137 → 0, `target.small` 11 → 9. The nine
  left are one advisory family: the 84 × 8 focusable trust bar (`span.rb2`, `role="img"`) is measured as a small pointer
  target although it is a focusable indicator, not a button; it stays in the report rather than being filtered.
- **Tests.** Five new pins in `tests/sprint-visual.test.js` (frame rules, scroll plumbing, audit region, seam tolerance,
  measured inks). Full suite **1253/1253**.

## Dec 7 Freebuff desktop sprint reconciliation
## Dec 7 scrolled coverage, reading target and scanner reconciliation (`freebuff/visual-sprint-2`, base `freebuff/visual-sprint` @ `5d38e56`)

Second pass on the desktop visual lane, on top of PR #147 rather than beside it.

- **Scrolled panel testing.** The desktop views only ever judged the first screenful: `collect()` skips text parked outside
  a scrollable box, and nothing scrolled the document. The `panes` view now walks the document to 50 % and 100 % and each
  scrollable pane to its top, middle and bottom, scoped to the pane. **100 -> 120 views, 39 scroll positions, 0 page errors.**
  `--views=panes` runs the walk alone, and a misspelled `--scenarios` is now an error instead of an empty document that
  claimed complete coverage.
- **Findings.** 182 -> 52 with the new coverage; on the identical 100 views **108 -> 50**, `contrast.comfort` 63 -> 6 (
  worst reading 5.14:1 -> 6.07:1 across all 120), `target.small` 1 -> 0, AA contrast and clipping failures 0 throughout.
  The 44 remaining occlusion findings all name the fixed `#bar` and every one is `trapped=false` with `focus.obscured` 0:
  verified and documented in `docs/VISUAL-CHANGELOG.md`, not hidden by a rule change.
- **Root causes fixed.** Party-badge fills (`#35629f`/`#a8403a` -> `#2f5891`/`#963630`, 24 readings); the 2026 clarity rule
  that painted candidacy cards with a neutral `#39434e` plate (5.19:1) now scopes itself away from `.cdc`; the muted
  secondary ink ramp; the hero scrim under scene art; the Yea/Nay inks in voting records; the "You" link's missing 0.2 px.
- **Collector rule after reconciliation.** #149 was written against the older `parked` rule (text not fully inside a scroll pane is neither clipped nor sampled). #148 had already replaced it: contrast is sampled only on lines fully inside the scroll pane, while clipping is still checked on every intersecting line. This tree keeps #148's rule (the stricter one: nothing that was clipped is lost) and #149's pane walk on top of it; the source test was retargeted accordingly and the browser calibration (`visual-audit.js --calibrate`, including its four scroll controls) passes.
- **Scanner: not part of this reconciliation.** Commit `6c55c61d` (a blanket history exception for the `2e781a1342` coordination fixture)
  is deliberately not imported: the integrated candidate (#145) already carries the stricter exception pinned to the exact added line
  (`lineSha256`) with the verified-fixture report, and `tools/qa/data/secret-scan-allow.json` and `tools/qa/secret-scan.js` are unchanged here.
- **Interaction.** Desktop acceptance now signs an executive order from the Executive tab (asserting the order is recorded
  and the quoted slot is spent), opens the U.S. House from the chamber tabs, and opens and closes a member's dossier:
  **126/126 checks** at 1920x1080 and 2560x1440, 0 console errors (was 110/110).
- Details, matched before/after pairs and the collector note for Claude 2: `docs/VISUAL-CHANGELOG.md`.

## Dec 7 desktop visual quality sprint (`freebuff/visual-sprint`, base `9660308`)

Ported the visual and desktop QA changes from `5d38e565` onto `96603085`. The candidacy card keeps the combined
candidate's eligibility messages and ballot-access actions while requiring an active campaign for the selected office
before it shows Running. Scroll-pane calibration now checks genuine nested clipping and text revealed by scrolling.
The sprint report includes a view of the bottom of Settings. See [the sprint notes](docs/VISUAL-SPRINT.md).

## Dec 8 career progression: governor and president (lane `claude/career-progression`, base candidate `966030850394`)

Research and measurements: `docs/research/career-progression.md`. Tool: `node tools/career-bench.js run --seeds=12 --q=200 --races` (48 natural careers, snapshots at 64/120/200 quarters, per-race terms).

- **Confirmed defects**: age had no electoral effect and the player never aged out (median age at first presidency 75, maximum 101); the candidacy readiness checklist was cosmetic (a State House member with six years and no record won the presidency 23 quarters in); committee chairs and chamber leaders gained nothing; the QA `strategist` bot never climbed (guard bug, patch in `qa-review/patches/`).
- **Changes** (`contest.js`, `candidacy.js`, `career.js`, `help.js`; no save change, no new randomness): a public "Age and stamina" election term and the same doubt in party primaries; a "Qualifications" primary term for governor, U.S. Senate and President taken from the readiness checklist (capped at the weakest requirement, never a lock); institutional leadership counts for recognition, standing with party leaders and fundraising; a pure Outlook line on the candidacy screen. House and State Senate primaries carry no qualifications term because it cut the owner's 40-quarter metric from 8/18 to 5/18.
- **Result**: fastest presidency 55 quarters instead of 23, maximum age at first presidency 82 instead of 101, governor and president still reached naturally (12/48 and 9/48 by 120 quarters, 14/48 and 16/48 by 200); the owner's 40-quarter 6-career metric unchanged (2,3,3). Tests: `tests/career-progression.test.js`. Full suite 1246/1246.
- **Open**: no player mortality or retirement; thin presidential primary field; home-state presidential poll share; QA bot guards (QA lane).

## Dec 7 desktop alpha integration verification (branch `freebuff/visual-alpha-verify`, base `5bc628c`)

Integration trial: staging candidate `5bc628c` (PR #145 head) plus the visual pass, built on a local branch and verified as one tree. The only conflicts were in Claude 2's audit tooling, which staging already ships in a newer form; theirs was kept unchanged and only the source changes were applied.

- **Desktop acceptance** (`tools/qa/probe-desktop-acceptance.js`, real controls, 1920x1080 and 2560x1440): navigation across all 15 workspaces, drafting a bill and reading its analysis, declaring a campaign, raising money and hiring with exact charge arithmetic, and a save/reload round-trip. **90/90 checks**, no console or page errors. Evidence: `qa/screenshots/alpha-verify/`.
- **GUI acceptance** (`tools/qa/gui/gui.js`, full mode, four widths): 5 low advisories only (tiny text, small targets); 24 coverage items; contrast is measured by the visual audit instead.
- **Visual audit** (Claude 2's engine, 21 screens x 4 views = 84 views): 0 medium, 0 page errors; 5 high are the atlas focus bounding-box artifact, verified point by point. Fixed two low classes found here: the bar's shortened next-event line now carries a title (21 clipped-text advisories to 0) and the current tab now carries weight and an underline below the 1000 px desktop stylesheet (4 colour-only advisories to 0).
- **Preservation**: `assets/`, portraits, scenes and `src/mapdata.js` are byte-identical to `5bc628c`; save version and storage code untouched; the save reload returned the same career at the same quarter.
- **Checks**: `npm test` 1230/1231 (the one failure is the repository-wide historical `2e781a1342` `credential-url` fixture, absent from the candidate's own ancestry); `audit-m16` no errors, defects or overflow; visual calibration passes.

## Dec 7 visual intelligence pass II (base `05aa01d`, staging `5bc628c` unchanged)

Claude 2's deterministic audit is reused unchanged (imported from `origin/claude/elegant-johnson-wlx0tc`; its newer collector removed 18 partial-coverage artifacts). Two probes were added on top of it, not beside it: `tools/qa/probe-svg-labels.js` (pixel contrast for SVG text, which the collector can only mark for review) and `tools/qa/probe-visual-sweep.js` (the audit's engine over the ten workspaces it did not cover).

**The 98 SVG review items are settled by measurement.** Across 21 screens × 3 views: 338 labels, 190 pass, 0 fail, 0 unmeasurable, 0 collisions, 148 excluded because another surface covers them. Four were genuine failures: white state abbreviations on the pale Republican fill of the Electoral College card read 1.88–2.2:1. The map now chooses ink per fill (`mapInk` in `src/art.js`: white or near-black, both with the existing halo), and maps drawn in a narrow card declare `sm-map`, so their labels paint at 8.2 px instead of 5.4 px (`src/ui3.css`). The 8.2 px figure is the rendered size after the 975-unit viewBox is drawn 410 px wide; the type is not removed.

**Coverage went from 11 scenarios (44 views) to 21 screens (40 new views)**: Draft, Laws, Executive, Courts, Justice, Nation, Economy, Energy, Press, History. Findings in those ten workspaces fell 88 → 58; `contrast.text` 18 → 0, `clip.text` 1 → 0, `heading.duplicate` 2 → 1, and the atlas focus indicator went from 2.28:1 to a pass. Fixed there: the Courts bench repeated the masthead title, budget legend keys were coloured `■` glyphs (2.75:1 / 3.37:1) now drawn as swatches, the energy chart caption was clipped 3.2 px, and keyboard focus on a state was invisible (a `paint-order:stroke` ring behind the fill, and a rule outranked by the shell's border ink).

**Open, measured:** five `focus.obscured` on the atlas — the audit's nine-point focus test samples the corners of an irregular state's bounding box, which lie outside the state (verified point by point; not a visual defect). One `heading.duplicate` on the History tiles — two statistics both read 100% and the heuristic treats short bold lines as titles. Both are proposed as rule refinements to Claude 2 in #65 rather than worked around in the UI. 10 `clip.truncated` advisories remain on the command bar at 720 px.

Checks: calibration precision 1 / recall 1 / 12 of 12 localised, 21 rule tests pass; `npm test` 1228/1229 (the one failure is the recorded `2e781a1342` `credential-url` fixture); `node tools/audit-m16.js` no errors, defects or overflow. Before/after captures at 1920×1080 and 2560×1440 are in `docs/VISUAL-CHANGELOG.md`.

## Dec 7 visual intelligence pass (base `a3e304c`)

Measured with Claude 2's deterministic audit (`30e6d14`, `tools/qa/visual-audit.js`) against this tree as `--root`: calibration still scores precision 1, recall 1, 12/12 localised, 0 false positives; the game run covers 11 scenarios × 4 views (initial, end of page, 200 % zoom, 200 % text), 44/44 views, 0 page errors. Findings went from 192 (35 high, 16 medium) to 152 (3 high, 10 medium); every remaining high/medium is one class explained below.

Fixed (each is pinned by `tests/visual-intelligence.test.js`, mutation-checked):
- **Dossier figures met their own meters.** The 22 px value used 1.05 leading, so its 30 px glyph box reached into the 3 px gap and the gold track began directly under the ink ("4 / 4" 1.92:1, "48%" 1.55:1, 10 + 7 findings). The leading is now 1.34 in `src/ui3.css`; the number keeps its own line box and the meter sits clear.
- **The guide `?` was pale ink over whatever card it sat in** (1.07:1 beside a badge, 2.37–3.3:1 on office cards). It is now an opaque 18 px plate with its own ink, and paper contexts get a light plate with dark ink.
- **The rail count badge painted outside its pill** (1.07:1, five findings): 11 px ink in a 13 px pill. It is an 18 px inline-flex pill that contains its digit (`src/style.css`).
- **The Elections banner caption sat on the bright part of the painting** (3.21–3.49:1 at 200 % zoom). The editorial-hero scrim now stays ~85 % dark under the text column and fades only after it (`src/ui3.css`); the approved art is untouched.
- **The compact dossier name was clipped 3.6 px** at 200 % zoom (11 `clip.text` findings). The ≤760 px ellipsis now carries 1.4 leading.
- **The bar's next-event line was ellipsized under the primary key** at 200 % zoom. The quarter already carries the year, so the visible label drops the repeated date ("Next: General election · Q4 2028") and the full wording stays in `data-t` (`src/ui.js`).

Open, not fixed (measured, one class): the footer bar is fixed and 95 % opaque, so text at rest behind it is sampled against the gold key underneath — 2 press headlines and 11 clipped next-event labels, all at `high`/`medium` by measurement only: the visible glyphs end 14 px before the key (rect right 336.5, key left 350.5). The remedy belongs in the collector (clip text line boxes to their clipping ancestor and treat text under a fixed bar as below-the-fold), proposed to Claude 2 rather than patched here.

Checks: `npm test` 1218/1219 (the one failure is the pre-existing history finding on `2e781a1342`, `tests/coordination-store.test.js`, already recorded in #65); `audit-m16` no errors, defects or overflow. 34 low advisories remain (comfort contrast, 16 px help targets, small metadata) and are listed in the findings document.

## Dec 7 Windows alpha integration

- Staging brings together targeted Claude 1 simulation fixes, Claude 2 QA and parser repairs, and Freebuff Office decisions and story briefings. Save migration and approved art stay on the existing staging lineage.
- The QA dashboard reads all 68 audit requirements and can display a GitHub evidence snapshot with exact heads. The release collector verifies the revision and the package digest. Targeted local QA measures electoral and legislative outcomes through the existing interface.
- Painted portraits are resolved once per render. In the matched desktop benchmark 80 portraits took 80 lookups, down from 160, with identical markup and save bytes. See the [implementation ledger](docs/MASTER-AUDIT-IMPLEMENTATION.md) for benchmarks and release gates.

## Done (Milestone 0: foundation)
- Original game backed up in `legacy/`.
- Split single 36 KB HTML file into `src/` modules + `style.css`; still runs offline from `index.html`.
- Automated tests (`npm test`, Node 18+, no dependencies) + free GitHub Actions CI.
- Fixed: HTML injection via player name / bill text; stale bill projection after loading a save; bill title cut at decimals (e.g. "$2.50").

## Done (Milestone 1: bill parser v2) — `src/parser.js`
- Multiple independent provisions per bill (sentences, `;`, "and", commas); several taxes in one sentence ("cut income and sales tax by 1 point") — fixes the old tax-parsing bug.
- Number reading: decimals, thousands commas, $/million/billion/trillion/k, per-person amounts, "by N percent" (relative) vs "N points" (absolute), "to N" levels, small number words.
- Validation (rejected with a reason, never silently clamped): tax ranges (inc 0–20, sales 0–12, corp 0–15, prop 0–4, max ±10 pts/bill), minimum wage $7.25–$30 (max ±$15), regulation ±5, spending ≤3× original level and cuts ≤ current funding, no negatives, max 12 provisions, 2000 chars. Checked cumulatively across the bill.
- Funding: "funded by …" provisions (tagged), "from the reserve"; warnings for unfunded costs or funding shortfalls; net cost shown in analysis.
- Eligibility: means-testing, income cutoffs ("earning under $30,000"); group restrictions (seniors, veterans…) produce a visible warning that they are not modeled.
- Effective dates per provision: "in 2 years", "after 6 months", "starting 2029", "effective Q3 2028", "next year", "immediately", or a trailing date sentence. Delayed provisions enter the 2-year projection and the law queue at the right quarter.
- Unsupported items (tax brackets/credits, capital gains/other taxes, wage indexing, other policy areas) are listed as "Rejected" with reasons.
- Keyword matching now uses word boundaries (no more "current" → rent).
- Save format v2 (`{v,G,R}`) with a migration chain; v1 saves still load; damaged or newer-version saves are refused without losing the running game.
- 19 automated tests (`tests/parser.test.js` added).

## Done (Milestone 2: policy mechanisms) — `src/policy.js`
Bugs fixed (each has a regression test): "ban rent increases above 3%" no longer becomes housing spending; sequential "to" levels now use the running value; the per-bill tax/wage/regulation limits are cumulative; income-specific taxes are real brackets (or rejected), never universal; group eligibility is real or rejected; the whip count uses the same bill id as the real vote.
- **Provision registry (`PROV`)**: every provision type declares parse hooks, validation, description, cost (`stat`), ideology (`lean`), per-quarter `tk`, `on/off` hooks, and a support level. Add a mechanism = add one `PROV.x` entry + a `PARSERS` function.
- **Enacted laws persist** (`state.laws`): each law has items that are pending → active → ended, with start/end quarters. Laws can be **repealed** ("Repeal the X Act", by title or type, optionally delayed), **amended** ("Amend the X Act to …" = repeal + replacement), and **expire** ("for 3 years", "expires in 5 years", "until 2032"). Undoing a provision reverses its effect (e.g. repealing a rent cap releases suppressed pressure). Optional "Title: …" first line names a bill. New **Laws** tab shows status and measured outcomes.
- **Mechanisms**: rent cap (limits rent growth, builds pent-up pressure, weakens supply), housing construction (build rate, 1-year lag, cost/speed depend on regulation, lowers housing costs), income-tax brackets (above/below thresholds via a lognormal income model, investment response), tax credits and exemptions (groups, income cutoffs, categories like groceries), targeted programs (benefits per recipient or total budget; groups seniors/veterans/children/students/disabled or income cutoffs; take-up ramps up; poverty relief counts only poor recipients), grants (term-limited spending plus a decaying capital asset).
- **Administration & outcomes**: programs carry admin overhead (counted in the budget); each item records spent, admin, revenue/forgone revenue, eligible vs enrolled, homes started/completed, suppressed rent pressure.
- **Support labels**: every provision is ● fully supported, ◐ partially supported (with a note), or listed as "Rejected" with a reason. Unsupported groups (farmers, women, immigrants, rural, teachers, small business…), deductions, rebates, phase-ins ("over N years" outside housing/grants), non-income thresholds are rejected.
- **Save files**: Export/Import buttons (JSON, works offline); save version 3 migrates v1/v2 saves (old scheduled provisions become a law).
- 39 automated tests.

## Done (Milestone 3: legislatures and Congress) — `src/congress.js`
- **Bugs fixed (with regression tests in `tests/regress3.test.js`)**: "Prohibit/Do not/Never…" negations are rejected instead of executed; monthly benefits are annualized; grocery exemptions naming income tax are rejected; income ranges ("between $X and $Y") are two-sided brackets; multiple eligibility groups are a union; zero-unit housing is rejected; expiring temporary tax changes restore the correct permanent rate.
- **Chambers**: state House and state Senate (independent members, leaders, committees, elections; Nebraska is unicameral), U.S. House (435, Huntington–Hill apportionment of the 2020 populations), U.S. Senate (100, two per state, three staggered classes). Electoral College is 538 including DC.
- **Persistent politicians** (id, party, ideology, ambition, loyalty, integrity, risk, years, cash, relationship with you, memory) with districts; leaders and six committees per chamber (chairs from the majority, ranking members from the minority; you can request seats).
- **Procedure** (one engine for state and federal bills): introduction and referral → hearing (chair can refuse) → markup (amendments, strikes, committee vote) → calendar (leader schedules; discharge petition) → floor roll call → other chamber → conference when versions differ → governor/President sign or veto → 2/3 override. U.S. Senate: filibuster, cloture (60), budget reconciliation with the Byrd rule (one per 4 quarters), VP tie-break.
- **Powers**: state officials (member, senator, governor) can only act in state chambers; U.S. Representatives/Senators only in their own federal chamber; governor and President send bills "by request" through a party leader. Federal laws apply to every state's economy; state laws to your state.
- **Careers**: federal elections on the real cycles (USH every 2 yrs, USS by class, state senate every 4); win a seat to move into Congress (your home-seat record stays).
- **History**: each bill keeps a dated event log and roll-call summaries explaining why it passed, stalled or died; the UI shows them with rebels per party.
- **Saves**: version 4 (v3 saves are migrated and get a fresh Congress).
- 66 automated tests (`tests/congress.test.js` covers the institutions).

## Done (Milestone 4: gameplay and immersion) — `src/office.js`, `src/screens.js`
- **Bugs fixed (regression tests in `tests/office.test.js`)**: resigning no longer leaves you voting in the State House (`seatSH`/`syncSeat`); "not running" ends your term instead of keeping the seat; state chambers use real sizes (`SIZES`, e.g. OH 99/33, CA 80/40, NH 400/24, NE unicameral 49); politicians keep a long decaying memory instead of three events; the old `meet()` trust button is gone (talking is a costed conversation with no automatic trust); bills cannot be enacted just by advancing time (hearing → markup → floor all need momentum, allies or votes); amendments change individual provisions (means test, audits, sunset, delay, strike, tax offset, earmark) instead of scaling numbers; resolved bills are archived (`G.done` + compact `G.arch`), not discarded; player/bill text in the Office screens is escaped.
- **Office tab**: inbox ("Needs your attention") with why-it-matters and options, calendar, constituent letters, interest-group asks, colleague requests, career/story items; routine business is handled automatically and never forces a click.
- **Relationships**: each politician has dated memories (`mem`: helped, betrayed, voted with/against you…) that decay; promises/commitments are tracked as deals (`G.dl`); kept words build your reputation, broken ones are remembered, gossip spreads to ~12% of members and groups.
- **Voting model** (`V`): ideology, party/faction (`FACS`), interest-group ties (`GROUPS`), district concerns, salience, authorship, trust, commitments, hearing testimony, rivalry and your public record, so every vote can be explained ("what it would take").
- **Conversations and negotiation**: talk to a swing member (1 capital) → they state objections, you can offer a fix amendment, a trade, a pledge, an endorsement or ask for a commitment; they can counter.
- **Hearings**: choose up to three witnesses (experts, affected groups, opponents); evidence comes from the projection model; testimony tilts members and raises objections that later conversations reference.
- **Stories**: scandals, rivals and leadership challenges grow from simulation events and persist across quarters; career moves (ambitious state legislators run for flipped seats).
- **Consequences**: failed bills hurt your record and can be refiled; enacted laws get a 6-quarter review against projections; unpopular policies and broken commitments move approval and endorsements.
- `SAVE_VER` 5 (v4 saves migrate; string memories become records). 86 automated tests.

## Done (Milestone 5: presentation, refinement and living world) — `src/art.js`, `src/world.js`, `src/mapdata.js`, rewritten `ui.js`/`screens.js`/`style.css`
- **Fixes (tests in `tests/m5.test.js`)**: toggling witnesses no longer raises momentum; negotiated fixes must improve the very term the politician objected to (audits no longer "fix" an unfunded-spending objection); `esc()` is idempotent; the 15-year simulation test is split into two parallel files (`sim15d/sim15r`), full suite ~25 s (was ~47 s) and the vote model `V` no longer builds explanation strings unless asked.
- **Political capital is gone.** Replaced by: a *schedule* of meeting slots (strangers cost a slot, people who trust you take your call, one meeting per member per quarter), an *office budget* (counsel fees for amendments, staff salaries, income by office), *staff* (more slots and more bills per quarter, paid from the budget), a *filing limit*, and *relationships* (a discharge petition costs the leader's goodwill). Saves are v6; v5 saves migrate.
- **Identity**: "Capitol dossier" look: dark slate chrome, brass accents, paper documents, serif display type, custom SVG icons, left rail navigation, status chips, bottom command bar, subtle animations, `?` help tooltips, a How-to-play drawer, toasts. System fonts only, fully offline.
- **Map**: accurate US map from US Census boundaries via us-atlas (ISC, `docs/us-atlas-LICENSE.txt`), simplified by `tools/buildmap.js` into `src/mapdata.js`; used for character creation, the Nation tab (relative colour scales), and elections.
- **Chamber**: SVG hemicycle with every member selectable; modes: party/wing, trust in you, likely vote on a bill.
- **People**: generated portraits (deterministic from member id), dossier drawer with bio, career timeline, traits, group ties, ally/feud, recent recorded floor votes and what they remember about you.
- **Office**: briefing memo, first-day card, platform (promises checked yearly), approval gauge and chart, calendar, staff and budget, Capitol buzz.
- **Drafting desk**: template chips, per-provision financial analysis, net budget effect, two-year projection table, live whip count and legislative history.
- **Negotiation** is a chat with portrait, stance meter and spoken choices.
- **Press**: three outlets (Ledger, Herald, Dispatch) frame events differently; opinion lines, notebook, ticker.
- **Opening**: map-based state choice, seven backgrounds with real effects (group standing and issue credibility in the vote model).
- **Living world** (`worldTick`): NPCs trade votes and owe favors that are repaid on later bills, the opposition whips against your bills (and you hear about it), rival members feud and vote against each other, all visible in the buzz and press.
- `tools/playtest.js` + `qa/screenshots/` + `qa/qa/screenshots/PLAYTEST_REPORT.md`. 102 tests.

## Done (Milestone 6: living careers, elections and campaigns) — `src/campaign.js`, `src/contest.js`, `src/career.js`, `src/hq.js`
- **Critical bug fixed:** presidential results used fixed spending (`sD:100,sR:100`), so money never changed any state. Every race (president included) now runs through one contest engine; money only matters through activities. Test: same seed, $0 vs $1M changes all 51 states, and a targeted state ad buy beats the same money spread nationally.
- **Persistent identities** (`campaign.js`): a politician keeps one id for life. Newcomers get new ids (seat ids are no longer reused). Defeated/retired people move to `G.pool` (resolved by `who()`), keeping memories, career log (`car`), rivalries and ambitions; they can return as comebacks, challenge incumbents, run for higher office. Governor and President are real people too (term limits, a governor who wins the presidency is replaced).
- **NPC elections** (`chamberRace`): incumbents retire, face named challengers (some are comebacks), open seats are decided in primaries that favour committed partisans; state legislators move up to Senate/House seats and are replaced by fresh appointees; news reports notable defeats, retirements and comebacks.
- **Contests** (`contest.js`): named candidates with strategy (attack / grassroots / front-runner / air war), strengths and weaknesses, per-contest campaign state (recognition, favorability, ad exposure, ground game, local presence by voter bloc, endorsements, debate). Vote model terms: name recognition, favorability, advertising, ground game, local presence, endorsements, local issues (record-based), debate, plus hidden late-decider/turnout/noise terms that are never shown in polls. Party primaries (presidential primaries run in three rounds with withdrawals); independents/third parties split the vote by ideology; a defeated primary candidate can petition as an independent.
- **Campaign HQ** (Elections tab, `hq.js`): fundraising, record ads vs contrast ads (backfire when the target has no real weakness), field work, appearances by voter bloc (cost schedule slots and count as missed days that opponents attack), town halls (reveal opponents and local issues), debate prep, endorsements (asked of real people, accepted or refused by relationship), hired staff with salaries (manager, pollster, field director, communications director), targeted battleground ad buys for the presidency. Exposure fades each quarter; recognition lasts. Opponents raise and spend on their own and attack. Polls carry a margin of error; the "what moved" list explains changes without revealing hidden terms.
- **Career ladder**: higher offices are gated by years served, laws actually enacted, colleagues in your party, standing with party leaders, a statewide/national profile (`ready()`); the HQ lists exactly what is missing. Accomplishments (`me.acc`, enacted laws) are kept apart from effort (`me.eff`, bills filed); ad credibility and platform promises use the difference. Leadership ranking inside your chamber is shown.
- **Election night**: precinct/state reporting animation, running totals, map for presidential nights, consequences, other results of the night. Losing office keeps your record; the winner is a named person who remembers you; `lost` counter and a comeback milestone.
- Calendar: filing deadline, primary, debate, election. Save version 7 (`MIGR[6]`); loading rebinds campaign candidates to canonical people.
- `tools/playtest-m6.js`, `qa/screenshots/m6/`, `qa/screenshots/m6/PLAYTEST_REPORT.md`. 126 tests.

## Done (Milestone 7: audit fixes, executive government, courts) — `src/exec.js`, `src/courts.js`, `src/govui.js`
**Audit fixes (all regression-tested in `tests/m7.test.js`, Part A):** NPC-only gov/pres races never include the player; ad stock decays once per quarter; vote shares are clamped and always sum to 100% (independents included); re-selecting the current campaign keeps progress and nominations; independents are persistent identities with caucus relationships (no forced D/R conversion); the Electoral College needs 270 and falls to contingent elections (House by state delegation); term limits, eligibility (age/office), incumbency and vacancy handling audited; weak assertions strengthened.
- **Executive** (`G.ex`, Executive tab): agencies with leaders, budgets, staffing, performance (performance changes program effectiveness in the economy); cabinet nominations → Senate hearings/confirmation, resignations, dismissals (all remembered by `remember()`); executive orders as enacted law items with legal authority from statutes / emergency powers / notice-and-comment / precedent; budget proposals, negotiation, continuing resolutions; disasters and emergencies (emergency powers lapse); oversight probes; state–federal disputes; briefings with real decisions. Distinct governor and president views (mansion / Oval Office).
- **Courts** (`G.ct`, Courts tab): state and federal benches, Supreme Court justices with persistent identities, philosophies and appointment histories; nominations and confirmation; cases arise from actually enacted laws and executive orders; injunction → trial → appeal → Supreme Court; each justice's vote is an explainable score (claim strength, ideology, deference, doctrine, precedent, argument fit); upholds, strikes or partly strikes specific provisions; precedent log; struck orders have consequences.
- Save version 8 (`MIGR[7]`), `exInit()/ctInit()` rebuild on load.
- **Natural playtest** (`tools/playtest-m7.js`, `qa/screenshots/m7/`, `qa/screenshots/m7/PLAYTEST_REPORT.md`): a bot plays through on-screen controls only (no injected state). Findings fixed: (1) nobody ever became a "friendly" colleague, so the ladder was unreachable by play — enacting your bill now warms its supporters and the ladder counts colleagues with relationship ≥ 8; (2) see report for the rest.

## Done (Milestone 8: interconnected economy and government finance) — `src/econ.js`, `src/macro.js`, `src/fiscal.js`, `src/econui.js`
**Bugs fixed first (regression tests in `tests/m8.test.js`):** (1) contractor wage orders no longer raise the universal minimum wage (separate `cmw`, only for ~public-contract workers); (2) repealing a law while it is enjoined cannot reactivate it; (3) overlapping injunctions are tracked per law and lift independently; (4) one budget per fiscal year (new proposals replace/close the open one); (5) expired orders stop applying; (6) shutdowns now cut staffing, build backlogs, lower agency performance, hit contractor/housing demand and cost back pay once they end (not just morale).
- **Cohort engine** (`econ.js`): 9 industries, 5 income fifths, 3 age groups, housing stock/rents/vacancy, poverty and hardship measures, migration, wages, labour supply, per-state unemployment with a NAIRU, taxes actually paid by households and firms (`ec.ft` is the exact per-capita federal tax by type: no double counting with the federal ledger).
- **National economy** (`macro.js`): demand gap, inflation, supply/financial/global shocks, an independent **Federal Reserve** (persistent chair with hawk/dove lean and a 4-year term; the President only nominates), Taylor-type rule, mortgage rate = policy rate + 2.2 + term premium, bank capital → credit, tariffs with partner retaliation, recessions/recoveries.
- **Federal finances** (`fiscal.js`, `G.F`): revenue by type from real tax bases + customs; outlays Social Security, Medicare, grants, defense, other mandatory (incl. unemployment insurance), nondefense, interest, policy items, shutdown back pay; debt, average interest, term premium feeding mortgage rates; NPC politics (stopgaps, shutdowns under divided government, deficit-reduction deals, tax cuts when debt is low); NPC bills are braked when deficits are large.
- **Federal laws**: bills titled "[Federal]" route taxes to `ftx`, spending to grants `fg`, per-capita costs to `fx`; tariffs are a federal-only provision/executive order. The bill analyser shows effects by income fifth and industry, a federal cost line and an **uncertainty range** (cheaper/dearer case); the budget screen shows the federal or state fiscal consequence of your requests.
- **Economy tab** (Nation / State / Federal sub-views): charts of growth, unemployment, inflation, rates, deficit/debt, income fifths, industries, hardship map; a quarterly briefing; **news and inbox items generated from real developments** (layoffs, booms, housing surge, tariff retaliation, shutdowns, Fed moves, deficit/debt milestones, jobless claims, real pay); constituents lobby you with pledges/visits.
- Save version 9 (`MIGR[8]` initialises macro/fiscal/engine state on load).
- **Tests** (171 pass): bug regressions, federal routing, accounting identities, 10/30/50-year stability on OH/CA/TX/NY, extreme policies, same-seed counterfactuals (tariffs, Fed lean, tax cuts), v8 save migration, UI render. Playtest: `tools/playtest-m8*.js`, `qa/screenshots/m8/`.
- **Assumptions.** *Real baseline (rounded ~2025):* federal revenue ~17% of GDP, outlays ~23%, deficit ~6%, debt ~97% of GDP, average interest ~3%, Social Security/Medicare/defense shares, mortgage spread ~2.2 pts. *Fictional/tuned:* Fed rule coefficients, shock frequency/size, tariff pass-through and retaliation, Laffer base erosion, migration and housing elasticities, industry cyclicality, all NPC budget politics, uncertainty ranges (a stylised ±).
- **Calibration results:** over 30–50 simulated years unemployment ~2.5–8%, inflation ~1–2.5%, real growth ~2%, debt ~110–145% of GDP, deficits 2–6%.

## Milestone 9 — living world, emergent stories (done)
**Bugs fixed (each with a regression test in `tests/m9.test.js`):** (1) federal grants/spending use national population, not the home state; (2) federal tax rates come from federal rates (`s.ftx`), not state rates; (3) income-specific taxes (brackets, exemptions, credits) are charged to cohorts through incidence arrays, so revenue and household burden agree; (4) tariffs and every dated provision respect effective/expiry dates in projections; (5) new careers start with a warm-started national economy and household incomes (`econBase`); (6) the first federal budget has a debt outlook (`fedSust`); (7) always-passing assertions removed; (8) federal repeals, allocations, projections and federal-vs-state jurisdiction audited (`L.fid` shared federal identity, `LIMF/LIMT`).
**New (src/story.js, stories.js, storyui.js):** an extensible story engine (`STY` templates; `G.sx`). Stories start from real conditions: employer closures, corruption/misuse of agency money, housing squeezes, agency failures, court rulings that disrupt administration, federal-grant disputes, committee chair races, press interviews. Each has persistent cast (businesses, reporters, governors, officials with memories via `remember`), a "how this started" cause built from real numbers, a log, and decisions that stay open for several actions until you stop or the deadline passes. Effects hit the real model (jobs, reserves, agency heads, grants, drafted bills, orders). Three outlets frame each story differently. Breaking stories halt multi-quarter advance. New **Stories** tab and an Office-desk panel; inbox kind "sx". Separate seeded RNG stream (`sxRng`) and id counter so older seeds are unchanged. Save version 10 (`MIGR[9]`).
**Natural playtest (`tools/playtest-m9.js`, 16-18 quarters, OH Democrat seed 7 and TX Republican seed 21, real clicks only, screenshots in `qa/screenshots/m9/`).** Findings: no page errors; decisions (13-19 per run) were genuinely different each time; the corruption case reads well (cause, cast, locked options with reasons). Problems found and fixed: a one-shot press interview let the player spend four schedule slots on the same answer (fixed + test); the "In the papers" panel repeated near-identical housing headlines for two other states (now home first, one per kind per outlet elsewhere). Still weak: corruption cases are the most frequent home story and reuse the same reporter, so years 1-4 feel repetitive; breaking banners were never triggered in these runs (consequence-triggered stories — agency failure, court, federal dispute — are rare); the inbox reaches 7-10 open items before the player clears it; promise-broken news repeats the same lines.

## Milestone 10 — refinement, exploit fixes, pacing, presentation (done)
**Fixed first (tests in `tests/m10.test.js`):** (1) every story option is single-use per stage (`sxAskOf`/`s.used`; only drafts, counted options like "work the committee" and "ignore" opt out): the unlimited "Publicly urge the company to stay" gains are gone; an audit test fires every unlocked option of every story twice across four careers (state rep and governor) and fails on any repeat. Options that cost a slot are shown locked when the schedule is full instead of silently failing. (2) Urgent stories are now flagged at their first presentation (not only in the quarter they spawned) and newly spawned stories are asked the same quarter, so an urgent closure really stops a multi-quarter advance. Housing and corruption are slow-burn and no longer stop the clock. (3) Answering a story's inbox card no longer marks it complete while decisions remain; the used option disappears from the card. (4) Jurisdiction: only a legislator of the same government can summon its officials (a state representative can no longer subpoena a federal department; Congress can); state legislators no longer get federal-agency corruption stories at all. (5) Recovered/misused federal money moves federal debt, not state reserves. (6) A finished conversation cannot be replayed for free relationship memories. (7) Weak tests rewritten so they can fail: the veto-sustained test never reached a veto (the bill died in committee), the whip test passed vacuously when the bill never reached the floor, the objection-fix test never produced a fiscal objection, the budget-negotiation test asserted `length >= 0` and the court-nominee test asserted a tautology; each now asserts the real condition (and two exposed a real UX gap: an extreme budget draws no named demands, so the message now says so).
**Gameplay:** new *constituent case* story (a persistent person with a real problem at a real agency: calling works better when the head trusts you and the backlog is small; staff time costs office money; a governor can order it done but may be accused of line-jumping; going to the press only helps if the agency is really failing; a helped constituent remembers and can come back). Reporters rotate on corruption stories instead of always using the same skeptic. A **moment card** (full-screen dossier) marks signed laws (what it does, the vote, the road, who carried it, promise kept, and whether the final text differs from your draft), committee chairs, saved jobs and landed investments. Advances now also stop for votes, hearings and priority-4+ decisions (budget deadlines, nominations, campaign moments, courts).
**Economy:** a 50-year seed (NY 54) showed a runaway federal debt-interest spiral (debt 330% of GDP, deficit 26%) because nothing in the NPC federal government ever reacted; a *debt reckoning* (`F.cons`, up to 45%) now trims defense, nondefense programs and grants as debt and deficits rise, and the Economy tab says so.
**Interface:** the Office no longer lists story decisions twice (desk + inbox), papers show one headline per story (outlet names merged), long court lists collapse ("…and N more"), grammar fix ("1 point"), clearer save-failure message when browser storage is full.
**Natural playtests (`tools/playtest-m10.js`, real clicks, no injected outcomes; screenshots in `qa/screenshots/m10-a` and `qa/screenshots/m10`):** see the findings below.

**Playtest findings (honest).** Three natural careers through the real controls (state representative each: PA Republican seed 7 for 8 years, OH Democrat seed 12, TX Republican seed 3 for 7 years; no injected outcomes). No page errors in any.
- *PA Republican:* lost 2028 and 2030 in a Democratic-leaning district, won a comeback in 2032, first law four years in (nine quarters from filing, four amendments). Found: a state legislator was handed a story about a *federal* department with only meaningless options (fixed: stories follow your level of government); three outlets printed identical text (fixed: distinct watchdog/taxpayer framing; one headline per story on the desk).
- *OH Democrat:* lost the seat four times in a row (47.9% to 52.1% the first time: state lean −2.6, economic mood −1.7 against incumbency +2.5), never passed a law, and for eight years had nothing to do. This is the weakest part of the game. Added a rebuilding story for people out of office (party colleagues, community groups on your platform, reporters; relationships only, no cash), but a coin-flip first election at 1.5 years in an unfavorable state is still harsh, and a former official has far less to do than an officeholder.
- *TX Republican:* won three races, passed laws including one over a veto, declared for the U.S. House, and saw moment cards for laws and a landed plant. Found: the moment card blocked the election-night "Skip" button (fixed: election night has priority); a story's "draft a bill" option could be used repeatedly and produced three identical $890M laws (fixed: single-use per stage); the bot kept clicking options that failed for lack of schedule slots (fixed: such options are locked).
- *Answers to the review questions:* fun in years 1-4 only when you hold a seat and a story or chair race lands; decisions are meaningful when they cost slots and carry a risk (constituent case, closure, corruption); characters are recognisable when they recur (reporters, constituents, agency heads) but dialogue is still templated; the world develops independently (other states' closures and sitings, a debt reckoning) but NPC coalition-building and intelligent legislative opposition were NOT improved this milestone; governor and Congress careers were only exercised by tests and fuzzing here, not by a graphical playthrough.

## Milestone 11 — districts, competitive politics, out-of-office careers (done)
**First fixes.** (a) Save import is transactional: `loadText` validates (`saveCore` before the init code, `saveOk` after) and restores the old game byte-for-byte on any failure. (b) `nq()` stops at an unseen election night, so a year-advance can no longer pass your own election. (c) Only one "Rebuild while out of office" situation can exist; an expired-official crash in `exAct` ("eth/fail/res") was found and fixed on the way. (d) Chambers are built from districts, not from the state lean with noise: AL House is now about 83–88% R (was 97%; the real chamber is about 73%, so it is still a little too one-sided), CA Senate is 75–85% D with a real Republican minority. (e) `tests/m11.test.js` (17 tests) covers all of this plus the features below.
**Political geography.** `distBuild` (politics.js) draws each seat from six archetypes (`DK`: urban core, inner/outer suburbs, small cities and college towns, farm country, retirement/resort) weighted by the state's urbanization (`URB`, approximate public Census figures) and spreads leans by `DSIG`. Each seat has a lean (`dl`), income index, lead industry, name and concerns; moderates win swing seats (`ideoFor`). The player picks Safe / Competitive / Uphill on the setup screen, gets an identifiable district shown on the Office tab (and in the first-day memo), and districts drift by archetype every election (`driftDist`: suburbs one way, farm country the other). **Real vs generated:** only state urbanization is real-data based; district names, boundaries, incomes and leans are generated fiction. No external data is downloaded (offline).
**Out of office.** `G.me.oo` holds organisation, banked ground-game/endorsement stock, party role, advocacy coalition and board seat. The rebuild situation (`STY.out`) now offers: work county committees, run for county party chair (needs organisation or backers; can lose), work a colleague's hard race, join an advocacy coalition (group trust + recognition, two years), lead a project on your old district's top concern (can stall), ask the governor for a board seat (success depends on governor/party/record; your standing then follows the agency's performance), write for the paper. Gains are relationships, organisation, group trust and reputation, never cash; each option is single-use per stage. **Special elections** (`STY.spe`): a House seat opens; you can seek the nomination or back someone; result from `vs()` terms (name recognition, organisation, endorsements, record), low turnout; winning puts you back in office early. Measured win rate (30 trials each, player nominated): toss-up seat 43% without organisation, 67% with; seat leaning 12 points against you 0%; 12 points for you 97%. Legislative inbox items (hearings, vote requests, platform nags) no longer pile up after you lose your seat.
**Caucuses.** Standing coalitions form on their own (`cauTick`), each with a chair and members from one or both parties. The chair reads each live bill on the subject; the stance (`b.cau`) enters members' votes only as a `caucus` term in `V()`; amendments change the chair's reading. You can ask to join (needs the chair's trust); the chair then expects you to stand with the caucus and remembers how you vote. Caucus card in the Legislature tab.
**Campaigns and early game.** Town halls take up one concern of your district in turn; the result depends on your record on it (laws passed, bills filed, broken platform promise) and a weak answer gives the opponent an opening. An optional "Your first term" card suggests five district-specific things and ticks them off itself. Save version 11 (`MIGR[10]` adds `G.cau`).
**Playtests (graphical, bot uses real buttons; `tools/playtest-m11.js`, screenshots/m11-*).** (1) Competitive Ohio D (8 yrs): won, lost once in 2030 and came back in 2032 on its own. (2) Uphill Alabama D, 12 yrs, first run: lost six times in a row and did nothing out of office. Cause 1: the bot ignored the decisions (fixed in the bot). Cause 2, a real game bug found in the screenshot: the Office still showed hearings, vote requests and platform nags for a seat that no longer existed (fixed). After both fixes the same career lost 2028, won a special election, then four general elections. (3) Uphill Ohio R comeback: lost 2028, special election, two terms, lost a House race, became county party chair, won another special election and a U.S. House seat. (4) Safe-seat Pennsylvania D, no climbing: 12 years, 46 story decisions, joined three caucuses, many bills became law.
**Honest findings / not done.** Out-of-office play is much better but each option is a menu pick; there is no ongoing dialogue with the chair or committee. NPC "intelligence" is the existing favour/whip/feud/leadership-challenge engine plus caucuses; NPCs do not yet pursue appointments or have personal agendas beyond ambition and issue. Special elections are House-only. Negotiation counteroffers are the M5 amendment system; commitments to caucuses are implicit (remembered votes), not explicit deals. A safe seat means almost no electoral tension (playtest 4 was an easy career). The bot's own bills often died in committee (laws 0 in two runs), which is a bot-skill effect but also shows that early legislation is slow. One 50-year NY seed (54) still reaches a runaway federal debt spiral because the congressional reckoning only trims 45% of non-defence spending; the debt tests use seed 55 and this is a known issue.

## Milestone 12 — UI/UX and graphical overhaul (done)
New files: `src/look.js` (procedural portraits), `src/ui2.css` (design system), `src/scenes.js` (procedural scene art), `src/menu.js` (menu, wizard, settings, shortcuts, focus-safe rendering).
- **Main menu** (Continue / New career / Load career / Settings / Exit; in-game: Resume / Save / Exit to main menu) over an animated night-Capitol scene. Load screen shows slot cards (portrait, office, date, approval) from `rpm<slot>` metadata (derived from the save for older slots).
- **Character creation**: 6 stages (Identity, Appearance, Beliefs, Background, Constituency, Summary) with a persistent live preview panel (`#pv`). Typing updates only `#pv`, so focus is never lost; option clicks toggle classes in place. Appearance: age, presentation, skin, face, eyes/eye colour, brows, nose, expression, 12 hairstyles, hair colour, facial hair, greying tendency, clothing/colour, glasses, accessories, backdrop; Randomize (keeps presentation) / Reset; a "through the years" strip shows how the face ages.
- **Portraits**: `lkSvg` draws layered SVG faces with shading, wrinkles and greying by age. The player's look is `G.me.app`, start age `me.age0` (ages one year per 4 quarters); NPC looks derive deterministically from their id (`lookOf`). Appearance rides in the save, export and import; old saves get a stable derived face. No save-version bump: new fields are optional.
- **Beliefs** replace the ideology slider: party, 5 explained identities per party + Custom, four dimensions (economy, social values, role of government, political style). They compose `me.ideo`, shift starting group goodwill (`grpOf`), and style changes loyalty/risk. **Independent affiliation is not simulated** (all seats, caucuses and primaries are two-party); the screen says so and offers "maverick" beliefs instead.
- **Constituency step**: compact map + dropdown, state economy (top industries, unemployment, poverty), urban/suburban/rural mix and the seat type; the exact district is drawn at career start (needs the seed-dependent world), stated honestly in the UI. Up to three platform promises are chosen in Background and become `G.plat`.
- **Bug fix**: the player's constituency now follows the office (`refreshDist` in congress.js): state district, congressional/senate district, statewide (governor/senator) or national; the original district is kept in `me.dst0` and restored if the player returns to the legislature; old saves are repaired on load.
- **Rendering**: `render()` snapshots and restores focus, caret, textarea text, scroll positions and window scroll; view fade only plays on tab change, drawers only slide in when newly opened. Unlabelled inputs (search boxes) are tracked by tag index.
- **Settings** (`rpsSet`): interface scale, fit large screens (auto-zoom above 1920px wide), text size, animations, reduce motion, fullscreen, pop-up notices, and what interrupts multi-quarter advances (urgent only vs any new inbox item). Audio is not implemented and says so. **Shortcuts**: 1-9/0 tabs, [ ] prev/next, N quarter, Y year, M save drawer, H help, `,` settings, F fullscreen, Esc closes panels or opens the game menu (never fires while typing).
- **Presentation**: scene banners (office window onto the Capitol, chamber, courtroom with justices, campaign HQ, press, ceremony, crisis, people wall) on Office/Chamber/Executive/Courts/Elections/Stories/People; bill-signing/achievement cards open with a ceremony/HQ/crisis scene; election night opens with a studio scene.
- Design system in `ui2.css`: tokens, buttons, inputs, custom range/select/checkbox, scrollbars, tooltips, tables, toggles, option cards, swatches, dossier card, responsive breakpoints (usable at 1280x720, comfortable at 1920x1080 and 2560x1600).
- Tests: `tests/m12.test.js` (13 tests incl. appearance persistence/aging, wizard behaviour, hostile names, menu/load/exit, settings, shortcuts, constituency regression). Tools: `tools/qa-m12.js` (23+ browser interaction checks at any resolution), `shots-wizard.js`, `shots-after.js`, `scenes-sheet.js`, `faces.js`. Before/after screenshots in `qa/screenshots/m12/`.
- Honest findings / still open: many older screens (Drafting, Laws, Economy, Nation) keep the old dense layout with only restyled controls; scene art is stylised and abstract rather than detailed; portrait aging is subtle in small thumbnails; the in-game "Main menu" exits to a menu overlay (not a separate title state); a "Fit large screens" zoom relies on CSS `zoom` (Chrome/Edge/Safari/recent Firefox).

## Done (Milestone 13: political intelligence, autonomous world, refinement)
**First fixes.** (1) A running career can no longer be replaced silently: New career, Load and Import all ask first (`MN.v="ask"`, with Save-then-continue). (2) "New career" always makes a *fresh* random character (new face, gender, name, age, seed); "Reuse last character" is an explicit second button (`rpsLast`). (3) Reset appearance keeps the gender presentation. (4) The belief sliders are gone: 14 policy areas with five explained stances each (`src/beliefs.js`), identity presets (Progressive … Libertarian), and a live "who agrees with you" summary. (5) Description pass (a/an in district names, wizard wording, QA selectors). (6) Debt: no spiral in idle runs of 30-60 years on 6 seeds (peak 197% of GDP on seed 33, stabilised by congressional reckonings; typical 105-150%). Structural deficits of 3-11% of GDP persist, so debt stays above 100%: see Known issues. `tools/debt-probe.js`, test "fiscal: thirty idle years". (7) Screenshots live in `qa/screenshots/`; `node tools/package.js` builds the playable `dist/Republic/` (+ zip) with only `index.html` and `src/`.

**Beliefs (`src/beliefs.js`).** Every person has a position (-2 activist government ... +2 market/order) and a salience on 14 areas: taxation, spending, labour, health, housing, education, criminal justice, civil liberties, immigration, foreign policy, defence, environment, regulation, role of government. They are a pure function of stored fields (id hash, ideology, district archetype, populist/libertarian streaks), so a loaded game replays identically. Bills carry a push vector (`pvOf`); `V()` gets an explainable `beliefs` term; the player's wizard positions are `G.me.pos`. Two Democrats with the same label vote and legislate differently.

**Independents.** The wizard offers Independent (caucus with a party). An independent player skips the primary, appears as the independent candidate, and independents are now electable (`indT` rises with name recognition, organisation and disliked major-party candidates).

**Almanac (`src/almanac.js`, tab "History").** `G.al` is a persistent, bounded record (elections, laws, rulings, executive changes, crises, state politics, your milestones) with people links, importance weights, filters, search (typing never re-renders), per-state view, year-by-year table. Hooks: `alLaw`, `alCourt`, `alExec`, `alElect`, stories ending, governor elections, milestones.

**Autonomous states.** Each of the 49 other states has a legislature (`G.al.lg`, re-elected every two years with the national mood and the governor's record). Governors act on their own beliefs (`alAgenda`): they pick the area that matters most to them or their state's real problem, and a friendly legislature passes it, a hostile one blocks or forces a half-sized compromise. Laws change the state's real tax/spending/wage/regulation model (via `ap`). Culture-war areas without an economic lever move approval depending on the state's lean.

**Named legislators write their own bills.** `genBill` scores bill templates by the sponsor's beliefs (`b.ag` = signature area); cosponsors line up by agreement on that area (`worldTick`). **Currents** (`alBlocs`): coalitions of members who care about the same issue and share a stance, often across party lines. **Conversations** open with the most weighty real memory between you and the member (a vote, a caucus stand, a snub) and their record on the bill's subject (`ctxLines`).

**QA.** `tools/world-probe.js` (idle 30-year world), `tools/qa-m13.js` (Playwright: beliefs step, independent option, History tab, state panel, replace-career prompt), 12 new tests in `tests/m13.test.js`. Idle 30-year runs on seeds 5/8/12: 850-990 recorded events each, state legislatures end 16D/33R, 31D/18R and 24D/25R (no one-party collapse), unemployment 4.9-6.0%, federal debt 128-137% of GDP, state minimum wages ~28-33 (the same order as before M13; see Known issues). Found and fixed while probing: federal NPC bills reacted to the home state's wage, so a home-state repeal re-opened the need and federal raises ratcheted every state upward; "Wage Uniformity" bills now set a level (an inflation-indexed floor) instead of a stale delta that could push wages to $0.

## Done (Milestone 14, phase 1: substantive justice policy, autonomous state institutions)
**First fixes (all verified by tests).** (a) Governors no longer re-enact identically named criminal-justice laws: every state law is now a *real* law (`enact`) with a persistent record in the **lawbook** (`G.al.lb[state]`: title, sponsor, governor, vote, authority, who carries it out, who is affected, status, link to the engine law); the same law cannot be passed twice while it is in force, and an opposing law in the same area is repealed (`repealLaw`) to make way. (b) Symbolic legislation no longer touches approval: laws change approval only through what they do to the economy and justice outcomes (state-level approval stays 38-58% on 30-year runs). (c) The almanac keeps landmark entries forever: when the live record fills, the oldest landmarks move to a compact archive (`G.al.arc`, one short array each, 1,500 max) that History still searches. (d) The coalition cache is keyed by chamber, so an office change cannot show the wrong chamber's members. (e) **Save/load is now deterministic**: two real causes were fixed instead of widening the test - the loaded game kept a second copy of the player in a chamber (`relinkMe`), and `exInit()` silently invented a new agency head for any vacancy on load (consuming the random stream). The m6 test is strict again. (f) Federal NPC bills no longer re-file a law that is already in force, enacted in the last three years, or already in the pipeline (`recentTitles`); 30-year idle runs end with typical state minimum wages of $15-21 (floor $15), down from $28-34. Federal debt after 40 idle years is 124-235% of GDP across eight seeds (bounded by the existing reckoning mechanism; still not fixed for good, see known issues).

**Criminal justice (`src/justice.js`, state `s.jx`, Justice tab `src/justui.js`).** A causal chain per state: offender pool (shaped by poverty, unemployment, housing stress and past releases) -> violent / property / drug offences -> police clearance (officers per 1,000, funding) -> arrests -> courts (capacity, backlog, conviction rate) -> sentencing (prison share and length per category, mandatory minimums, diversion to treatment) -> prison population against beds (crowding forces early release and raises re-offending; new beds open after two years) -> releases and recidivism (rehabilitation funding per inmate) -> back into the pool. Outputs feed state costs, victimisation losses and investment, residents' sense of safety (mood), news and history. **Prevention, enforcement, sentencing and rehabilitation are different levers.** Provisions: `jus` (police / courts / rehabilitation / prevention funding), `prison` (build or close beds), `sent` (longer or shorter sentences by category), `mand` (mandatory minimums), `decrim` (decriminalise possession), `divert` (drug courts and treatment). They parse from plain text ("Hire 1,500 police officers", "Divert non-violent drug cases to drug courts and treatment"), are validated, analysed (bill impact message), and can be challenged in court (`CLB`). Federal justice bills are rejected (police and prisons are state and local); "legalize marijuana" is rejected with a reason because legal taxed sale is not modeled. Controlled experiments in `tests/m14.test.js` (identical seeds, one structural change): more police lowers violent crime and raises drug arrests; prevention plus rehabilitation lowers re-offending; harsh sentencing fills and crowds prisons and raises re-offending; new beds ease the crowding; decriminalisation plus diversion shrinks drug cases and prison numbers.

**Autonomous state institutions (`src/almanac.js`).** Each state legislature has two persistent people, a Speaker and a minority leader (`sxPerson`, ids from 50000). When control flips the old Speaker *becomes* the minority leader; leaders sometimes step aside, usually to run for Congress (`comebacks`). In divided government the opposing Speaker may move a bill of their own; the governor signs, vetoes, or is overridden at two thirds. Governors and Speakers choose what to pass from their own beliefs and what is going wrong in the state (a crime wave, empty reserves, high rents). Bills have recorded votes (both chambers combined, by party and how moderate the bill is), a lawbook entry, and a news and history line. A legislature that has just flipped repeals the other party's laws one at a time. Areas the game has no lever for (civil liberties, immigration, foreign policy, defence, environment) become **non-binding resolutions** and are labelled so in the lawbook; they never touch approval or the economy. Background legislation in the 49 other states is now enacted through `enact` too (no more silent parameter changes). NPC bill templates for crime ("Safe Streets Act", "Justice Reinvestment Act") are chosen by the sponsor's beliefs and by real conditions (rising violent crime, crowded prisons).

**Presentation.** Justice tab: briefing (live numbers), crime and prison charts, laws in force, nine ready-to-draft levers sized for your state, and a ranked comparison of all 50 states. History > state panel: legislative leaders and the lawbook with votes and status.

## Done (Milestone 14, phase 2: electricity and the environment, institutional play)
**Fixes of the ten reproduced phase-1 issues** (each has a regression test in `tests/m14.test.js`): courts/prison admissions now come from per-category processed cases and convictions; marijuana- or cocaine-specific decriminalisation is substance-scoped; diversion targets only the named categories; city/county-targeted provisions are rejected, never silently statewide; sentences for several categories are all applied; zero-unit prison construction is rejected; mandatory-minimum repeal needs a rule that is really in force (`J.mm0`/`jxMM`); the almanac archive is durable (live 1,000, archive 6,000, then decade counts; History says so); prison capacity history is stored (`J.h` column 9); chart labels no longer overlap.

**Electricity grid (`src/energy.js`, state `s.en`, national fuel prices `G.nrg`, tab `src/energyui.js`).** Demand from households and industry (price-elastic) -> reserve margin (firm capacity vs weather-driven peak) -> dispatch (must-run nuclear/hydro, wind and solar with curtailment, coal vs gas by fuel and carbon cost, imports) -> emissions, air quality and health damage -> cost of service -> rates set through **rate cases** (the fuel clause moves at once, capital and wires only after a case) -> household bills (affordability, `X.co`), industrial margins (`ix` into econ.js), investment and outages. New plants are **projects** (permit -> build -> run) with delay, community opposition, lawsuits, cost overruns, a nuclear workforce constraint and financing that depends on the utility's credit; utility plants join the rate base, state-owned plants are paid from the state ledger (`E.dc`). Policies (`ecredit`, `ctax`, `erps`, `estd`, `epermit`, `egrid`, `eeff`, `eenv`, `erate`, `eplant`) change incentives and rules, never capacity directly. **Jurisdiction:** states authorise plants, set rates and permits; Congress can tax, subsidise, set emissions rules and speed the federal (nuclear licensing) stage; federal items act through `s.enF`. Starting mixes and prices are rounded approximations of the real ones (`EMIX`, `EPR`); costs, build times and health coefficients are documented simulation assumptions in the file header.

**Institutions and stories (`energyui.js`).** Persistent people (`E.act`: utility CEO, commission chair who changes with the governor's party, consumer advocate, environmental director) with memories. Four stories from real conditions: **rate case** (testify, lobby, draft a cap; changes what the commission grants), **grid emergency** (pause retirements, demand response, imports, hardening, order new capacity), **plant dispute** (fast-track, community agreement, side with opponents; changes opposition/permit time), **employer demanding power** (special rate paid by other customers, new firm capacity, on-site generation incentive). The Energy tab has the briefing, generation chart, pipeline, organizations, rate cases, an interactive national map (five metrics) and ready drafts; bill analysis adds price, reserve and CO2 rows and explains lags (a plant cannot lower prices before it runs).

**Autonomous world.** Energy and environment are a real lever in every state (`ALT.env`; no longer a non-binding resolution). Other states' laws can now be **challenged in court** (`alChallenge`): claim strength (`CLB`) and whether the state's courts lean against the party that passed the law decide the ruling; struck laws are really repealed and the lawbook says why.

**Presentation.** Justice tab gains a "who runs it" panel (attorney general, courts, corrections, police). Electric grid chart text and map legends added.

## Milestone 15 — professional completion initiative (in progress)
Method change: research first (`docs/research/`), edit text to `docs/STYLE.md`, finish systems tracked in `docs/COMPLETION.md` (rules added to CLAUDE.md).
- **Roll calls:** every member is recorded as Yea, Nay, Present or Not Voting (`m.v` 1/0/2/3; `m.vr` rows keep all four; old 0/1 records still read). Federal chambers pass on a quorum and Yeas over Nays, state chambers need a majority of members elected; cloture 60 Yeas; override thresholds as researched. Attendance is deterministic (`hn`), rarer on close votes. The player can vote Present. All roll-call text uses Yea/Nay/Present/Not Voting.
- **Character creation:** name suggestions follow the chosen presentation (they crashed before); feminine/neutral/masculine starting looks (four each) that never touch skin, eyes or hair color, with every feature still editable; portraits show the presentation more clearly (face shape, brows, lashes, jaw).
- Tests: `tests/m15.test.js`. QA: `tools/qa-portraits.js` → `qa/screenshots/m15/`.
- **Core legislative career pass (second half of M15):** per-state override/passage thresholds (`OVR`, `PASSP`); federal overrides need a quorum; Senate tie-break only on a tie with a quorum; Present never satisfies a Nay (or Yea) promise and Not Voting forms no memory; the player's record is kept (800 roll calls, title, result, party unity) with lifetime totals for everyone; History tab gains "Your career" (votes, laws with measured results, allies and rivals, timeline); bills are named by what they do; duplicate filing refused; portraits: unique gradient ids (aging and colors were wrong), stronger aging, tighter crop, four new hairstyles; American English sweep (spelling, apostrophes, plurals, state names).
- Known gaps (see COMPLETION.md): basis of the two-thirds override states and every state's passage rule still "to verify"; readings, motions and calendars not modeled; wider text audit.

## Known issues (M14 phase 2)
- Environment is modeled as the power sector only: no transport, buildings, industry emissions, water, land or biodiversity; no storage, demand-side pricing, regional markets or interstate transmission siting; carbon price and standards apply to power only; one dominant regulated utility per state.
- Federal-state conflict over energy exists as jurisdiction rules and federal credits/prices, not yet as a story (no EPA rule dispute); the nuclear federal licensing stage is a delay parameter, not a separate agency.
- Other-state legislatures are still two named leaders plus vote counts: no individual rank-and-file members or factions yet; court challenges there are decided by a claim-and-lean formula without named judges or opinions.
- Healthcare, education, immigration, foreign affairs and civil liberties are still unmodeled as systems (next phases).
- The Energy tab's map and charts are national summaries; there is no per-plant map and no per-utility service territories.

## Known issues (M14)
- **Not done this phase:** healthcare, education, immigration/demographics, environment/energy, defence and foreign affairs, civil liberties are still the M8-M13 treatment (economic levers where they exist, non-binding resolutions in other states). Only criminal justice has a full causal system. These are the next phases, in this order of value: environment/energy, healthcare, education, immigration, foreign affairs, civil liberties.
- Other states' laws are now challenged in court (phase 2) but only by formula; a state's laws are also pruned from the engine once repealed.
- State legislators are two named leaders plus vote counts; there are no individual rank-and-file state members, committees or hearings.
- The justice model has no police misconduct, no private prisons, no parole boards or pardons, and no federal-state prison split. Rates are scaled to plausible US values per state, not real data.
- A governor's agenda is chosen once a year per state with 60% odds; unusually busy sessions are not modeled.

## Known issues (M13)
- Other states are simulated by their governor, legislature party and margin only: no individual state legislators, no state courts, no state-level ballot measures or interstate compacts. Governors do not (yet) run for the Senate or the presidency from their own state.
- Culture-war areas (crime, civil liberties, immigration, foreign policy, defence, environment) have no economic lever in the model; they affect approval and the record, not the economy.
- Endorsements and leadership contests still use the older ideology/faction logic; beliefs enter through `V()` votes, bill writing, cosponsor deals, and conversation openers.
- (fixed in M14) A loaded game used to drift from the same game played straight through.
- The federal debt stays above 100% of GDP in most long runs (structural deficits); congressional deals trim the worst cases but entitlement growth is not reformed.
- State minimum wages still rise faster than inflation in long idle games (own-state increases are capped at $14; federal increases are not).

## Known issues
- (M11, revisited in M13) The NY seed-54 debt spiral no longer reproduces; long runs plateau at 105-197% of GDP.
- (M11) Special elections cover state House seats only; NPC appointments and agendas are not modelled beyond ambition.
- Parser is still keyword/regex based; only the listed mechanisms exist (no deductions, rebates, phase-ins, wage indexing, non-income brackets, more groups).
- Mechanisms through your bills apply to your home state; other states now legislate on their own through `alAgenda` (M13), but only by governor and party legislature. Legacy "means-tested" without a cutoff still uses the old welfare flag.
- Income distribution (lognormal), group tax-base shares and grant asset effects are approximations (marked ◐).
- Balanced-budget rationing slows programs but does not repeal them.
- Apportionment and electoral votes are fixed at game start (no census/redistricting); House districts are abstract, not mapped.
- Federal laws are applied to all 50 states; other states’ own laws are not simulated through chambers.
- Economy (M8): some states sit at the unemployment floor (~2.2%) for long spells (CA/NY); home-state NPC law spam strongly shapes the home economy; states run structural deficits from aging health costs; inflation drifts a little under 2% in long runs; federal revenue share can creep to ~22% through deficit deals; no monetary union/currency, no stock market, no household debt stock, no international partners modelled individually.
- Conference averages numeric fields; the Senate has no holds, amendments from the floor, or unanimous-consent; committees are six fixed topics.
- Executive/courts: no vice-president selection, no impeachment, no legislative term limits; the Senate appointee for a seat the player vacates is not party-adjusted; justices are replaced only by retirement/death; lower-court judges are generic benches.
- UI: charts are sparse early in a game; hemicycle spacing is approximate; portraits are stylised; the parser rejects "spend $X over N years" for ordinary spending.
- Office layer: factions/groups are fixed lists (6 factions, 8 groups); NPC-to-NPC deal-making is not simulated; inbox text is templated so long games will repeat phrasing; no Senate holds or floor amendments yet.

- Elections: other states' governors/legislatures and non-home state races are not simulated individually (presidential outsiders are generated); the player cannot yet bid explicitly for committee chair/party leader (rank is shown and decided by `organize`); debates are one event per cycle; no runoffs, ranked choice or redistricting; independents cannot be NPC incumbents' primary losers in seat races.

- Stories (M9): story variety in years 1-4 is limited (corruption/site/housing dominate); only home-state stories offer decisions; outlet coverage is templated; no multi-state coalitions among NPC governors beyond the federal-grant dispute.

- M10: not done — autonomous NPC coalitions/agendas beyond the existing world tick, smarter opposition, richer conversation/negotiation text, distinct tutorials per office, accessibility pass. Browser storage (~5 MB) can fill after ~40 simulated years (a 50-year save is ~4.5 MB); the game now warns and points to Export.

## Milestones
1. ~~Parser v2~~ (done).
2. ~~Policy mechanisms, laws, export/import~~ (done).
3. ~~Congress & Senate, committees, filibuster~~ (done).
4. ~~Courts (judicial review), agencies, executive orders~~ (done in Milestone 7).
5. ~~Politicians v2: careers, primaries~~ (done); still open: more parties, scandal depth.
6. ~~Interconnected economy v2: federal budget, debt, trade, sectors~~ (done in Milestone 8).
7. ~~Primaries, campaigns, polling, careers~~ (done in Milestone 6); still open: districts/redistricting, runoffs, ranked choice.
8. Modern graphics: SVG/canvas US map, charts, animations, themes.


## Milestone 16: interaction design (2026-12)
- Story decisions: `sxStatus(s)` is the single source of truth for every button, banner and case page (decide / read / wait / outcome). "Decide" appears only when a live ask has an available option; `sxTick` clears stale `pend`.
- Candidacy: `src/candidacy.js` replaces the run-for dropdown (office cards, `legal(k)`, `viab(k)`, `avail(k)`, dates, declaration with confirmation, `sound(k)`). `ready()` is now a readiness report only; `eligP()` (law) is the only gate in `setRun`/`ensureCamp`. `G.exp` (optional) stores the last party sounding. Save version unchanged (11).
- Header shows "Independent, caucuses with ..." for independents. Energy shows an opening grid report on day one. Voting record is searchable (`vrList`, in-place update).
- Tests: `tests/m16.test.js`, `tests/m16c.test.js`. QA: `tools/qa-candidacy.js`, `tools/audit-m16.js`.
- Known gaps: state-specific filing and resign-to-run rules are simplified; legislative readings/motions/calendars still open (see docs/COMPLETION.md).

## Milestone 17: completing the legislative, federal and fiscal systems (2026-12)
- Independent reviewer corrections integrated (candidacy previews no longer create people or consume `rnd()`; the player's real chamber, Nebraska's unicameral legislature, filing deadline on every switch). Tests in `tests/completion-review.test.js`.
- House floor: suspension of the rules vs special rule (`fpath`, `suspOK`); readings language for state chambers. Research updated.
- Immigration (`PROV.immig`, `G.F.imm`, `G.n.im`) and defense (`PROV.defense`) are federal laws; `src/foreign.js` adds readiness, allied confidence, world tension and presidential crisis stories (`STY.frc`), all driven by hashes of a per-game seed (no random-stream use).
- Fiscal robustness: 50 idle years could end at 680% debt; Congress now raises taxes further as debt grows and a crisis trims entitlements (`fedOut`, `fedPolitics`). Tests on the formerly spiraling seeds.
- Fixed: primary loss in an early round crashed; stress test corrupted the live game; Energy map before the first quarter; two narrow-screen overflows.
- Tools: `tools/soak.js` (many careers, every tab rendered, invariants), `tools/audit-m16.js`.
- Still open (see docs/COMPLETION.md): Senate unanimous-consent passage and holds, named foreign powers and war powers, federal health insurance, deeper constituent casework, party conventions, text audit of every string.
- Soak lint (`tools/soak.js`, also `CFG=ST,P,SEED` replays one career) found and fixed: a candidate seated in two seats of one chamber (player contests now substitute a newcomer when the winner already won another seat), amendments pushing a minimum-wage level below the legal floor, "1 promises/quarters" plurals (`cnt()`), a deficit printed as "$-6 each".

## UI completion pass (2026-12)
- Contrast, tooltips (`#tip`, `data-t`), grouped navigation and top-bar chips (`chip`, `slotPips`), new scene art (`sceneArt2/3`), improved portraits, labeled trust meters (`rbar`/`.rb2`), Poll Watch (`src/pollwatch.js`), a real citizen/organizer start (`citizenStart`, `vCit`, `STY.out` options door/meet/fund), a structured searchable guide (`src/help.js`), first-day checklist (`fdOK`). Styles live in `src/ui3.css` (linked last).
- Tests: `tests/ui18.test.js`. QA: `tools/qa-ui.js`, `tools/qa-citizen.js`, `tools/contrast.js`. Findings and fixes: `docs/UI-AUDIT.md`.
- Still open: a full graphical playthrough of a citizen career through election; more guide topics as systems grow; further portrait refinement.

## Citizen path, opinion model, Poll Watch, portraits, encyclopedia (2026-12)
- Opinion model (`src/polling.js`): name recognition, favorability (among those who know you), job approval (office holders only) and ballot support are separate; a citizen is no longer at 50%. Published polls carry pollster, sample, margin of error and house effect; race ratings use the two-party gap. State `G.pw` is optional (no save bump). Research: `docs/research/polling.md`.
- Citizen arc (`src/grassroots.js`): local fights, county party chair, oppo research, petition (100 signatures, `legal('seat')` reports it), forum, endorsements, `grSworn()` on taking office. Grassroots work adds to `fame()` and the Experience term in `contest.js`.
- Portraits (`src/paint.js`): new painter behind `lkSvg`; flat renderer kept as `lkSvgFlat`.
- Encyclopedia (`src/encyc.js`): new categories (citizen path, polls, procedure) and worked examples.
- Fixes: loading a save no longer overwrote `G.ex.ch` (a stale transition marker made the load/save round trip differ and could skip a change of governor); open campaign offers expire on election night; `a/an` in special-election text; reviewer corrections integrated.
- Tests: `tests/grassroots.test.js`, `tests/paint.test.js`, `tests/encyc.test.js`, `tests/review-ui19.test.js`.
- Still open: more local-fight templates; head/jaw variety and expressions in portraits; crosstabs in Poll Watch.

## Quality audit pass (2026-12)
- Drafting rewritten (`src/drafting.js`): Bill Title field, stale-analysis guard, no bid use on analysis, rejected provisions need explicit acceptance, national costing for federal bills, saved drafts, practice desk for citizens. Draft globals: `TXT, TTL, TTLX, ICH, DR, DRC, DFID`; optional save fields `G.drafts`, `G.dfi`.
- Handbook: closed by default (`GOPEN`, `GMODE`; `openGuide()` is contextual help, `openGuide("welcome",0)` is the plain index). New topics: time, walkthrough, troubleshooting; every `s-*` screen topic rewritten.
- Polling: `pwRace()` returns office, year, constituency, phase and `rk` (race key); `pwBallot().field` lists every candidate; `G.pw` entries carry `rk/yr/ph/sc/f`; `mainOpp` handles independents; the player is never their own opponent.
- Calendars: `src/calendar.js` (new module, after congress.js). `G.cal=1` for new games. Odd-year states are a documented limitation. Ballot access per state in `CAL_BAL`; community-petition names are `gr.cs`, candidate signatures `gr.sig`.
- Art: new title scene in `skySvg`; main menu button renamed "Save and quit".
- Tests: `tests/calendar.test.js`, additions to `drafting`, `grassroots`, `ui18`, `m12`, `congress`, `m14` (the justice counterfactual test pins the original calendar so its chaotic seeds stay comparable).
- Still open (carried into the next pass): verification of calendar and ballot-access tables, portrait realism, more gameplay between elections, opposition moments.

## Audit 4 (2026-12, second reviewer report)
- Drafting: `dfSplit` no longer clears a pasted "Title:" on later calls; an analysis stamps `ctx` (`dfCtx`: quarter, home state, office, bill counter, laws in force) and expires with time or law changes (`dfFresh = dfSame && dfTimeOk`); `dfReset()` runs in `newGame` and `loadText` so unsaved text, title, chamber, candidacy and story selections never leak between careers.
- Executive authority: `exCan(level, what)` guards `xOrder`, `xRevoke`, `xFire`, `xNom`, `xNomAll`, `bSet`, `bSubmit`, `bAccept`; `exAct` expires a stale inbox decision when the player no longer holds that level's office.
- Filing: `balOf(state, office)` data per office (`CAL_BA`, `CAL_BAD`), `balRoute`/`balFile` in candidacy.js; the fee is deducted from `G.cash` when a campaign is opened (`C.fee`, `C.pty` for any shortfall covered by the party committee for established candidates; first-time citizens must qualify themselves).
- Not seeking re-election: `G.me.nr = {yr, q}` names the election; `seatYr()`, `sitOut(yr)`, honored by `kindFor` and `elect`; cleared only when that election has passed or the player declares again. Optional field, no save-version change.
- Odd-year elections: `calOdd`, patterns `o`, `o3`, `o1`; `NEXTY()` returns an odd year for KY, LA, MS, NJ and VA when a state election falls in it; `elect(yr)` runs state-only elections in odd years.
- Portraits: nose modelling (bridge shadows, wings, tip highlight) and smaller, shaped lips with a cupid's bow and a teeth hint for smiles.
- Tests: `tests/audit4.test.js` (13), additions to `tests/drafting.test.js`. QA: `tools/qa-odd.js`.
- Still open: verify the placeholder ballot-access and calendar cells; hairlines and portrait anatomy are still a stylised painting, not photoreal; gameplay between elections; opposition and negotiation moments.

## Gameplay redesign: the crew (2026-12, third reviewer report)
- Problem: a six-year citizen career was the same four chores every quarter (doors, meetings, fundraisers, petitions) and lost three primaries. Routine work is now delegated and the player's slots are kept for decisions.
- `src/crew.js` (state `G.me.crew`, optional field, no save bump): named persistent **leaders** (ids from 50000, skill/loyalty/ambition/fatigue) run four standing programs (canvass, finance, press, coalition) every quarter without slots (`crewTick`, called from `sxTick0` on the story stream). Hiring is a 1-slot choice among three candidates per offer (veteran, friend, rising organizer); the number of programs follows the volunteer organization (`crewMax`). Yields feed the same `ooC/ooOrg/cash/signature` model as manual work; they fall with fatigue and when the organization is stretched. Canvass leaders also collect petition signatures.
- Decisions (`STY.crw`): burn-out, feuds, ambition (campaign manager or run for local office), poaching by the rival, a public attack by the rival, local meetings (go yourself or send a leader), and the rival's arrival. Ignored leaders lose loyalty and leave.
- The rival organizer (`crewRival`, `crewRivTick`, `crewRivalEnter` in `ensureCamp`): a persistent person who grows over time and files against the player in the primary once strong enough; meeting them early can soften the contest.
- `STY.out` no longer offers doors/house meetings when a canvass leader exists, or fundraisers when a finance leader exists. The desk shows "Your crew" (`crewH`). Guide topic `crew`.
- Balance check (`node tools/crewsim.js 8`): manual and crew careers win the same share of races (3 of 8) but the crew career involves about twice as many consequential decisions; delegation does not make elections easier.
- Tests: `tests/crew.test.js` (10).

## Corrections integration and project/story polish (2026-12)
- Independent corrections (ChatGPT zip) applied: crew productivity cannot go negative when fatigue is high (`crewQuarter`), the rival organizer is relinked to the canonical campaign identity on load (`campInit`), citizen office/banner use `pwNid()` like the header. Tests: `tests/review-crew.test.js`.
- `src/projects.js`: **sustained community projects** (`STY.prj`): permits, money, opposition, opening; each choice changes the odds (`d.q`), crew leaders do their part without slots, the incumbent can share or lose credit; success is recorded as a moment, a chronicle entry and an almanac line; failure stalls and costs a little. Replaces the one-click project. Tests: `tests/projects.test.js` (incl. a statistical check that hard work opens more projects than shortcuts).
- Objections on ideology are now direction-aware and varied (`objOf`); the canned "simply goes further" line is gone. Tests: `tests/polish20.test.js`.
- Decision cards can group options (`o.g`, `sxOptsH`); the out-of-office menu is grouped (Your base / Your crew / Your party / In the community / Rest); locked buttons keep a readable reason; the out card no longer logs "You let the moment pass" every quarter.
- Crew panel shows named offers with portraits and a Hire button (`crewHire`).
- Tools: `tools/fuzz.js` (random but legal behaviour across starts, states and parties; checks every screen each quarter), `tools/qa-crew.js`, `tools/crewsim.js`.
- Portraits: `tools/portraits/pack.py` converts renders to WebP; checkpoints in `assets/portraits_wip/` (not used by the game yet; the contact sheet has not been accepted).

### Session notes (fuzz with governors and Presidents)
- `tools/fuzz.js` now promotes some careers to governor or President, so executive, court and agency decisions are exercised. It found a crash: the "You missed the filing deadline" notice had no actions and broke the Office tab. `post()` now gives every inbox item at least one action (`Noted`) and an empty "why" is not drawn.
- The first-day briefing closes when the first quarter advances (it stayed open for years when the player skipped it).


## 2026-12-04: painted portraits integration, rivalries
- `src/pface.js` (painted portrait library: tag matching, age bands, `G.pf` for prominent people, creator picker, `ST.pf` setting), `assets/portraits/index.js` (empty until the library ships), `tools/package.js` copies `assets/`. Tests: `tests/pface.test.js`. Pipeline notes, licences and network access: `docs/research/portrait-ai.md`. Hugging Face hosts removed from the environment; generation runs offline (`HF_HUB_OFFLINE=1`).
- Rivalries (`STY.rvl`, `tests/rivalry.test.js`): replaces the old two-button rival notice (`rivalCheck` is now a no-op kept for old saves).
- Unfinished: library curation (men + `libC` bases, ageing variants, contact-sheet review), then `build_lib.py index`, screenshots of dossiers/creator at several sizes, `docs/COMPLETION.md` portrait row.

## 2026-12-04 (later): core gameplay directive, first batch
- ChatGPT findings fixed with tests: presidential results attribute each candidate's own electoral and popular votes (`ctLine`, `tests/rivalry.test.js`, `tests/m13.test.js`); duplicate bills are detected by the complete normalized provisions (`provSig`, `tests/dupbill.test.js`); a Governor's or President's request that becomes law is credited as the administration's accomplishment (`lawOf`, `tests/execcredit.test.js`); community-project memories record intentions at the decision and accomplishments only on success (`projects.js`, `tests/projectmemory.test.js`); "political capital" wording removed ("Reach out (1 slot)").
- Legislature: bills show a "Where it stands / Next step" panel (`pathOf`/`pathH`, `tests/pathh.test.js`): the blocker, the count, the objections members actually cite and the most useful move now.
- Executive distinctiveness (`tests/deskdeal.test.js`): the Executive tab opens with "Your legislative program" (`progH`: who controls each chamber, the leader and the relationship, pending requests with their blocker and next step, bills waiting for a signature). Signing or vetoing a legislator's bill is remembered by the sponsor (`deskTell`); an executive's version of a vote trade is a promise to sign (`k:"sign"` deals), kept or broken by the decision. The desk panel (`deskH`) shows the override margin per chamber, from the recorded roll calls.
- Still open in this stream: agenda setting (State of the State priorities), cabinet relevance to bills, implementation consequences, deeper coalition mechanics in committee.
- Platform for executives: `agendaOf` counts the administration's requests and the player's executive orders ("By order"), not only bills the player sponsors; orders mark the issue as attempted (`tests/execagenda.test.js`).
- Coalition view (`blocsOf`/`blocH`, `tests/blocs.test.js`) in the bill campaign panel; allies under fire (`STY.ald`, `tests/ally.test.js`), the positive counterpart of rivalries.
- Executive levers in the vote model (`tests/vetothreat.test.js`): an administration request carries an `executive` term in `V()` (the member's standing with the Governor or President); `vetoWarn` puts a veto threat on another member's bill (a slot; the executive's party weighs it through the `veto` term, the sponsor remembers it, and signing afterwards is recorded as backing down). The desk panel also reports the implementing department's performance and staffing.
- Bug found by the suite while adding these: `govTick` (other states' governors) retired a governor who had meanwhile become President, deleting the Presidency's `now` field. Fixed (`up` branch); `tests/ally.test.js` covers it. `tests/globals.test.js` now guards against two source files declaring the same global function (a `blocsOf` clash broke the contest engine).
- Annual address (`exAddress`, `tests/address.test.js`): each January an executive may name one priority (a slot). It raises `G.sal` for the issue (read by the `pressure` and `issue` vote terms) and a year later the press reports whether a request, order or law on it followed (`adrKept`).
- Portrait generation paused at the owner's request (about 60 of 100 bases made; they are in the build machine's scratch space and are not in the repository). Nothing in the game depends on them: with an empty library the drawn portraits are used. To resume, see `docs/research/portrait-ai.md`.

## Session note (Session 1, backlog pass)
- Fixed BL-001..010 and BL-018 (see `docs/BACKLOG.md` "Fixed"), plus the `elec.night` share above 100% (`shareOf` clamp). Regression tests in `tests/backlog.test.js`.
- Portrait loader: five age stages and permanent chosen identities (`src/pface.js`, `src/menu.js`, `docs/research/portrait-identity.md`). No art integrated; the SDXL review sheets on `art-review/local-gpu` are unapproved.
- Open: BL-011 (natural progression), BL-012 (repetition), BL-013..017 (accessibility, focus ring, tooltip, ticker, polish), BL-019..021.
- PR #32: all checks green on `ebc4a8f`; the merge itself was blocked by the permission classifier, so it needs the owner (or an allow rule).
- Root causes: BL-027 (rival/other-state seat mix-ups), BL-028 (`relinkMe` replaced the player's chamber-seat copy), BL-029 and BL-030 (stale-text false positives, real duplicates were already prevented) fixed with regression tests.
- NPC decision layer (`src/mind.js`): slices 1 and 2 done (ambition, plans, retirement, comebacks, rivalry-driven feuds, goal-driven favor trading). Next: scandal/vacancy/crisis reactions, governor agendas, cross-caucus coalitions.

## Session note (Session 1, engine integrity and political intelligence, 2026-12-05)
- QA run 47467074424 findings fixed at the root: `save.roundtrip` (the state-senate seat record was replaced by the live player object on load; `relinkMe` now keeps seats that carry `dist` or `cls`), duplicate NPC bills (`billDup` covers bills waiting for the executive and amended versions; a bill sent over is set aside when an identical bill already passed both chambers), governor term limits (per-state rule table in `campaign.js`: 13 none, nine lifetime, Virginia one, the rest two; `m.gn` counts wins; same rule for player, home governor, other states' governors), BL-026 (election prompts carry `yr` and expire with their election), BL-031/032. The QA check `pos.eligible` now asks the game for each state's cap.
- NPC decision layer slice 3: strategic challengers (`mdVuln`, `mdChallenger`), national mood in ambition, comebacks cached per quarter. Interest groups answer enacted laws (`grpLaw`, `grpJudge`). One autosave per advance (`nq`), a measured 18 % of tick time. Game state after 60 quarters is byte-identical before and after the speedups (checked with md5 of `G` on two seeds).
- Tests that depended on chance were made controlled experiments (price comparison at 24 quarters; first seed that loses a House race; more seeds for grid stories; pooled governor approval).
- Open: BL-011 natural progression, BL-012 repetition remainder, BL-015, BL-017, BL-019, BL-020, BL-025; slice 4 of the decision layer (scandal and vacancy reactions, governor agendas, cross-caucus coalitions); a law-consequence ledger with unintended effects (docs/research/benchmarks.md).

## Session note (Session 1, continued, 2026-12-05)
- Owner directive adopted: `docs/OWNER-DIRECTIVE.md` on branch `chatgpt/permanent-project-handbook` (read, not copied, to avoid touching that branch). It makes owner approval of merges mandatory, so earlier "merge when green" practice is superseded: PRs are left open for the owner.
- BL-031b: NPC bills that committees amend into the same text are merged (`mergeTwins`); the last three `leg.duplicate-bills` repros are clean.
- Governors: Indiana, Oregon, Kentucky (one term out) and Montana, Wyoming (two terms out) are modeled with `GVGAP`/`m.gz`, for the player and every NPC (docs/research/candidacy.md has the sources).
- Decision layer slice 4: scandal vacancies are filled by appointment or promotion (`mdSucceed`); NPC governors' agendas respond to their own election prospects (`alMood`).
- Law-consequence ledger (History tab): jobs, poverty, housing, treasury, industries, groups and the voters' verdict at 2, 6 and 12 quarters.
- Open: crisis reactions and cross-caucus coalitions for NPCs; player-governor appointment decision; per-state governor-limit text for the remaining states; BL-011/012/015/017/019/020/025.

## Session note (Session 1, ledger and learning, branch `claude/ledger-gameplay`, 2026-12-05)
- PR #42 (`claude/engine-integrity-2`): CI green on `4a66ea7`, 687 of 687 tests pass locally; held for the owner's merge decision (OWNER-DIRECTIVE.md).
- Law ledger as a game system: verdict, gained/lost lists, household income fifths against other states, follow-up drafts (amend or repeal), colleagues' memories of the outcome. Guide text added (help.js).
- NPC sponsors remember failed bills and bring back narrower versions (about 11 % of NPC bills); tests in tests/mind.test.js.
- Open: crisis reactions, cross-caucus coalitions, player governor appointment decision, ledger for NPC-enacted laws, opponents using a backfiring law in campaigns.

- Core loop (priority 4, first slice): opposition whipping on a bill is now one open inbox item per bill that counts the pressure (instead of one new prompt per quarter) and offers 'Talk to <target>' (opens the negotiation conversation). Tests in tests/mind.test.js. Still repetitive and to be reworked: federal-dispute prompts ('Dispute with Washington over housing grants'), failed-bill prompts, group asks.
- Core loop slice 2: story 'Wait' mutes the same stage for three quarters (`sxMuted`, `s.mute`); whip notices are not re-posted for a bill within eight quarters of an answered one. 40-quarter legislator career inbox: 57 → 34 items. Verified: npm test 701/701, qa quick 0 findings, CI green on cb9e88b.

- BL-100 relationships (PR on `claude/careers-relationships`): `src/alliance.js` adds the cumulative/consecutive service record (`svTick`; `me.sv`), co-sponsorship (`b.cos`, V term `cosTerm`), mentorship/protégés (`me.al`), cross-party record and defeat fade as contest terms, and the endorsement slate (`wrSlate`, now from every chamber and the governors). Measured cause of the 84 -> 5 -> 0 ally collapse in the governor career: votes and favors have half-lives of 10-12 quarters and a governor has no chamber to renew them. Fix: leaving a chamber converts working ties into `bond` memories (half-life 80 quarters); `wrTies/wrReach/wrRound` keep the national network warm for a slot; executives receive summit, delegation and campaign-appearance asks (`wrAsk`). Tests in `tests/alliance.test.js`.
- BL-036/037: evidence gates reactions. `lgStory` returns an "Inconclusive" verdict when evidence is thin; `lgRemember`/`mdVuln`/`grpJudge`/`lawReview` scale by `lgConf`; this also clears `law.ledger-null`. Failed NPC bills are refiled by identified cause (`failCause`/`refiles`).
- Executive relinking: after a governor's election `setExec` now installs the player object itself; the earlier partial copy diverged from a reload in term-gap marks (`gz`), a latent term-limit difference, so the 33 save/load field differences were not all harmless. Regression test in `tests/alliance.test.js`.

## Session note (Freebuff, integrated candidate: packed saves restored, honest benchmark, 2026-12-05)
Benchmarked this branch against the pinned baselines `7615eed` and `a1d5240` with the same harness (`tools/perf-browser.js`, 200 quarters, OH/D/42), two interleaved passes. The first result looked like a 65 ms/quarter win (55-59 ms). It was not: `index.html` no longer loaded `src/pack.js`, `sv()` wrote plain JSON, and the q200 save (6.19 MB) was refused by localStorage - `rpsA` held 0 characters and `SVWARN` had fired. The "gain" was a save that fails immediately; a long career could no longer autosave in the default configuration.
Fixed on this branch:
- `src/pack.js` restored and loaded after `util.js`; `sv()` stores packed text from `SAVE_PACK_AT` up; `ld()`, `mnLoad()` and `slotMeta()` read through `slotRaw`/`slotText`; plain JSON still loads.
- `tests/pack.test.js` and `tests/packhard.test.js` restored, with the autosave test ported to this branch's `SVWARN`/`SVFAIL` contract.
- `tools/qa/lab/longcareer.js` reports the bytes actually stored, and the quota test sizes its simulated quota below the packed save so the failure path is still exercised.
Measured after the fix (interleaved, same harness): quarter p50 106.5-112.9 ms vs 120.9-122.4 (`7615eed`) and 115.5-121.6 (`a1d5240`); `render` 5.3-5.5 ms vs 17.4-19.3 ms (the painted Office banner is 663 DOM nodes instead of 3,795); `save` 85.5-93.0 ms and `tick` 14.5-15.1 ms, unchanged. q200 autosave is 984,880 characters and round-trips with no warning. p95 is worse (239-240 ms vs 159-209 ms): the first packed save at the 1.5 MB threshold is the spike, not investigated further.
No duplicate rendering: 17 player actions each call `render()` exactly once (same on `7615eed`). Dead declarations verified with a substring scan but not deleted, because this branch is under active edit: `profileOf`, `posGap`, `posDist`, `balNeed`, `balOk`, `campCal`, `me0`, `ctMootAll`, `sceneSvg`, `grDone`, `chambersMine`, `isPacked`, `pwJobTxt`, `gameplayStageH`. `swp()` (switch party) has no control anywhere - that is missing functionality, not dead code.
Pre-existing and not introduced here: `tests/review-crew.test.js` "citizen office, banner and active campaign use the same recognition value" and `tests/ui18.test.js` "the desk of a citizen renders..." fail on a clean `fb9ff15` checkout (both assert Office banner markup the visual pass replaced). This branch: 795 of 797 pass.

### Rebased onto `50dfb7b` (current `chatgpt/integrated-alpha`), branch `freebuff/alpha-storage-pack-v2`
The integration branch moved seven commits while this was measured; the missing codec is still missing on its head, so the fix was replayed there. Conflicts: `src/menu.js` only.
Same harness, 200 quarters OH/D/42, one interleaved pass of each tree (the machine was busy, so these are ranges, not a ranking): head `50dfb7b` p50 62.5/78.6 ms with `save` 37.2/48.6 (the refused write), head + fix p50 138.6/152.3 with `save` 113.0/120.8, `a1d5240` p50 120.0/166.0 with `save` 86.6/119.3, `7615eed` p50 128.8/115.8 with `save` 93.8/84.3.
What survives the noise: `render` is 6.8-7.3 ms on the head against 17.3-23.5 ms on the baselines (the painted banner), `tick` is 2-4 ms slower on the head (its newer systems), and the end-to-end quarter is inside the noise band against `a1d5240` once the save actually writes. Payload is comparable (`a1d5240` q200: 6,400,498 plain / 994,045 packed; head: 6,193,649 / 984,880), so the saved state did not grow. The head's own q200 autosave is 984,880 characters, 16% of a 5 MB quota, and reloads.
Full suite on this rebased branch: 797 of 797, including the two Office-banner tests that fail on `fb9ff15` (their newer commits fixed them).

## Session note (Freebuff, political intelligence, branch `freebuff/political-intelligence`, 2026-12-06)
- Audited why the automated career's legislation failed. Two causes, one agent one game. Agent: the script filed bills
  whose committee chair would never schedule a hearing and then refiled the same text (dominant `b.why` = `stall`). Game:
  the calendar gate read momentum, which decays 40% a quarter, so a bill its committee had just reported 32-1 with 74 of
  99 members leaning Yea was called abandoned two quarters later.
- `src/congress.js` / `src/office.js`: pressing a bill (meeting the chair, amendment, public campaign, reintroduction) sets
  `b.pressed`, which does not decay; the leader's urgency test and the chair's "not pressed lately" gate use it. The idle
  bill still dies (`tests/office.test.js` invariant preserved; new test in `tests/political-intelligence.test.js`).
- `src/sim.js`: `ideo` falls back to 0 when a config omits `ix` instead of becoming NaN (it silently poisoned polls and
  every election for a whole career). Regression test added.
- `src/drafting.js`: "Before you file" panel on the drafting desk — committee, chair, whether that chair would schedule a
  hearing today, members leaning Yea vs needed. Read-only, uses `chairOK`/`V`, consumes nothing.
- New QA tooling (no game state edits): `tools/qa/lab/intel.js` (reads the chamber model before filing, targets persuadable
  members, learns from `b.why`), `career-audit.js`, `npc-audit.js`, `tools/qa/play/career-browser.js` (whole careers through
  the real interface), plus `strategist`/`strategist-citizen` in `tools/qa/play/strategies.js`.
- Measured (OH/D, seeds 3/8/12, 40 quarters): `strategist` 15 laws of 23 filed, 12/15 elections vs `legislator` 1 of 42,
  9/15; campaign cash 18-57 instead of 0. Browser: 24-quarter natural career, 2 laws, 3 wins, 332 actions, 0 errors; labelled
  controlled U.S. House career, 2 federal laws, 0 errors.
- NPC autonomy (48 quarters, player idle): 161 new NPC bills, 13 laws, 121 sponsors, 56 NPC-to-NPC deals. Open: NPC output in
  the U.S. House (1-2 laws per 12 years), favors almost never repaid (0 of 97), browser citizen start lost four races.
- Fixed a pre-existing test-harness bug: `tools/qa/lab/provenance.js` glued an absolute temp path onto ROOT (only failed when
  the temp directory was on another drive).
- Verified: `node --test tests/` 841/841; `node --test tests/political-intelligence.test.js` 10/10.

### Session note (Freebuff, political intelligence, second pass, 2026-12-06)
- Pressing a bill is now a two-quarter window (`b.pq`), not a permanent flag: a press buys the quarters in which a
  hearing or floor slot can be arranged, then it lapses. Older saves that carry only `b.pressed` keep the old behavior.
- NPC favors were keyed backwards (`{c: debtor, d: creditor}` searched as the mirror image), so 0 of 97 autonomous
  favors were ever repaid. Now: correct lookup, the sponsor's whip round starts with a debtor, a collection pass calls
  debts in on bills the creditor supports, and the roll call settles them (`favSettle`). A broken debt makes rivals,
  costs integrity and reaches the press. Measured: 381 debts made, 64 collected (17%), 5 broken over 3 seeds/48q;
  seed 8 NPC audit 34 repayments where it was 0.
- A bill that passed one chamber now gets a named carrier there (`carryPick`): a member who supports it, committee
  membership first, with a player choice among up to three. A committee carrier can talk a hostile chair into a
  hearing (`carryVouch`); one who is not on the committee cannot.
- The executive now names its price for a signature (`signAsk`/`signAct`): the cheapest amendment that moves the bill
  toward the executive, paid for in policy, honored by `execStep`, voided if the bill is rewritten. No conditional
  signature; a veto can still be overridden.
- Browser citizen career now wins office: the driver never bought field organization and never started community
  projects (its story choices matched prose, not actions). Seed 12: lost 2028, elected county party chair, lost 2030,
  won the seat 2032, re-elected 2034, 427 actions, 0 errors.
- New QA: `tools/qa/lab/favor-audit.js` (debt creation, collection, breakage per seed). Full suite 846/846.

## Political intelligence, session 3: congressional productivity (2026-12-06)

- Found the cause with a new probe, `tools/qa/lab/congress-funnel.js` (stages per chamber plus a cause for every
  death). Over two 10-year careers the U.S. House introduced 105 NPC bills and passed only 7 into law; the queue was
  never full, but 41% of filings were skipped because the same thirteen bill templates were already law or moving.
- Thirteen more bills (broadband, community schools, child care, small-business and sales-tax relief, rent
  stabilization, public-housing renewal, regulatory relief, border security, defense readiness, trade enforcement,
  open markets, legal immigration), each scored by the problem it answers in the real model. They form a **reservoir**:
  the original thirteen keep first claim and every shared random draw, so no seeded outcome elsewhere shifts; the wider
  set is used once the standing titles are all in force or moving. `genBill` also enforces jurisdiction (the `hard` set
  and a per-template federal/state tag) instead of only receiving it, which also closes the old fallback that could file
  a justice bill in Congress.
- The majority leader can now place the majority's own bill directly on the calendar after a chair refuses it twice,
  when a majority of the chamber supports it (Senate Rule XIV in practice; sources in the research note). The bill still
  has to win the floor and the leader still decides when it is called up. A minority bill is unaffected.
- Measured after: three 12-year careers produce 31 U.S. House laws (was 3.5 per 10-year career), 30 State House and 33
  State Senate laws; the Senate still kills House bills in committee or by filibuster under divided government.
- Full suite 850/850. Stored reference careers regenerated. One energy test's price comparison moved from 24 to 20
  quarters because the two seeded worlds were diverging through endogenous local legislation, not through the cap.
- Every bill that crosses chambers now gets a floor manager there, not only the player's: an NPC bill arriving in the
  Senate is taken up by its best-placed supporter (committee membership first), whose standing is what can win a hearing
  from a hostile chair. Seeds 8/12 over 12 years: Senate laws 7 → 12, with the full suite still green.
- Obstruction has a cost: a majority-party committee chair that holds up a bill most of the chamber supports loses
  standing with colleagues on its own side, and the chamber hears about it. One refusal costs nothing; a second does.

## Political intelligence, session 4: whipping the second chamber (2026-12-06)

- The floor manager now whips the chamber the bill passed into (`carryWhip`). Each quarter, before the leaders count, the
  member carrying a bill on the calendar asks up to two colleagues within reach of a yes, starting with anyone who owes
  them a favor. A commitment is stored in `b.cmt`, where every other vote commitment lives, so `V()` reads it like any
  other deal; a collected favor is marked and settled by the roll call itself (`favSettle`), and a member who refuses the
  ask keeps the debt. Deterministic (`hs`/`hn`), bounded to two asks per bill per quarter.
- The first version whipped at the floor vote and changed nothing: the leader had already decided the bill had the votes
  when it was scheduled. It now runs at the start of `procTick`, so the manager's commitments are in the tally the leader
  reads. A/B on the same seeds, 48 quarters, player idle:

  | seed | NPC laws without the whip | with the whip | of which U.S. House |
  |---|---|---|---|
  | 3 | 28 | 32 | 3 → 7 |
  | 8 | 42 | 39 | 13 → 16 |
  | 12 | 31 | 34 | 8 → 9 |

  Across the three careers: 101 → 105 laws, the U.S. House 24 → 32, the State Senate 33 → 36; the U.S. Senate moved
  against the trend (15 → 11) because its bottleneck is the filibuster and the companion rule, not floor whipping.
- Fixed a real attribution bug from the previous session: the obstruction record was written with `remember()`, which
  stores a member's memory of *the player*. Colleagues were therefore losing standing with the player because a committee
  chair had blocked a bill. The record now belongs to the chair (`m.bot`), the sore colleagues carry it in their own
  career record (`chron`), and `leadSc` and committee assignment weigh it (−2 per record for leadership, −2.5 for a
  chair), so a serial bottler can lose the leadership or the committee at the next election. Nothing is written to any
  member's memory of the player.
- Full suite 854/854, including two new tests (the whip round and its favor, and the obstruction record costing a
  leader the job) and a rewritten obstruction test that now asserts the player's standing is untouched.


## Simulation lane review 1 (Claude 1, 2026-12-06) — see `docs/research/sim-fiscal-fed-review.md`
- Fixed: Fed chair is read after the handover (`macro.js`); state balanced-budget shortfall no longer erased (`economy.js`: cut booked in-quarter, capped at 25%, residue stays as arrears retired over four quarters; `exec.js`/`courts.js` draws no longer clamp the reserve at 0); dead `||true` removed from `recentTitles` (`fiscal.js`, behaviour unchanged). Tests: `tests/sim-lane-fiscal.test.js`. Matched-seed tool: `tools/sim-matched.js`.
- Open: F-2 arrears carry no interest/rating cost; F-3 `genBill` reservoir loop ignores `recentTitles` exclusions (politics lane, ~14 federal / ~30 state repeated titles per home state in 80 quarters).
- Arrears consequences (2026-12-06): late-payment interest 12%/yr on unpaid bills, rating from (arrears + bonds)/revenue, GO bond recovery with market closure, budget card shows rating and bond service (`economy.js stFin/stCredit`, `econui.js`). Optional state fields `bd/by/arq/cg`; no save bump. Fed chair reappointment (`macro.js`, `n.fsd`, `G.fed.tm`). See docs/research/sim-fiscal-fed-review.md sections 5-6.
- War powers (2026-12-06): deployments open a 60-day clock, quarterly upkeep through the federal ledger, an authorization vote by individual members (beliefs, party, crisis), oversight and bounded funding trims when unauthorized; AI Presidents ask only when the count is there (`foreign.js` `wpVote/wpAuthorize/wpStep`, `docs/research/war-powers.md`). Optional story fields `dq/wp/wpd/vote/def`; no save bump.
- Fed Senate consent (2026-12-06): reappointment and replacement now go to a real 100-member Senate roll call (party, nominee extremity, per-senator hash); a held floor leaves the sitting chair as chair pro tempore (<=3 quarters); no rnd() use; see docs/research/sim-fiscal-fed-review.md section 7. Simulation lane browser check: `node tools/sim-ui-check.js`.
- Macro transmission (2026-12-06): `OKUNK` 2.2 -> 6 in econ.js so the national output gap reaches state labor markets at Okun-law strength (impulse response: unemployment peak +0.4 -> +1.56 per 4-point gap; real GDP trough -0.6% -> -2.6%); growth sd 0.6 -> 0.97, unemployment max 7.0 -> 9.8%. m14 counterfactual test now asserts drug prisoners (the law's own effect). Recession label now follows measured output and unemployment (`natRec`: 24% of quarters, 7.9 episodes per 40 years; U.S. 14%, 6.4). Open F-6: inflation never exceeds 3.7% (no stagflation). `node tools/sim-macro-irf.js` reproduces the measurement.

## Political intelligence integration onto alpha (2026-12-06)

- Current alpha had none of the electoral-competition fixes: `recruitSeat`, `willRun`, `natTide` and `incHold` were missing
  from `src/contest.js`, so a first-time candidate was still placed against whichever seat had the nearest lean. Ported the
  electoral subset onto alpha (contest/campaign/candidacy/career) without the later legislative work; `mdVuln` already
  existed there.
- Same audit command on both trees: citizen strategies went from 5/12 and 4/15 elections (0 laws) to 10/12 and 11/14 (8
  laws), with a State House seat on every strategist seed. The browser career on seed 12 now wins in 2030, is re-elected in
  2032, loses the 2034 midterm and wins again in 2036, where alpha lost five straight races.
- The shifted election sequence exposed BL-004 on alpha: a first-chamber floor amendment left the filed text unchanged, so a
  second-chamber twin survived the companion rule. `afterPass` now compares the incoming bill's filing text as well.
  Alpha suite 865 pass, 0 fail.

- Integration defects QA-fde3cf / QA-59ac08 (2026-12-06, #113 head 1fb4e13; `docs/research/seat-and-bill-integrity.md`): the player's contested seat holder can no longer be moved up/appointed before the count (`contested()` in campaign.js, used by `nominee`/`mdChallenger`/`mdSucceed`); `applyContest` resolves the seat's current occupant (`seatNow`); `intro()` uses `liveTwin` like every other filing path; `mergeTwins` also consolidates the player's identical bills (the player's bill is never set aside for another sponsor's). Tests: `tests/seat-integrity.test.js and tests/bill-integrity.test.js`.

## Gameplay correction sprint (Claude 1, 2026-12-06/07) — see `docs/research/npc-electoral-calibration.md`, `docs/research/macro-shocks-calibration.md`
- Merged `chatgpt/integration-gate` (#113) into this branch: one copy each of the already ported repairs (bf6263c, e3b3a1a, f96da5f1); conflicts only in `story.js` (comment) and this file.
- QA-9720bf: `provNear` (sim.js) — provisions that differ only by amounts within 1% are the same measure; `liveTwin`, `mergeTwins` and the companion rule use it. Not adopted: two-significant-digit rounding (bucket boundaries, merges up to 5% at four digits). Matched careers: 5 near-twin pairs and 1 same-title law pair before, 0 and 0 after. `leg.credit` now counts credit per enacted bill.
- Senate reconciliation needs a budget provision in the bill as filed (a grant added to win cloture turned a defense bill into a grant-only law; found by `cloture-negotiation.test.js` on the merged tree).
- NPC chamber elections: local noise 1.6 -> 3.0 (incumbent defeats 1.8/1.6% -> 3.3/3.4% against 3.9% real); macro: supply-shock pass-through and demand-shock sd recalibrated (inflation response to an energy spike +0.2 -> +1.3 points; falling-output quarters 7% -> 11%).
- Primary defeats name the measured terms that separated the player from the winner.
- Known/observations: the automatic six-quarter call-up (`b.cal>=6&&all>=.6`) was removed outside the U.S. House by the discharge-petition change; bots that file and never press a bill now enact nothing (0 of 66 on four matched careers; 25 of 62 with the call-up). `tests/autosave.test.js` "IndexedDB load does not read an older slot" fails on `chatgpt/integration-gate` itself (`SB.store.forget` missing in the test's store stub). The QA climber strategy never switches races because it only climbs when no campaign is open, and the game opens the seat campaign every cycle (QA-1ed701 is a harness artifact: with the switch the same seeds reach Governor, Senate and President in 20 years on CA).

## Workspace reconstruction batch 1: Executive and Press (Freebuff, 2026-12-08)

Goal: the seven institutional workspaces the owner named (Press, Nation, Executive, Courts, Justice, Economy, Energy)
each open with one header and put the player's actual work on the first screen. Batch 1 covers Executive and Press.
Nothing about the simulation changed; only presentation, and the probes that measure it.

- **Executive.** The tab drew the banner's painted scene, then the same scene again as a 150 px `xhero`, then a
  four-card "Administration priorities" brief that restated the same counts. At 1440x900 the first decision or
  cabinet row sat below the window. Both duplicate headers are gone. In their place is one `admin-strip`: the room and
  quarter, remaining schedule slots, and five live counts — decisions waiting, bills awaiting signature, acting
  department heads, orders in force, cases before the courts — each a key that moves the player to the panel that
  explains it (`revealWorkspaceSection`, or the Courts tab). The first panel now begins at 546 px on a 900 px window
  instead of below the fold. The counts are read from the same state the panels render, so the strip cannot claim a
  decision the Decisions panel does not list (the first draft did exactly that by folding signature bills into the
  decision count; that was caught and split).
- **Press.** The Capitol wire was one wrapped line of coloured fragments, and the lead column reprinted its first four
  items as a "Capitol notebook", so a single screen reported the same filing twice. The wire is now a labelled feed
  (kind on a tag, copy on its own line, 3 columns at desktop widths) and the notebook is gone. `G.buzz` text and kind
  labels are escaped.
- **Verification.** `tests/workspace-executive-press.test.js` (7 tests): the screen paints one scene and one strip, the
  five counts equal the state's own counts, a new bill moves the signature count and appears in the linked panel, a
  player-typed title stays escaped, the wire has one row per filing and no notebook, a quiet quarter says so, and wire
  copy/labels are escaped. Browser capture `node tools/qa/screen-shots.js --tag=u1-after --only=Executive,News` at
  1440/1920/2560: Executive has no overflow, no low-contrast text, no weak control affordance and one reported
  "obscured" control at 1920 (`Sign (1 slot)`), which is the probe's known false positive — the app frame scrolls the
  content column, not the document, so the probe's "the page cannot scroll" test is always true now. The strip's four
  jumps were driven in Chromium and land just below the sticky ribbon; the Courts key switches tab. `node tools/audit-m16.js`
  reports no errors, defects or overflow.

## Workspace reconstruction batch 2: Courts and Justice (Freebuff, 2026-12-08)

- **Justice.** The six-measure row mixed units and states: five numbers and a text value, `keeping up` / `backlogged`,
  where a rate belongs. It now reads `Convictions 65%` with `of cases filed end in conviction · courts keeping up`
  underneath, so the row scans as one row of measures and the court's condition is still said in words. `tests/workspace-executive-press.test.js`
  asserts every value on that row is a number (the test fails on the old `keeping up` value).
- **Courts.** The bench summary sentence repeated the three counts printed immediately below it in the philosophy
  bands ("4 left of center, 1 swing, 4 right"). It now states only the bench's balance, or the vacancy and the resulting
  balance, and leaves the counting to the bands that show it. Same test file asserts the summary carries no digits.
- Capture `node tools/qa/screen-shots.js --tag=u2-after --only=Justice,Courts`: 0 defects at 1440/1920/2560 (no overflow,
  no low-contrast text, no weak affordance, no obscured control).

Remaining in this assignment, in order: Nation (the state panel's numeric wall and the metric keys clipped at the fold),
Economy (the "Change: 0" series figures), Energy (four pipeline entries that read as one entry copied four times),
then the second pass over all seven for typography and institutional identity.

## Production graphics batch 3: Nation, Economy, Energy, and a second pass over all seven (Freebuff, 2026-12-09)

- **Nation.** Rebuilt as one report: a full-width card of the six measure keys (each a selectable trend source), the map
  on the left, and the trend, the state record, the budget and the national conditions on the right. The model's
  arithmetic moved behind `<details>`; the keys are above the fold at 1440. `vO()`.
- **Economy.** The "one year of change" panel now leads with the change in points and keeps the level as context, and a
  flat series says "Unchanged this quarter" instead of "Change: +0" (`src/art.js`, `nationalYearH`).
- **Energy.** The pipeline panel states its count and total capacity in the heading, gives each project a status pill and
  its own facts, and explains the group once ("Why these are being built") instead of repeating the same paragraph per
  project (`src/energyui.js`, `src/ui3.css`).
- **Justice.** The briefing interprets the row (two-year direction, perceived safety, what crowding and delay mean) rather
  than restating the six numbers (`jxBrief`).
- **Second pass.** Report banners now name the scope of each report instead of repeating its title ("Generation, capacity
  and bills", "Nomination, docket and precedent"); the Courts bench states its lean once (in the bands' heading) instead of
  in a paragraph and a heading, and requests its portraits eagerly so the first frame is not empty; the screenshot harness
  waits for image decode before capturing, so a mid-decode frame is no longer recorded as an art defect.
- **Tests.** `tests/workspace-executive-press.test.js` (16 tests) covers the Executive strip, the Press wire, the Justice
  measure row, the Courts summary, Nation's order and disclosures, Economy's change panel, Energy's single rationale and
  the chart's wording. Full suite 1325 tests, exit 0.
- **QA probe corrected, not weakened.** `tools/qa/visual/obscured.js` decides whether a control under the fixed action bar
  can still be reached: an ancestor that scrolls (including the document) means it can. It now tests overlap with the bar's
  whole box rather than only its top edge, which is why an Executive control that straddled the bar was reported. The rule
  has a `--selftest` with four fixtures, including a control that must still be found. `node tools/qa/screen-shots.js`
  reports 0 defects over 45 captures at 1440/1920/2560.
- **Art Director reconciled.** The studio, catalog, capture, candidates, preference and criteria tools from
  `freebuff/art-director-reconciled` are now on this branch with their 31 tests passing; `tools/qa/art-director/session.js`
  builds one blinded session from real renders (seven workspaces × six candidate directions = 42 comparisons, seed 7,
  0 page errors), and `scripts/windows/art-director.ps1` runs the whole loop (`-Action check|session|prototypes|open|import|review`, with `-Pack session|executive` choosing between the stylesheet session and the Executive structural pack).
- **Whole-catalog neural examination.** `tools/qa/art-director/catalog-neural.py` encodes all 532 active assets with
  DINOv2-small on CPU, offline, using the owner's existing weights: 500 portraits, 18 work-in-progress portraits and 14
  scenes, 100% coverage, 0 duplicate pairs, 8 outliers reported for a human look (the five portrait outliers share a pale
  studio backdrop or casual attire; the scene outlier is the industrial `power-grid` composition). Report:
  `qa-report/art-director/catalog-neural/report.json`. Advisory only: distance measures consistency, not quality.

### Studio recovery and verification (2026-12-09, same branch)

The reconciled studio worked as a page but its session was unusable, and the recovery found three defects that the
first build had hidden:

- **Every screen wrote to the same render filenames.** `session.js` rendered each workspace into one directory, so the
  last screen overwrote all 42 images and every comparison in the studio showed the same picture. Renders are now
  written per screen (`renders/<tab>/base.png`), the session is rebuilt from scratch each run, and no sheet is shared.
- **The export named the page's copy, not the importer's path.** A saved `verdicts.json` carried `assets/pNNN-a.png`,
  which the importer resolves against the repository root and rejected as missing — the owner's answers would have been
  lost. The page keeps its page-relative name for display; the export now carries the repository-relative path of the
  copy that was actually shown, and `tests/art-director-studio.test.js` builds a session, exports it and imports the
  verdict back (`imported 42, verified 42`).
- **The candidate description was embedded in the page.** `note` travelled in the page data even though it was never
  drawn; the source answered the question the owner was being asked. It now stays in `studio.json` only, with a test.

The candidate sets were also rebuilt. The Press workspace has no report cards, so the card directions did nothing there
and produced byte-identical pairs; Press now has its own six directions (`variants/News/`) and the other screens keep
`variants/common/`. Measured change per pair at 1440 (share of pixels differing): density 9.3–17.1%, typography 0.2–9.6%,
accents 2.1–4.6%; no pair is identical and no two decisions share an image pair.

Verification of the owner's loop, end to end: the page shows 42 comparisons, leaks no variant name or direction, makes
**no external network request** (85 requests, all `file://`), exports 42 decisions, and `review.js --import` records
`42 imported, 42 verified, 0 voided, 0 excluded`, after which `--train` writes a model. The synthetic verdicts used for
that check were removed afterwards, so the evidence file still contains only real owner data.

**Launcher.** `scripts/windows/art-director.ps1 -Action check|session|open|import|review` and a double-clickable
`scripts/windows/art-director.cmd`. The machine's policy is unset (= Restricted), so a `.ps1` is refused outright
(`running scripts is disabled on this system`); `npm` is also blocked because it resolves to `npm.ps1`, so the launcher
calls `npm.cmd` and the `.cmd` wrapper passes `-ExecutionPolicy Bypass` for this one script. `check`, `session` and
`open` were run on this PC through the wrapper.

**DINOv3.** The catalog examination now takes `--model` and `--out`; `facebook/dinov3-vits16` encoded the same 532
assets (32–37 s) with 0 duplicates. The two encoders agree on four outliers (`cast251e`, `cast105a`, `cast220a`,
`power-grid`), which is the strongest evidence available that those five-ish files are visually atypical rather than an
artifact of one encoder. Reports: `qa-report/art-director/catalog-neural{,-dinov3}/report.json`.

## Executive: three structural directions and a first comparison pack (Freebuff, 2026-12-09)

The owner's first studio session found the candidates too similar, and that was right: font, density and accent overlays
change a screen's finish, not its information architecture. The Executive workspace now has three *functional* directions,
each a working screen rendered from the same presidency (OH/D/21, six quarters) with the same approved portraits:

| Direction | First thing on the screen | Structure | Where the machinery lives |
|---|---|---|---|
| A Situation board | the decision that is due | 7 measured column positions, 26 blocks | cabinet grid, then program, budget desk, order desk; a rail of authority, money, litigation |
| B Briefing book | "State of the administration" | one measure, 11 blocks, 1 column | numbered sections I–V, memos with a recommendation, roster table, annex |
| C Operations console | six gauges | 2 columns, 6 panels | occupancy rings, decision queue, directive queue, budget waterfall |

**Distinctness is measured, not asserted.** The pack builder repeats the shipped screen to establish a capture noise
floor (0.00% on a still page), then measures each candidate: A 57.96%, B 66.37%, C 62.24% of pixels differ from the shipped
screen, and 60.8–64.8% between directions. Structure differs too: 540/2/1 nodes/blocks/columns shipped versus 310/26/7,
283/11/1 and 269/6/2. The rule that decides this lives in `tools/qa/art-director/pack-rules.js` with six tests: a no-op, a
near-noise change, or a restyle that keeps the same parts in the same order in the same column count is rejected before
the owner is asked. `tests/executive-prototypes.test.js` fails if that rule stops rejecting the last round's kind of
candidate.

**Accessibility and function.** Every direction: all controls have accessible names, every image has alt text, no
undefined handler, no text below WCAG AA contrast, 24–29 focusable controls. Each direction's own budget control was
clicked in a real page and moved the real model (`G.ex.bud.req.edu` 0 → 1 → 2 → 3 across A, B, C), so the candidates are
screens rather than pictures. The pack page itself: 6 comparisons, no variant label or direction in the text, 0 missing or
altered copies, 0 external network requests, 0 page errors.

Run it: `scripts/windows/art-director.cmd -Action prototypes` (the launcher runs both checks and refuses to hand over a
pack that fails them). Pack: `qa-report/art-director/pack-executive/index.html`. Nothing in `src/` changed; the shipped
Executive screen, saves and artwork are untouched.
## Executive gallery: nine directions, chosen instead of judged (Freebuff, 2026-12-09)

The owner's second verdict was that structural prototypes were right but that four images across six comparisons was not
enough exploration. The studio is gallery-first now: nine working directions are shown at once, at full size, in two
desktop resolutions, and the owner shortlists as many as they want instead of answering pair after pair.

**The six new directions** (A–C from the previous round stay in the gallery as earlier finalists):

| | Institution | Reading order | Structure (nodes / blocks / columns) |
|---|---|---|---|
| D | A front page — masthead, one lead story, cabinet standings, the quarter in numbers | editorial, most important first | 146 / 10 / 3 |
| E | The cabinet table — departments seated around the table, the selected one open in the middle | spatial, one department at a time | 203 / 10 / 2 |
| F | The building — a floor plan of rooms (Oval Office, Cabinet Room, Budget Office, Counsel, Roosevelt Room) | navigational, room by room | 193 / 10 / 3 |
| G | The ledger — a two-page institutional spread, the record on the left, the administration on the right | documentary, page by page | 189 / 13 / 4 |
| H | The calendar — a quarter axis with decisions due, orders running and cases filed, detail underneath | temporal | 244 / 8 / 3 |
| I | The desk — the painted Oval Office and four objects on the desk that open the administration | diegetic, object by object | 89 / 6 / 2 |
| | The build as it ships (for reference) | | 540 / 2 / 1 |

**Measured, not asserted.** Every direction is rendered from the same presidency (OH/D/21, six quarters, same approved
portraits and scenes) at 1440×900 and 1920×900, full page. A repeated capture of the shipped screen sets the noise floor
(0.5%); the directions differ from it by 66.7–73.4% of pixels at 1440 and 69.8–77.4% at 1920, and from each other by at
least 28.7%. All nine: no control without an accessible name, no image without alt text, no undefined handler, no text
below WCAG AA, no sideways scroll, at least twelve keyboard-reachable controls — and each design's own budget control was
clicked in a real page and moved the real model (`G.ex.bud.req.edu` 0 → 1 in every direction).

**Gallery behaviour, verified as the owner would use it.** `verify-gallery.js` stars two designs, opens one full size,
switches to its 1920 render, records a component note, compares the finalists, finishes and exports. The page shows nine
designs, leaks no direction or build identity, loads every copied image, makes no external request and raises no page
error; the exported file is then read back through the importer: two favourites recorded as an unranked set, one explicit
finalist choice recorded as one hash-bound pair, no invented pairs, no errors.

**Immutable versions.** `gallery.js` writes `qa-report/art-director/packs/executive/vN` and refuses to reuse a version;
the previous pair pack is preserved at `v1` with its screenshots, manifests and page. `prototype-pack.js` was retired
because it deleted its output directory before rebuilding.

**Launcher.** `scripts/windows/art-director.cmd -Action gallery` builds a new version and runs both checks before handing
it over; `-Action open -Pack executive` opens the newest version, `-Pack executive-v1` the preserved pair pack, and
`-Action import -Verdicts "<file>"` records `gallery-verdicts.json`. Courts and Justice directions can be photographed by
the same builder without editing it: `--screen=Courts --tab=Courts --proto=<file> --css=<file>`.

## Cross-workspace review, second pass: the confirmed chart defect and composition (Freebuff, 2026-12-09)

The independent first-pass review of the five workspaces (commit `71a9640f`) found one confirmed semantic defect and five
composition problems, and asked for corrections plus new evidence rather than another gallery. Implemented:

**The defect.** `vO()` in `src/ui.js` drew all six home-measure sparklines from `kk[3]` (the history index of the
*selected* measure), so the tiles were six copies of one series. Each tile now reads its own index (`k[3]`) through
`hSeries()` (finite values only) and `sparkOf()` (nothing is drawn when a measure has no history). A regression test
compares every rendered polyline with the recorded series, not merely that the six differ.

**Map and trend now agree.** The six measure keys set `kp` and `MET` together (`pickMeasure`); the atlas selector sets
the map and, for measures the home trend records, the key too (`pickMap`). Average pay, population and the rainy-day fund
joined the atlas so all six keys are real map measures; hardship, migration, mood and lean stay atlas-only, and a ruled
line under the keys says so when the two controls diverge. `metTxt` gives every metric one format, so a reserve in debt
prints as dollars, never a raw number.

**Composition.**
- Executive: `rpMastH` now honours `compact` (letterhead ~150 px, not 238). A bill awaiting signature is the first row
  of the ledger with the real `setAct('x<id>',1/0)` Sign and Veto controls, ahead of any inbox item; the cabinet
  portrait wall follows inside the first viewport. The empty state is one ruled line, suppressed while a signature is
  pending, and the desk count includes signatures.
- Nation: a shallower measure rail; the atlas and its legend share one plate (map left, key beside it) with no second
  caption, so both are in the first view.
- Economy: the report opens on Figure 1 beside the briefing, then the measure band with each measure's twelve-month
  change in its own sub-line, then the year strip joined to that band instead of framed as another panel.
- Energy: capacity (nameplate, GW) and dispatch (actual generation, TWh a year) stand side by side as labelled
  operations; the pipeline is grouped by source and status with one aggregate line and one row per project, each with
  its due quarter; the briefing aggregates sources ("4 projects … gas (3.3 GW)") instead of repeating one.
- Press: one masthead. The painted newsroom sits behind the paper's name, the issue line, the tagline and the edition
  switch (with Poll Watch); the gallery plate, the generic tab row and the duplicate date are gone.

**Evidence is bound to the revision.** `tools/qa/visual/workspaces.js` is now tracked (it was untracked, which is why the
path 404'd at `71a9640f`). It writes into `QA/screenshots/visual-preview/`, records the git revision and dirty flag, a
digest of the saved game, each capture's exact dimensions and SHA-256, a full-scroll plate and two alternate views
(Texas with a hardship map; the same career in the governor's office with a new president in Washington). The page shows
a before/after pair per screen from the set published at `71a9640f`. Measured on this revision: 17 captures, 5 screens,
0 page errors, 0 external requests, no missing art, no sideways scroll, 27 images in the page and none broken.

**Checks:** `npm test` 1349/1349; `node tools/audit-m16.js` no defects, no overflow; `tests/visual-review-2.test.js` (6
new tests) and `tests/workspace-executive-press.test.js` 16/16 (the masthead assertion accepts the compact variant).

**Open:** the reviewer's recheck before anything goes to the owner; Courts/Justice remain Freebuff 2's lane; sub-1100 px
layouts are unchanged and out of desktop scope; the painted State masthead is now a narrow band.
