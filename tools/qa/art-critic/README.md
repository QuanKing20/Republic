# Independent art-critic and screening pilot (Lane 2)

This is a separate pilot. It does not modify `gallery.js`, `studio.js`, `review.js` or `preference.js`, and it does not
read or write Lane 1's feedback-learning files. It produces its own evidence under `qa-report/art-critic/`.

## What it does

Two decisions are kept apart on purpose.

1. **Functional hard gates** are objective and blocking: horizontal overflow, content clipped by a fixed box, a visible
   image that fails to decode, body contrast below 4.5:1, a workspace with almost no readable content, every decision
   exposing all of its options, and every control reachable. A failure rejects the candidate before the owner sees it.
2. **Artistic criteria** are advisory: hierarchy, focal competition, block repetition, generic-dashboard structure,
   text density, component variety, surface material, column balance, duplicated art and a declared reading-size
   floor. Two failures reject; one asks for a revision; too little evidence abstains. Every finding names its
   measurement, the threshold it crossed and one concrete action.

Each finding has one status: `pass`, `fail`, `abstain` (evidence missing), `invalid` (malformed evidence), or
`not-applicable` (the workspace has none of that gate's subject, declared explicitly). Acceptance needs every
**applicable** hard gate measured and passing. A missing or invalid hard gate blocks acceptance, but a confirmed
hard or artistic failure is still reported and keeps its priority. There is no synthetic N/A to protect a headline
result; the negative tests cover missing actions, missing reach, both missing, zero, invalid and malformed rows,
and an explicitly non-decision workspace.

`screening` and acceptance are separate. `screen()` gives an early `fail` / `review` / `clear` opinion and never
approves a design. `evaluate()` returns a combined screening decision (`accept` / `revise` / `reject` / `abstain`),
plus a separate `functionalEligibility` (`eligible` / `rejected` / `blocked`) and `aestheticReview` (`pass` / `fail` /
`unmeasured`). A functional screen can be aesthetically rejected without becoming functionally ineligible. Neither
result is an owner preference. The old `acceptance` object now reports functional eligibility only.

## Files

- `rubric.js` - pure rubric. Hard gates and artistic criteria; no model calls.
- `dom-evidence.js` - Playwright capture of real screens at 1440x900, five controlled defects and their repairs.
- `dino_embed.py` - DINOv2-small and DINOv3-vits16 embeddings from the local Hugging Face cache. Similarity and
  near-duplicate checks only; DINO never sets a quality verdict.
- `qwen_vision.js` - sequential local Qwen3-VL (Ollama) comparisons in both orders and identical controls.
- `compare.js` - strict answer parsing, identity mapping and reversal summary.
- `calibrate.js` - benchmark JSON: split metrics, per-defect locations, repairs, Qwen and DINO summaries.
- `report.js` - the Markdown receipt.
- `candidate-j-evidence.js` - captures the real Executive Candidate J (ART-EVOLVE-DEC9) and one calibrated repair,
  then records its decision structure, type scale, materials, columns and duplicated art.
- `candidate-k-evidence.js` - independent capture of direction K (`baf7cad`), including the post-decision state.
- `candidate-l-evidence.js` - independent capture of Lane 1 direction L (`19174101`), with queue, keyboard, jump,
  scroll, handler and budget checks in addition to the frozen-rubric measures.
- `decision-audit.js` - pure model-versus-rendered decision audit and per-control reach summary.
- `layout-audit.js` - pure editorial/dashboard fingerprint; a newspaper article is not a dashboard card.
- `validity-controls.js` - negative control: the News shell with a generic card grid must still be rejected.
- `heldout-office.js` - the held-out Office capture and blind findings.
- `comparison-group.js` - pure comparison-group integrity (relation taxonomy, group outcome, revision and leakage
  rules from PR #188 plus design and shared-view independence), relation answer parsing and threshold margins.
- `heldout-batch.js` - held-out comparison batches: captures each group, judges every view, compares the same pair in
  both orders with two prompts, and writes the JSON and Markdown receipt.
- `heldout-specs.js` - the batch specifications (captures, groups, expectations) and the prompt texts under test, with
  the rubric limits the measured diff applies.
- `approach-compare.js` - replays the recorded answers under several evaluation approaches, including a deterministic
  relation gate and a measured-diff plan; no new model call.
- `prompt-lab.js` - ranks the prompt variants per model on the development pairs; read-only.
- `verdict-audit.js` - orders accepted and rejected screens by their distance to the nearest limit, to find likely
  false approvals and false rejections without moving a threshold.
- `legislature-acceptance.js` - independent acceptance of the two Legislature candidates at an exact revision: own
  fixtures, own measurements, real pointer and keyboard events, authorization, progression, first-screen offsets and a
  save round trip.
- `executive-acceptance.js` - independent review of the integrated Executive preview: own fixtures for President,
  Governor and observer, painted-background contrast from the screenshot's pixels, real pointer and keyboard events,
  fail-safe probes on the opt-in switch, and save/quarter equivalence with the shipped pen.
- `prototype/` - the exact Candidate J CSS and JS used by that capture, with digests in `evidence/candidate-j.json`.
- `tests/art-critic.test.js` - rubric, gate statuses, acceptance/screening split, measured type scale, decision truth,
  abstention and reversal logic (32 tests). `tests/decision-audit.test.js` adds 13 omitted/stale/label/context/reach
  and scope-required tests; `tests/layout-audit.test.js` adds 7 editorial/dashboard and repeated-article-grid tests.
  The separate
  `tests/art-director-criteria.test.js` has 8 tests, including the repaired 11-step typography regression fixture
  from PR #186; run it in a full checkout because the sparse Art Critic worktree omits `tools/qa/visual/png.js`.

## Run

```bash
NODE_PATH=<playwright node_modules> node tools/qa/art-critic/dom-evidence.js
<python with torch/transformers> tools/qa/art-critic/dino_embed.py
node tools/qa/art-critic/qwen_vision.js
node tools/qa/art-critic/calibrate.js
node tools/qa/art-critic/report.js
node tools/qa/art-critic/candidate-j-evidence.js --game=<game root> --publish
node tools/qa/art-critic/candidate-k-evidence.js --game=<K worktree> --publish
node tools/qa/art-critic/candidate-l-evidence.js --game=<L worktree> --publish
node --test tests/art-director-criteria.test.js   # full checkout only
NODE_PATH=<playwright node_modules> node tools/qa/art-critic/heldout-office.js
NODE_PATH=<playwright node_modules> node tools/qa/art-critic/validity-controls.js
node --test tests/art-critic.test.js tests/decision-audit.test.js tests/layout-audit.test.js
NODE_PATH=<playwright node_modules> node tools/qa/art-critic/heldout-batch.js   # add --qwen=0 for screening only
node tools/qa/art-critic/approach-compare.js --batch=2
node tools/qa/art-critic/prompt-lab.js
node tools/qa/art-critic/verdict-audit.js
node --test tests/art-critic-groups.test.js
```

Local models used: `facebook/dinov2-small`, `facebook/dinov3-vits16-pretrain-lvd1689m` (HF cache, CUDA),
`qwen3-vl:4b-instruct` (Ollama, sequential). No image or prompt leaves the machine.

## Save integrity: a saved game keeps its district (PR #191, 2026-12-10)

`511fb2d2` stops a load from re-deriving the player's constituency (BL-047). I tested it with my own scenarios, not the
author's: `tools/qa/save-review/district-save-review.js` loads the checkout under test through **its own**
`tests/harness.js`, so the files measured are the revision's, and builds eight fixtures (President, Governor by both
promotion paths, U.S. House, state Senate, U.S. Senate, state legislator, private citizen) in OH, TX, NE, CA and PA.

| gate | `511fb2d2` (fix) | `a8cf33f5` (before) |
|---|---|---|
| record: save → load → save byte identical, district untouched (8 fixtures) | 24/24 | 20/24 |
| legacy saves: no level, no statewide flag, no district, no `dst0`, stale level, version 10 and 9 | 49/49 | 44/49 |
| random numbers: no draw at load or at the next-quarter reconcile; same draw sequence and same state 12 quarters later | 8/8 | 2/8 |
| office transitions: House, Senate, U.S. Senate, governor, president, back, out, each with a save taken before any quarter | 42/42 | 42/42 |
| district identity: level, name, lean, statewide flag, and a returning legislator's exact district | 3/3 | 3/3 |
| one reload then a real career (22–34 quarters, 4 states) | 4/4 | 4/4 |
| real page: governor save → reload the page → load → save | identical, 0 errors | differs (99 chars, «Maple Heights» → «all of Ohio») |

The before/after columns are the negative control: the same runner, the same fixtures, on the revision before the fix.
It reproduces the defect exactly (district rewritten on load, then every later random draw shifted, so the world forks at
the first quarter), and the fix closes it.

Legacy saves were edited in **every copy** of the player, because JSON writes the player once per place they appear; a
save with the district removed from `G.me` only is not a save the game could have written.

**Pre-existing finding, not this PR.** A career reloaded every four quarters can diverge from the one played straight
through in bookkeeping on an executive nominee (`G.ex.nom…out/now/car`). It appears identically on `a8cf33f5`, never
touches the district, the draw sequence or the world numbers, and the single-reload career (the realistic case) is
identical in all four states. It is reported in the receipt under `preExisting`.

**Combined candidate.** `freebuff/integration-exec-save` (PR #192, draft, not merged) merges `a8cf33f5` and `511fb2d2`
on `f933a28c`; the preview stays off by default (`ST.ex2 = 0`). On that tree: save review 130/130, real page identical,
the author's governor evidence re-measured (`rejects []`) and their tests 23/23, and the Executive acceptance unchanged
(16/16 captures, 12/12 interactions, 11/11 resilience, 3/3 roles, 0 contrast failures).

Receipts: `evidence/SAVE-REVIEW-511FB2D2.md`, `SAVE-REVIEW-NEGATIVE-A8CF33F5.md`, `SAVE-REVIEW-D68392F2.md` and their
JSON.
Run: `node tools/qa/save-review/district-save-review.js --app=<worktree> [--expect=fail]`, and
`node tools/qa/save-review/page-check.js --app=<worktree>` with `NODE_PATH` set to Playwright.

## Executive desk preview (PR #190, 2026-12-10)

Freebuff 1 put the accepted L2 Executive desk behind **Settings → Display → Executive desk (preview)** (`ST.ex2`,
default off). I reviewed the integrated interface at two revisions, both read from pristine worktrees: the first public
head `31eb04d3` and the fail-safe revision `a8cf33f5`. The author's `integration-optin.js` is not used.
`executive-acceptance.js` boots its own fixtures from the game's constructors (President seed 21 and 7, Governor seed
21, a state legislator observing, in one state), turns the preview on through the shipped settings switch by real
pointer in the game menu, measures with the critic's own rubric, samples the painted background behind every text run,
and attacks the switch.

| revision | captures | accept | functional fail | interactions | resilience | roles | equivalence | worst painted text | page errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `31eb04d3` | 16 (8 shipped, 8 preview) | 16/16 | 0 | 12/12 | 11/11 | 3/3 | sign, quarter, decision identical | 4.91:1 | 0 |
| `a8cf33f5` | 16 | 16/16 | 0 | 12/12 | 11/11 | 3/3 | identical | 4.91:1 | 0 |

**Painted-background contrast** was never measured before: the rubric skips a text run on a gradient or an image, and
the author's evidence says the painted band was not contrast-sampled. This runner makes the text transparent,
screenshots the whole page at 1440×900's width, and reads each run's real pixels. Once the glyph box is sampled rather
than the whole element (a button's border is not its background), both variants measure zero runs below their own AA
limit. The tightest text is the memo's 9px «Due in 2 quarters», 4.91:1 against its paper; the observer's smallest run
is 6.52:1.

**Production resilience.** The first revision caught a thrown desk and kept the shipped screen, but a refused desk
(no markup) left the preview's `--exl2-top` at 102px, and a failed desk could not be taken back off the page because
it drew straight into it. The fail-safe revision builds the markup off the page first, checks for the preview root,
and restores the shipped markup exactly for an empty build, a thrown build, half-drawn markup and a throw after the
swap; every path clears the flag and the offset, counts a restore and names the last failure. My probes confirm all
eleven cases on `a8cf33f5` and expose the two small gaps on `31eb04d3` (recorded as not-applicable or failed for that
revision, not as a design defect).

**Gameplay consequences.** Sign, veto, budget step and submit, an executive order, a decision, a queue jump, a cabinet
profile and the courts link all act on the model by real pointer; a decision is also resolved with Tab and Enter (27
tabs, visible focus ring). Signing the same bill through the preview pen and the shipped pen leaves **byte-identical**
saves, and so does the quarter after it; a decision resolved through both screens is also byte-identical. Renders are
read-only, the save round-trips, and the setting is not in the save.

**Visual review (owner asked for meaningful refinement).** The direction holds: a decision is a cream document on a
dark desk, not a card. Recommendations, measured where possible: lift the first memo above the fold (it starts at
563px in an 829px pane, its options at 704px); keep one column for the memo above ~1600px (the Governor's two-up body
is 151px ≈ 22 characters a line against 532px ≈ 76 for the President); say «01 · On the desk» once; raise the 9px due
line (4.91:1); give the queue rail 12px; show a hierarchy in the option row; break the signature sheet's provisions
into lines; label the observer's standing note; and shorten the trip through a 6,987px page whose rail scrolls inside
itself.

Receipts: `evidence/EXECUTIVE-ACCEPTANCE-31EB04D3.md`, `EXECUTIVE-ACCEPTANCE-A8CF33F5.md` and their JSON, with every
capture, contrast sample, interaction, resilience probe, role and save comparison.
Run: `NODE_PATH=<playwright> node tools/qa/art-critic/executive-acceptance.js --app=<worktree> --revision=<sha>`.

## Legislature candidates M1 and M2 (PR #189, 2026-12-10)

Freebuff 1 published two Legislature directions at `1ebde832`: M1 «The Division Floor» and M2 «The Order Paper».
`legislature-acceptance.js` reads them from a pristine worktree at that revision and does not touch the author's files.
It boots eight fixtures of its own from the game's own constructors (three representative seeds including a mid-term
one, Senate, committee chair, U.S. House, U.S. Senate with a cloture vote, public gallery), mounts each candidate in the
shipped shell, measures with `dom-evidence.js` + `rubric.js`, and drives real mouse and keyboard events. A fixture that
cannot prove the state it claims is reported invalid instead of being scored as a design defect.

| candidate | captures | accept | revise | reject | functional fail | mean score |
| --- | --- | --- | --- | --- | --- | --- |
| M1 | 11 | 11 | 0 | 0 | 0 | 1 |
| M2 | 11 | 11 | 0 | 0 | 0 | 1 |

**16/16 interaction checks pass on both designs:** chamber tab by pointer, colour filter changed with ArrowDown+Enter,
the bill slip opened by clicking «Open», a Tab+Enter path into the same slip, the vote control, a committee seat
request, a caucus join, and a live negotiation rendered through the candidate. Both show the four-stage rail with a
committee bill on step 0 and a calendar bill on step 1, both strip member controls in the public gallery, and both
render read-only with a byte-identical save round trip.

The first screen is the one measured difference that matters: in the 829px scrolling pane at 1440×900, M1 starts
«Order of business» at 1014px — below the fold — and M2 at 338px. M1's pane holds 1873px of content against M2's 1334px;
M1's hemicycle is 526px tall starting at 483px, so its lowest seat rows fall below the first screen. M1's smallest type
is 9.5px, M2's 8.5px; body contrast is 9.45–10.02 on M1 and 8.21–10.80 on M2. The only criterion at its limit is focal
competition in the negotiation state (2 of 2 allowed, margin 0, both designs).

Recommendations are per candidate and not ranked. M1: own docket on the first screen, fit the hemicycle to the pane,
give the gallery state its own composition, tidy the section header, and place «Run the campaign» where it reads as a
control. M2: label and skin the two seat-preference selects (they render as two native whites with only «—»), raise the
8.5px furniture, tie the dark meeting panel to the paper sheet, move «Run the campaign» out of the stage rail, and
finish the orders column that ends at half the sheet. Verdict: M1 is the stronger chamber and M2 the stronger working
page; both are acceptable at `1ebde832` as they stand.

Receipts: `evidence/LEGISLATURE-ACCEPTANCE-1ebde832.md` and `legislature-acceptance-1ebde832.json` (fixtures, every
capture's measurements, 16 interaction receipts, authorization, progression, purity, hashes).

Run: `NODE_PATH=<playwright> node tools/qa/art-critic/legislature-acceptance.js --app=<worktree at 1ebde832>`.

## Held-out comparison batch 2 (2026-12-10)

Ten new groups, fifteen captures, Legislature and Press first: 3 Legislature defect groups, 1 Legislature repair, 1
Legislature width identity, 1 Energy generic defect, 1 Energy flat repair, 1 Economy focal defect, 1 Press focal repair,
1 Press focal defect, 1 cross-institution pair. Screening: **10/10 groups correct**, 8/8 holdout correct, zero-failure
bound 31.2% (illustrative). Decisions over the captures: 8 accept, 5 revise, 2 reject.

Two silent evidence defects were caught and fixed as rules, not by moving a threshold. A controlled mutation must now
prove its own failure mode: the News `repeat` variant had cloned cards a newspaper does not have, and the Press `clip`
variant squeezed a container whose clipping the detector does not read. Both captures were byte-identical in effect to a
clean screen. `mutationCheck()` marks such a group invalid, and both were replaced.

On the same ten pairs, both models were worse than on batch 1 and neither prompt variant helped: 4B plain 4/10, 4B with
the measured diff 2/10; 8B plain 2/10, 8B with the measured diff 2/10. No prompt made either model abstain on the
incomparable pair. With the deterministic relation gate, the same answers score 6/10 (4B plain) and 3/10 (8B plain) and
use 16 calls instead of 20. The measured-diff plan, which applies the rubric limits pairwise and uses no model, scores
**10/10 on both batches**.

Eight prompt variants across two models are recorded in `evidence/PROMPT-LAB.md`. The finding is stable: the limit is
not the wording but the model's binding of measured facts to a side, and a larger model did not fix it.

## Held-out comparison batch 1 (2026-12-10)

Ten groups in four families (defect, repair, identity, comparison) at revision `6416e537`, expectations written from
provenance, not from the critic's answer. Screening: **10/10 groups correct**, 7 holdout groups all correct; the
zero-failure 95% upper bound on the holdout failure rate is 34.8% and is illustrative, because five captures are shared
by several groups. Decisions over 14 captures: 8 accept, 3 revise, 3 reject, 0 abstain.

Local Qwen3-VL 4B on the same ten pairs, both orders: the frozen prompt met 6/10 (8 consistent, 4 policy violations,
62% first-position answers, 2327 ms per call); the relation-aware prompt met 5/10 (7 consistent, 2 violations, 44%,
2120 ms). Naming the comparison first made the model refuse an inappropriate comparison more often, but did not raise
its accuracy. A deterministic relation gate spends 14 calls instead of 20 and keeps 6/10 with the plain prompt. The
rubric decides from DOM evidence; no vision answer sets a group outcome.

Batch 0 found a no-op mutation: the News `repeat` variant cloned `.c` cards where a newspaper has none, so the capture
was byte-identical to the clean screen and was accepted. The new no-change rule refuses that group; the mutation was
replaced. The false-verdict audit over 54 cases found 6 accepted screens within 10% of a limit and **0** thin
rejections: no evidence of a systematic false rejection.

## Measured result (2026-12-09)

- 27 captured cases: 6 clean screens, 10 controlled defects, 10 repaired versions, 1 no-evidence control.
- The first capture used `"Press"` as a tab key. The real key is `"News"`; `render()` silently fell back to Office, so
  the old "Press" clean case was a second Office shot. Corrected; the numbers below are recalibrated, not tuned.
- Defects accepted: **0/10** (false approval 0%). 4 rejected, 6 sent back for revision.
- Strong existing screens accepted: **6/6** (false rejection 0%). News is accepted after the newspaper semantics fix.
- Repairs accepted: **10/10**. The Courts focal repair is accepted after the scroll-position fix.
- Both changes are evidence corrections, not threshold changes. The News negative control (same shell, generic grid)
  is still **reject** with `generic`, `density` and `variety`. Details: `evidence/validity-dec9.md`.
- The 27-case run was made after the model-based decision, per-control reach and scoped full-text corrections.
- Abstention control with no DOM evidence: **abstain**.
- Qwen: 12/12 answered, 5/6 pairs consistent when the order reversed; the focal pair flipped (one run chose the
  defective screen). Identical controls tied 2/2. DOM-only defects were tied or called clean, as expected for a
  vision model that cannot read the DOM.
- DINO: both models loaded; 82 within-screen near-duplicates at 0.995 (defects often leave the first viewport
  unchanged), 2 cross-screen near-duplicates. Mean cross-screen cosine 0.786. Advisory only.

### Candidate J calibration (ART-EVOLVE-DEC9)

The producer supplied the real Executive direction J at `a7819c68`, with a request for independent judgement and a
known request: the earlier critic failed it on hierarchy. The cause was the adapter, not the pack: it counted all 13
resolved font sizes (9 to 34px) as 13 type steps. The body copy measures **13.5px**, so the pack has **6 visual steps**
and a **2.52x** heading-to-body ratio. On the measured base, hierarchy **passes**; the pack is rejected for its actual
defects instead.

| case | decision | failures |
| --- | --- | --- |
| Candidate J, 1440x900 | **reject** | actions, reach, surface, balance, duplicate-art, type-size |
| Candidate J, 1920x1080 | **reject** | actions, surface, duplicate-art, type-size |
| Repaired control, 1440x900 | **accept** | none; artistic score 1.00 |

The decisive functional finding is exact: the third matter has three options, but the screen renders one generic
`Decide` button whose handler calls `inboxAct(id, opts[0].id)`. It approves the environmental rule as drafted and
hides "Negotiate a milder version" and "Shelve it", plus the 217-character body. The 1440 view is not scrollable, so
"Open the budget desk" sits under the fixed 72px footer. The artistic findings are the 0.86 luminance jump from the
cream sheet to the dark shell with no framing edge, a 33% column gap (589px desk vs 397px cabinet), the president's
portrait twice (shell chip and masthead), and 13.5px body copy.

The repair applies only the critic's actions: all options with explicit labels and body, one visible portrait, a
contrasting paper edge, a 70px cabinet roster with its own record, 14px body copy, and a scrollable workspace clear
of the footer. It is a calibration control, not an owner-facing design and not an approval of J.

Full numbers and per-defect criticism: `qa-report/art-critic/benchmark.md` (copy in `tools/qa/art-critic/evidence/`).

## Held-out Office screen (blind)

The Office screen was not in the 27-case calibration. Thresholds and gate semantics were frozen before it was
captured, and the findings below were committed before any reviewer note for that screen was read.

| case | decision | acceptance | screening | measured art |
| --- | --- | --- | --- | --- |
| Office, 1440x900 | **accept** | eligible | clear | 6/6 pass; 4 not measured |
| Office, 1920x1080 | **accept** | eligible | clear | 6/6 pass; 4 not measured |

The seven decisions on the desk expose every option with its own label; 32 visible controls are reachable through the
scrolling shell (the five platform chips sit inside a closed `<details>` and are not visible controls, while the
summary is a visible control); all seven bodies, whys and titles pass the scoped full-text check; body contrast is
7.72:1 / 7.34:1; the type scale is 5 / 6 steps from a 13px measured body. The
surface, column-balance, duplicate-art and reading-floor criteria abstain because this screen supplies no such
evidence. That is recorded, not converted to N/A; acceptance only needs every applicable **hard** gate measured and
passing, plus at least three measured artistic criteria. Files: `evidence/heldout-office.json`, `.md` and two
screenshots. No tuning followed from this result.

## Direction K (ART-REFINE-DEC9)

Freebuff 1 published direction K at `baf7cadd`. The critic captured it independently at 1440x900, 1920x1080 and in the
post-decision state at 1440x900. The producer's report is not used as evidence.

| case | decision | acceptance | screening | failed criteria |
| --- | --- | --- | --- | --- |
| K, 1440x900, state A | **accept** | eligible | clear | none |
| K, 1920x1080, state A | **accept** | eligible | clear | none |
| K, 1440x900, state B | **accept** | eligible | clear | none |

All 3 expected decisions and 6 options render with exact model labels, body and reasons; no row is missing or stale.
The scoped full-text check passes for every title, body and why. The reach pass covers 17 controls in state A and 16
in state B, with 0 covered at maximum scroll. The measured body is
14px with 5 type steps; the sheet is framed (0.87 luminance jump but a visible edge); the document carries one
portrait; the empty-decision state has a populated budget ledger and department review. At 1440 the third matter
begins under the footer, but the shell scrolls and every control is reachable, so it is not a gate failure. This is a
prototype review, not an owner verdict and not production integration. Details: `evidence/candidate-k*.json/.md/.png`.

## Direction L (ART-MATERIAL-REVIEW-DEC9)

Lane 1 published L at `19174101`. I captured the real game at 1440x900 and 1920x1080 and the post-decision state at
1440x900 with `candidate-l-evidence.js`; the producer's report and screenshots were not used as evidence.

| case | decision | acceptance | screening | failed criteria |
| --- | --- | --- | --- | --- |
| L, 1440x900, state A | **accept** | eligible | clear | none |
| L, 1920x1080, state A | **accept** | eligible | clear | none |
| L, 1440x900, state B | **accept** | eligible | clear | none |

All three expected decisions and six options carry exact model labels, body and reasons. The 20 visible controls in
state A (16 in B) are reachable with 0 obscured. Focusing an option and pressing Enter resolved one decision. All
three queue links point at real memos and the first jump lands at 113px. The workspace scrolls to its true maximum;
at maximum scroll the fixed footer is at 829px and no option sits below it. A budget adjust step changes the request.
The measured body is 14px and the heading 40px; the raw sample has **7 visual type steps**, not the producer's 3, which
is still inside the frozen 3-9 limit. The dark board measures 0.005 luminance and the three paper memos 0.798, with
paper covering 23.4% of the 1440 viewport. `surface` and `column-balance` abstain on L because a full-page sheet and a
desk-ending rail are not its evidence model; the abstentions are recorded, not converted to passes.

The genuine visual result: L's material separation is stronger than K's. Reserving light paper for the decision
memos makes the decision the object on the desk, while K's all-cream sheet makes every region equally paper. The
**PRIORITY** stamp makes the first-due matter legible without implying an outcome. At 1440, however, the sticky rail
is a second internal scroll column (712px against a 1687px desk) and the cabinet is cut mid-list; the second queue
title also truncates. At 1920 the rail is 831px and does not scroll. The first viewport still cuts the second memo,
but the shell scrolls and every control is reachable. L is a credible alternative for a blind owner comparison, not
an automatic replacement for K; do not merge the prototype. Full criticism: `evidence/L-REVIEW-DEC9.md` and
`evidence/candidate-l.*`.

## Typography regression repair (PR #186)

PR #186 at `8ad42dc5` changes only `tests/art-director-criteria.test.js`: the old bad fixture counted eleven adjacent
raw sizes that the eye groups into one scale, so it did not test the failure it claimed. The repaired fixture uses
eleven genuinely separated steps `[8,10,12,15,18,22,27,33,40,49,60]`, asserts the measured `typeSteps` value is 11,
and keeps the near-size control non-failing. No production or scoring code changed. The focused test passes **8/8** in
a full checkout, and the exact-head CI (Regression shards 1-4, quick, inventory, test) passed before this fix was
incorporated.

## Validity corrections (ART-CRITIC-VALIDITY-DEC9)

- **News false rejection:** bare `<article>` columns were counted as dashboard cards and the component inventory
  ignored the paper's `article`/`aside` structure. `layout-audit.js` now excludes editorial tags from the grid test
  and counts content components. News: generic 1.00 -> 0.00, components 2 -> 4. No threshold moved.
- **Courts repair false rejection:** the repair screenshot and type sample were taken after a reach probe left the
  shell at maximum scroll. `resetScroll()` now runs before every screenshot and measure. The repaired page now shows
  its 36px heading and four type steps.
- **Reach false pass:** an ancestor hit no longer counts. The true centre is used, and `summary` is inventoried.
- **Decision text false pass:** the audit now checks the full title, body and why inside the decision row, not a
  60-character prefix against the whole page. The capture now passes `requireScopes: true`, so a missing scope cannot
  fall back to the whole page. Any non-empty title, body or why is required; short strings no longer bypass the check.
- **Article-grid blind spot:** an editorial `<article>` tag is still excluded, but a repeated article card class on a
  non-narrative page counts as a dashboard grid. A narrative page with repeated story classes stays editorial.
- **Separation:** functional eligibility and aesthetic preference are separate results; see above.

Full receipt, including negative controls and genuine visual criticism of News, Courts and K:
`evidence/validity-dec9.md`.

## Context-recovery companion

The reviewed #185 companion at `95dcb042` is installed in the local toolkit. The exact utility blob
(`62274eda...`) and SHA-256 are recorded in `evidence/continuity-install.md`; `tool.cjs` was unchanged. Its six fixture
tests pass at the pinned commit, and a lane 2 checkpoint saved in this worktree resumed from another directory with
the same root, branch and HEAD. The tool stores metadata only and has no lifecycle hook.

## Institutional pilot (INSTITUTIONAL-CRITIC-PILOT, 2026-12-10)

A family-aware review for Executive, Legislature, Courts and Press. Universal functional gates stay frozen and
blocking; institutional fit is a separate review of the workspace's own record. L `19174101` is the Executive
reference only; no other family has a reference, and no similarity score can set or change a decision.

- `institutional-rubric.js`: four declared profiles (`institution`, `brief`, `composition`, `avoid`). Fit needs two
own signals or one own signal plus own structure; a leading foreign signature is `inappropriate-reuse`. Generic
dashboard, repetition, composition and coherence are separate findings. Missing evidence abstains; a confirmed
family failure still rejects when a universal channel is missing.
- `institutional-capture.js`: real screens at 1440/1920, a generic dashboard per family, and L's published CSS and
markup injected into the other three families. Writes `qa-report/art-critic/institutional/`; `--publish` copies the
JSON, Markdown and captures to `evidence/`.
- `dino_institutional.py`: DINOv2 similarity on view crops. Evidence only; similarity does not separate institutions
  (within-family 0.806 against cross-family 0.8151), so it is never a verdict. DINOv3 did not load locally.
- `qwen_institutional.js` + `institutional-compare.js`: both orders, strict JSON, preserved abstention, an
  identical-image tie control and one output file per model (`--out=`).

Result: 8 real captures accept, 4 generic dashboards reject, 3 L lookalikes reject, 0 page errors. Qwen 4B keeps one
real reversal failure; 8B is 8/8 consistent. Full numbers, the eleven pending workspaces and the #187 review:
`evidence/institutional-benchmark.md` and `evidence/INSTITUTIONAL-REVIEW-DEC10.md`.

Run: `NODE_PATH=<playwright> node tools/qa/art-critic/institutional-capture.js --reference=<L worktree> --publish`,
then `node tools/qa/art-critic/qwen_institutional.js --out=qwen-institutional-8b.json` with `ART_CRITIC_QWEN`.
Tests: `node --test tests/institutional-rubric.test.js tests/institutional-compare.test.js` (14).

## Independent L2 acceptance and rubric hardening (INSTITUTIONAL-L2-INDEPENDENT-ACCEPTANCE, 2026-12-10)

- `l2-acceptance.js` measures the Executive L2 prototype read-only from `--game=<worktree>`: real pointer events at
the control centre, a decision resolved by Tab+Enter, three roles from three seeds, role authorization by model
delta at the correct government level, a save round trip after a quarter, and its own contrast/reach/overflow/
document-surface measures. `--label=` keeps one evidence set per revision.
- Both `d39c3960` and the latest receipt `8cb41169` pass: 15/15 handler families, 9/9 role-seed authorizations,
5/5 save round trips, 0 unreachable controls, 0 AA failures on solid surfaces (696 gradient/image samples skipped
and counted), 0 rejects. `src/` and `index.html` are identical between the two revisions.
- The rubric now reads structure from the DOM (cabinet/orders, roll call, docket/bench, edition), passes fit only on
structure or on 3+ signals with an own heading, counts foreign evidence only from headings and structure, requires
structure for composition, and needs all three channels for coherence. Acceptance requires a passing fit.
- Adversarial fixtures: a keyword-only page and a heading-only page no longer accept (the old module accepted the
keyword page); a legitimate sparse page abstains instead of failing; a court opinion that names the governor passes.
- Qwen on six genuinely held-out pairs: 8B and 4B each meet **1 of 6** expectations and never abstain on an
ill-posed pair. The earlier 8/8 did not generalise; no prompt tuning was done to hide it.
- DINOv3: the processor key is present; the installed `transformers 4.52.4` has no `dinov3_vit` architecture. A
processor shim changes the pixels (max difference 3.767), so the loader is guarded and DINOv2 stays the evidence.

Evidence: `evidence/L2-INDEPENDENT-ACCEPTANCE.md`, `INSTITUTIONAL-HARDENING.md`, `QWEN-HELDOUT.md`,
`DINOV3-DIAGNOSIS.md`, `READINESS-CRITERIA.md`, `l2/`, `qwen-heldout-*.json`.
Tests: `node --test tests/l2-acceptance-evidence.test.js tests/institutional-heldout.test.js`.

## Archive candidates (Lane 1 quality-diversity archive)

- `archive-capture.js` draws each archive direction with the producer's own prototype into `main.view` in a
  read-only checkout, then measures the DOM with the critic's own code. It injects **every** Executive prototype
  stylesheet: with `executive.css` alone, L, L2 and LO render unstyled and the critic measures markup nobody saw.
  Usage: `node tools/qa/art-critic/archive-capture.js --app=<checkout> --screen=Executive`.
- `archive-adapter.js` reads a stored pack (`pack.json` + `gallery-manifest.json`, or the older flat `structure.json`
  + `candidates.json`) and joins it to a capture. Stored producer fields are never a verdict: with no capture every
  direction abstains and the receipt names the measurements the archive must keep.
  Usage: `node tools/qa/art-critic/archive-adapter.js --pack=<dir> --captures=<capture.json>`.
- At Lane 1 `8cb41169`, 14 Executive directions: **13 accept, 1 revise, 0 reject, 0 abstain, 0 page errors**. The
  revise is G (15px headings over 13px body). L2 is accepted without a special case. Courts and Justice packs, which
  store no independent measurements, abstain 6 of 6 each.
- Three false verdicts were fixed while reviewing: unstyled L/L2/LO from a missing stylesheet, a translucent
  background read as the background (E rejected at 1.11:1), and a two-line clamp counted as a clipped panel (L2).
  After the fixes the 27-case benchmark is unchanged: 0 of 10 defects accepted, 6 of 6 strong screens, 10 of 10
  repairs.

Evidence: `evidence/ARCHIVE-CRITIQUE-DEC10.md`, `archive-executive.json`, `archive-executive.md`,
`archive-pack-courts.json`, `archive-pack-justice.json`, `executive-L2-1440.png`, `executive-G-1440.png`.
Tests: `node --test tests/art-critic-archive.test.js`.

## Honest limits

- The "strong" label means an existing catalog screen, not an owner approval. There is no owner preference in this
  pilot and no AI answer is stored as an owner label.
- The defects are controlled mutations, not real rejected submissions. The benchmark is small.
- The generic heuristic was corrected after inspecting the Courts screen. News and the Courts repair are now
  investigated, so they are no longer held-out cases. Office and K are the independent comparison captures. Do not
  claim generalisation to unseen families.
- Qwen3-VL 4B is advisory. It is not used in the hard gates and its flip is evidence that order matters. Qwen and
  DINO were not rerun after the validity capture corrections; their summaries are preserved from the prior run.
- Candidate J was captured on the local 2026-12-08 alpha package; the exact game files and prototype bytes are
  hashed in `evidence/candidate-j.json`. It is not a production integration and no owner verdict exists.
- The Office acceptance is the critic's own screening result on one real screen, not an owner approval and not a
  claim of generalisation to every family. Four artistic channels were not measured on it.
- Direction K is a prototype, not a production integration. The critic did not repeat the producer's click-dispatch
  or production-parity checks.
- The repair is a controlled mutation for calibration. It is not a proposed design and has no owner approval.
- Nothing here merges or changes the staging Art Director. Reconciliation is a separate decision.
- The institutional pilot covers 4 of 15 workspaces. Its generic and lookalike cases are constructed controls, and
  the L lookalike is static markup because the full L renderer fails on non-Executive state.

## Legislature polish (PR #193, 2026-12-11)

`b8009971` polishes the two accepted Legislature candidates. `legislature-polish-review.js` reviews it independently
of the author's `legislature-polish.js`: own fixtures in Pennsylvania (state House 203 seats, state Senate 50, U.S.
House 435, U.S. Senate 100, committee chair, public gallery, live meeting), own captures at 1440×900 and 1920×1080,
own pixel diff, and wrappers around `whip`, `rnd` and `saveText`.

| | before `1ebde832` | after `b8009971` |
| --- | --- | --- |
| 27 goals, recomputed | — | **26/27 met** |
| M1 order of business starts at (1440) | 1014px | 471px |
| M1 seating drawing ends at (1440) | 922px | 843px (14px below the 829px fold) |
| M2 orders column filled | 51% | 81% |
| M2 smallest type | 8.5px | 9.5px |
| clicked controls that act on the model | 14/18 | 18/18 |
| median render + mount, M1 / M2 | 37.2 / 40.3 ms | 38.0 / 34.8 ms (varies ±5 ms per run) |
| `whip()` calls per render | 1 | 6 (8–13 ms) |
| twelve quarters drawn = not drawn | yes | yes |
| M1↔M2 distinctness at 1440 | 63.2% | 62.9% |

The one goal that is not met is the M1 room at 1440 in a large chamber: the author's 752px comes from a 99-seat Ohio
fixture, and a 203- or 435-seat chamber ends 14px below the fold. Two rows are counted as met although they moved the
wrong way (M2's docket starts 16px lower). A President is offered «Draft a bill» on both designs while the page says
there is no seat.

**Save integrity of the base.** `b8009971` predates PR #191: my district save review on it reproduces the defect
(record 20/24, legacy 44/49, random numbers 2/8). Stack the polish on `511fb2d2` before any integration.

**Windows line endings.** On a checkout with `core.autocrlf=true`, `art-director-parity`, `-material` and `-refine`
fail four tests on unchanged files, because `directions.js` finds a block with `"\n  };\n"`. Fixed on
`freebuff/crlf-tooling` (`e3eea6bf`, PR #194, draft): read the prototype as LF. 28/28 pass in the same Windows
worktree; no production file is touched.

Receipts: `evidence/LEGISLATURE-POLISH-READINESS-B8009971.md`, `LEGISLATURE-POLISH-REVIEW-B8009971.md` and their JSON.
Run: `NODE_PATH=<playwright> node tools/qa/art-critic/legislature-polish-review.js --before=<base> --after=<head>`.
