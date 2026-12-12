# Continuation checkpoint

## SAVE-INTEGRITY-INDEPENDENT-REVIEW (2026-12-10, current)

- **PR #191 at `511fb2d2` accepted by my own gates.** Own fixtures (8) in 5 states, own harness loading each checkout's
  own `tests/harness.js`; neither the author's runner nor their fixtures are used. No production file modified, nothing
  merged.
- **Gates:** record 24/24 (save→load→save byte identical, district untouched), legacy 49/49 (no level, no `sw`, no
  district, no `dst0`, stale level, v10, v9 — each loads, plays, draws nothing, and reaches the right level on the next
  quarter; a save with no district is built once and is stable), random numbers 8/8 (no draw at load or at
  `distSync`; the same draw sequence and the same state 12 quarters later in 3 states), transitions 42/42 (House, Senate,
  U.S. Senate, governor, president, back, out — including a save taken in the same breath, before any quarter), identity
  3/3 (returning legislator gets the exact district), single reload 4/4 (22–34 quarters), real page identical.
- **Negative control on `a8cf33f5`** (same runner): record 20/24, legacy 44/49, random numbers 2/8 — the district is
  rewritten at load and the draw stream shifts from the first quarter (world forks). The page pass shows the same 99-char
  rewrite. This proves the gates can fail and that the fix closes exactly that defect.
- **Pre-existing finding (not this PR):** a career reloaded every four quarters can split bookkeeping on an executive
  nominee (`G.ex.nom…out/now/car`); same on `a8cf33f5`, no effect on district, draws or world numbers, single reload
  identical. Recorded under `preExisting` in the receipt; worth a backlog item.
- **Combined candidate:** `freebuff/integration-exec-save`, head `b52bbe90`, merges `a8cf33f5` (#190) and `511fb2d2`
  (#191) on `f933a28c`; only manual edit is the DEVELOPMENT.md conflict (both sections). PR #192 is a **draft**: do not
  merge, preview stays off (`ST.ex2 = 0`). On it: save review 130/130, page identical, author's evidence `rejects []`
  (re-measured because the harness now loads exdesk/exview), author's tests 23/23, Executive acceptance 16/16 + 12/12 +
  11/11 + 3/3, 0 contrast failures, 0 page errors.
- Worktrees used and removed: `Save-Integrity-511fb2d2`, `Exec-a8cf33f5-check`, `Integration-exec-save` (branch kept on
  the remote).

Next safe step: wait for #191 review, then re-run the same two commands at any newer head (`--app=<worktree>`);
#192 is for the owner to evaluate, not to merge.

---

## EXECUTIVE-INTEGRATED-REVIEW (2026-12-10)

- **Reviewed two revisions of PR #190** from pristine worktrees: `31eb04d3` (the head ChatGPT replayed) and
  `a8cf33f5` (the fail-safe revision published during this review). Neither production file was modified; nothing
  merged. Receipts: `evidence/EXECUTIVE-ACCEPTANCE-31EB04D3.md` and `EXECUTIVE-ACCEPTANCE-A8CF33F5.md` + JSON.
- **Screening:** 16 captures per revision (8 shipped, 8 preview: President ×2 seeds, Governor, observer, 1440/1920),
  all accept, mean score 1, 0 functional fails, 0 page errors. Rubric's closest limit is the observer's contrast 6.52.
- **Interactions 12/12:** settings switch on and off by pointer in the game menu; a decision by pointer and by Tab +
  Enter (27 tabs, visible ring); sign and veto; budget step and submit (reaches "talks"); executive order; queue jump;
  cabinet profile; courts. Focus and scroll are restored exactly after a handler re-renders (260px → 260px).
- **Painted-background contrast**, which the rubric skips and the author's evidence did not sample: text is made
  transparent, the page screenshotted whole, and each glyph box sampled. 0 runs below AA in both variants; worst is
  the 9px "Due in 2 quarters" at 4.91:1; observer 6.52:1. Whole-element sampling gave false failures (button borders)
  and was replaced by Range line boxes with a 1px inset.
- **Resilience 11/11 on `a8cf33f5`.** The first revision had two gaps: a refused desk left `--exl2-top` at 102px, and
  a failed desk could not be removed because it drew straight into the page. `a8cf33f5` builds the markup off-page,
  checks the preview root, restores the shipped markup exactly on empty/throw/half-drawn/post-swap failure, clears
  flags on every path and records `lastFailure`. My probes: renderRefuses, renderThrows, halfDrawn, afterSwapThrows,
  moduleMissing, truthy string, switchOff, oldSave, otherTab, doubleInstall, garbage settings store.
- **Gameplay equivalence:** the preview pen and the shipped pen (Legislature bill card — the shipped Executive tab
  lists the signature queue but carries no pen of its own) leave **byte-identical** saves and identical quarters;
  a decision through both screens is byte-identical. Renders read-only; save round-trips; setting is not in the save;
  it persists to `rpsSet`.
- **Role authorization 3/3:** President (level F, role-pres), Governor (level S, role-gov), a state legislator (level
  null, dossier, no pen, 0 forbidden handlers). The three compositions are distinct.
- **Visual review:** direction holds (document, not cards; strong on identity and reading before choosing). Owner's
  "still needs refinement" is supported by measurements: first memo at 563px in an 829px pane with options at 704px;
  Governor's 1920 two-up body is 151px ≈ 22 characters a line; 9px due line at 4.91:1; duplicated "on the desk"
  label; queue rail 10–11px; page 6,987px with a nested-scroll rail.

Next safe step: post the receipt to #190 (done). If the owner asks for a third revision, re-run the same command at
its `--revision=`; do not merge #184 or #190.

---

## LEGISLATURE-INDEPENDENT-ACCEPTANCE (2026-12-10)

- **Both candidates accepted at `1ebde832`.** M1 «The Division Floor» and M2 «The Order Paper», 11 captures each,
  accept 11/11, mean score 1, 0 failed criteria, 0 page errors. Candidates read from a pristine worktree
  (`Art-Director-Leg-1ebde832`); no file of Freebuff 1's was edited and nothing was merged.
- **New runner, not the author's.** `legislature-acceptance.js` boots its own fixtures from the game's own constructors
  (8 fixtures: rep ×3 seeds, senate, committee chair, U.S. House, U.S. Senate with cloture, public gallery), mounts each
  candidate in the shipped shell, measures with the critic's `dom-evidence` + `rubric`, and drives real pointer and
  keyboard events. `noDecisions` measurement; a fixture that cannot prove its claimed state is invalid, not a defect.
- **16/16 interactions on both designs:** chamber tab by pointer, colour filter by ArrowDown+Enter, bill slip by
  clicking Open, a keyboard Tab+Enter path into the slip, vote control, committee seat request, caucus join, live
  negotiation. Plus 4-stage rail (committee step 0, calendar step 1), gallery authorization (no `setPcm`, `cauJoin`,
  `cauLeave`; gallery notice present, `G.off = -1`), and byte-identical save round trip on both.
- **Measured first-screen difference:** in the 829px scrolling pane at 1440×900, M1 puts «Order of business» at
  1014px (below the fold) and M2 at 338px. M1 pane content 1873px, M2 1334px. M1 plan 526px starting at 483px, so its
  lowest seat rows fall below the first screen. Smallest type: M1 9.5px, M2 8.5px. Body contrast 9.45–10.02 (M1),
  8.21–10.80 (M2).
- **Only criterion at its limit:** focal competition in the live-negotiation state, 2 loud blocks against a limit of 2,
  both designs (margin 0): the chamber masthead competes with the meeting title. No other capture is near a limit.
- **Recommendations published, per candidate, not ranked:** M1 — own docket on the first screen, fit the hemicycle to
  the pane, gallery state composition, header alignment, «Run the campaign» placement. M2 — label and skin the two
  seat-preference selects (they read as broken inputs), raise the 8.5px furniture, tie the dark meeting panel to the
  paper sheet, move «Run the campaign» out of the stage rail, finish the half-filled orders column.
- **Bug found in my own runner, fixed (not a design defect):** the candidate keeps its chamber/filter pick in
  `window.XPSEL`, which survives a `render()`; without a reset between checks five controls looked broken because
  they were drawn for another chamber. A boot now resets `XPSEL` and every check starts fresh.

Next safe step: post the exact receipt to #189 and #65 (done), then a third screening batch on designs not yet used.
Do not merge #184 or #189.

---

## INSTITUTIONAL-BENCHMARK-BATCH-2 (2026-12-10)

- **Batch 2 at `62741b47`:** 10 new groups, 15 captures, Legislature and Press first. 10/10 groups correct, 8/8
  holdout, bound 31.2%. 8 accept, 5 revise, 2 reject.
- **Why Qwen accuracy fell:** the pairs carry their difference in DOM facts (a 15px heading against 36px), and a 640px
  copy erases it. Every prompt variant describes the screens; none binds a fact to a side tightly enough, and the
  model reasons from the image. Measured on 8 prompt variants × 2 models: no prompt beat 6/10 on the development
  pairs, and on batch 2 the best was 4/10 (4B plain).
- **8B versus 4B on identical examples:** 8B was worse (4/10 best on development, 2-3/10 on batch 2) and 2-4× slower
  (5.3-9.0 s against 2.2-3.4 s per call; 7.5 s in a clean batch-2 run).
- **What does improve, simultaneously:** the relation gate (abstain only where no quality question exists) lifts 4B
  batch 1 from 6/10 to 8/10 and batch 2 from 4/10 to 6/10, with 100% abstention on incomparable pairs instead of 0%,
  and 16 calls instead of 20. The measured-diff plan reaches 10/10 on both batches with 0 calls.
- **Second silent mutation found:** Press `clip` squeezed the view itself, which the clip detector does not read, so
  the capture passed as clean. `mutationCheck()` now makes a mutation prove its own failure mode.
- **Six weak approvals:** all are at-limit accepts of legitimate designs (2 critic repairs, 3 catalog screens, 1
  catalog direction). A stricter margin would reject exactly those and no mutation. Diversity of 37 accepted screens:
  component types 3-25, heading ratio 1.71-4.74, density 0.73-1.85, contrast 6.06-12.15.

Next safe step: batch 3 with ten groups on designs not yet used (Press editions, archive non-Executive directions,
Office at a second state), and a measured-diff prompt that hands the model the diff *line* it must apply rather than
the whole block. Keep the vision model advisory; do not let it set a screening decision.

---

## INSTITUTIONAL-BENCHMARK-BATCH-1 (2026-12-10)

- **#188 reviewed.** Exact-revision pin, duplicate id, group and image leakage, group-level outcome, and the exact
  zero-failure bound are sound. Applied here, they left four gaps: design-level leakage, shared captures that reduce
  independence, a no-op variant scored as evidence, and no relation rule for cross-institution pairs. First three are
  now rules; the fourth is `relationOf` / `relationPolicy`. See `evidence/EVIDENCE-INTEGRITY-REVIEW.md`.
- **Batch 1 at `6416e537`:** 10 groups in 4 families, 14 captures, 10/10 correct, 7/7 holdout, zero-failure bound
  34.8% (illustrative). Decisions 8 accept, 3 revise, 3 reject. The new no-change rule caught the News `repeat`
  mutation, which was a byte-identical page: an evidence defect, not a false approval.
- **Qwen3-VL 4B:** frozen prompt 6/10 met, 4 policy violations, 62% first position; relation-aware prompt 5/10, 2
  violations, 44%. Refusal improved, accuracy did not. Deterministic relation gate: 6/10 at 14 calls instead of 20.
- **Verdict audit:** 54 cases, 6 thin accepts, 0 thin rejections. Ties to inspect: `variety = 3` against `>= 3` and
  `focal = 2` against `<= 2`.
- **Reusable:** `comparison-group.js` (pure), `verdict-audit.js`, `approach-compare.js`; 13 tests in
  `tests/art-critic-groups.test.js`.

Next safe step: batch 2 with ten new groups on designs not yet used (Legislature, Press shell states, archive
non-Executive directions), and a position-labelled fact block for the vision prompt tested on development pairs
first. Do not move a threshold because a screen sat on its limit.

---

## INSTITUTIONAL-L2-INDEPENDENT-ACCEPTANCE (2026-12-10)

- **Rubric hardened.** Structure is DOM-based; fit needs structure or 3+ signals with an own heading; foreign
evidence comes only from headings/structure; composition needs structure; coherence needs all three channels;
acceptance needs a passing fit. Old module accepted a keyword-only page; the new one abstains. 7 adversarial tests.
- **L2 accepted independently at two revisions.** `d39c3960` and `8cb41169`: 15/15 real-pointer interactions,
keyboard decision, 9/9 role-seed authorizations, 5/5 save round trips, 0 rejects, 0 AA failures on solid surfaces.
`src/` and `index.html` identical between revisions; the integration adapter is not referenced by production.
- **Qwen held-out:** 8B and 4B each 1/6 expectations met; no abstention on ill-posed pairs; no tuning. The earlier
8/8 was not generalisation.
- **DINOv3:** key present, architecture `dinov3_vit` unknown to transformers 4.52.4; a processor shim changes pixels
(max diff 3.767); guarded diagnosis added, DINOv2 remains the evidence.
- **Readiness:** Legislature, Courts and Press meet R1–R4 and R9; R5–R8 (interaction/role harness) and R10 (held-out
screen) are missing, so none is ready for redesign.

Next safe step: build the per-workspace interaction/role harness for Legislature, then Courts, then Press, using
`l2-acceptance.js` as the pattern; do not merge #184, do not modify #187 or Lane 1 files, and do not treat L as a
universal target.

---

## INSTITUTIONAL-CRITIC-PILOT (2026-12-10)

Interrupted on 2026-12-09 by the user (the client reported `cancelled`); the interrupted Qwen 8B command wrote no
file. Nothing was reset: the five uncommitted institutional files were recovered and finished.

- **Stage 1 — recovery.** Verified branch `freebuff/art-critic-pilot` at `04fd06b9`, five untracked institutional
  files, `qwen-institutional.json` byte-identical to the saved 4B run. Continuity checkpoint saved before any edit.
- **Stage 2 — false pass and missing-evidence bugs, found by tests.** Press `ownStructure` accepted any narrative
  page, so the L lookalike only reached *revise*; it now needs the edition or 6+ articles with narrative. A blocked
  universal gate used to produce `reject`; missing evidence now abstains while a confirmed family failure still
  rejects. Both are pinned by `tests/institutional-rubric.test.js` (9 tests).
- **Stage 3 — evidence.** Capture re-run after each rule change; final: 8 actual accept, 4 generic reject, 3 L
  lookalikes reject, 0 page errors. Qwen 4B kept as saved (6/8 consistent, 1 reversal failure, 1 invalid JSON);
  Qwen 8B 8/8 consistent, tie control correct. DINOv2: within-family 0.806, cross-family 0.8151, so similarity is
  evidence only; DINOv3 processor error recorded.
- **Stage 4 — publication.** Benchmark JSON/Markdown, `evidence/INSTITUTIONAL-REVIEW-DEC10.md` (including the #187
  architectural review), README section, this file. Commit, push, exact-head CI, #65 receipt.

Next safe step: add family profiles for the remaining eleven workspaces (Office, Stories, People, Elections, Draft,
Laws, Justice, Nation, Economy, Energy, History), one at a time, each with its own capture and negative control.
Do not merge #184, do not modify #187, and do not treat L as a universal target.

---

# ART-MATERIAL-REVIEW-DEC9 — continuation checkpoint

Compact state for the next session. Read this before opening a new branch.

## Published state

- Branch `freebuff/art-critic-pilot`; PR [#184](https://github.com/QuanKing20/Republic/pull/184), **DO NOT MERGE**.
- Started from `ad1d14e`. Scope: `tools/qa/art-critic/`, `tests/art-critic.test.js`, `tests/decision-audit.test.js`,
  `tests/layout-audit.test.js`. This checkpoint also incorporates the reviewed test-only typography repair from PR
  #186 (`tests/art-director-criteria.test.js`) and the independent L capture.
- No merge, spending, mobile work or owner preference.

## What is done

1. **News false rejection investigated.** The old `generic` score was 1.00 and `components` 2 because bare
   `<article>`/`<section>` columns were counted as dashboard cards and the component inventory ignored newspaper
   structure. `layout-audit.js` excludes editorial tags from the grid test and counts content components. News now:
   generic **0.00**, 0 grid cards, narrative true, 4 components, 11 articles. No threshold changed.
2. **Courts focal-repair false rejection investigated.** The old `hierarchy` failure was a capture bug: the repair
   screenshot and type sample were taken after a reach probe left the shell at maximum scroll. `resetScroll()` now
   runs before every screenshot and measure. The repaired page now samples its 36px heading and 4 type steps.
3. **Reach false pass fixed.** A hit on an ancestor overlay no longer counts; only the element or its descendant
   counts. The hit point is the true centre, not a clamped point. Tests cover the ancestor case.
4. **Summary control fixed.** `summary` is inventoried as a visible control; content inside a closed `<details>` is
   still skipped. Office reports 32 controls.
5. **Scoped full decision text fixed.** The capture finds the row that contains all option buttons and records its
   text. The audit checks the full title, body and why in that scope, not the first 60 characters against the page.
   Tests cover a duplicate elsewhere, a truncated body and a hidden title.
6. **Functional eligibility is separate from aesthetic preference.** `evaluate()` returns
   `functionalEligibility` and `aestheticReview`, plus the combined screening `decision`. A functional but ugly
   screen can be `eligible` with `aestheticReview.status = fail`; it is not called an owner acceptance.
7. **Recalibrated benchmark.** 27 cases: defects **0/10**, strong **6/6**, repairs **10/10**; no-evidence control
   abstains. The two changed cases are the investigated false rejections. Negative control: News shell with a
   generic grid is still **reject** (`generic`, `density`, `variety`).
8. **Held-out/comparison captures.** Office 1440/1920: **accept**, 7 decisions, 32 controls, 0 obscured, all scoped
   text passes. K 1440/1920/state B: **accept**, 17/17/16 controls, 0 obscured, all scoped text passes.
9. **Tests.** `node --test tests/art-critic.test.js tests/decision-audit.test.js tests/layout-audit.test.js` ->
   **52/52 pass**. `tests/art-director-criteria.test.js` -> **8/8** in a full checkout after PR #186; its exact-head CI
   passed (Regression shards 1-4, quick, inventory, test). The sparse Art Critic worktree omits
   `tools/qa/visual/png.js`, so that test is run in the full checkout.
10. **Direction L independently captured and reviewed.** L `19174101`: 3/3 cases **accept**, 20/20/16 controls,
    0 obscured; 6/6 handlers valid; Enter resolves one decision; first queue jump lands at 113px; maximum scroll
    reached; budget step changes the request. The raw type sample has 7 visual steps (producer claimed 3; still
    within the frozen 3-9 limit). Material/hierarchy judgment and the 1440 rail caveats are in
    `evidence/L-REVIEW-DEC9.md`.
11. **Decision scope bug exposed by L and fixed.** L puts the title in the memo header and the reason in a margin
    aside. The capture's OR test stopped at the body column and falsely hid both. The scope now walks up until it
    contains every non-empty title, body and reason. `requireScopes: true` prevents a missing scope from falling back
    to the page, and short fields no longer bypass the check. This is a capture correction, not a threshold change.
12. **Article-grid blind spot tested.** A repeated article card class on a non-narrative page now counts as a grid;
    a narrative page with repeated story classes remains editorial. Negative tests added; no thresholds moved.

## Visual criticism

- **News:** strong newspaper identity, but the first viewport is chrome-heavy (section header, two tab rows, wire
  ticker), the lead body is below the footer, and the 11px labels are close to decorative. The lead headline and
  masthead hierarchy are good. Recommendation: merge tabs, shorten the section header, or move the ticker behind a
  disclosure.
- **Courts repair:** coherent judicial record; the right rail ends above the justice grid, leaving a quiet
  lower-right area. Minor balance note, not a gate failure.
- **K:** coherent framed-sheet identity and strong type. The cream sheet dominates, the counters duplicate facts
  ("3 decisions"/"3 awaiting", "1/7"/"1 of 7"), and at 1440 the third matter and cabinet bottom sit under the footer
  but remain scrollable. The two nomination buttons have equal weight. Owner uncertainty about the white background
  is not a rejection.
- **L:** the dark desk and light memorandum paper give a stronger material hierarchy than K: the decision is an
  object, not the page. The **PRIORITY** stamp makes the first-due matter legible without recommending an outcome;
  the margin "why it matters" is a real second voice. At 1440 the sticky rail is a second internal scroll column
  (712px against a 1687px desk), the cabinet is cut mid-list, and the second queue title truncates. At 1920 the rail
  is 831px and does not scroll. The first viewport still cuts the second memo, but the shell scrolls and all controls
  are reachable. L is a credible alternative for a blind comparison, not an automatic replacement for K.

## Direction K and Lane 1

K remains at `baf7cad`; the blind critic accepts all three states. Lane 1 published L at `19174101`; it is captured
and reviewed, with all three states accepted. Present K and L for a blind owner comparison; do not infer an owner
preference from this review and do not merge the prototype.

## Verification

- `node --test tests/art-critic.test.js tests/decision-audit.test.js tests/layout-audit.test.js` -> 52/52.
- `node tools/qa/art-critic/dom-evidence.js` -> 26 cases, 0 errors; `calibrate.js` -> 0/10, 6/6, 10/10.
- `node tools/qa/art-critic/heldout-office.js` -> 2 cases, 0 errors, both accept, 32 controls.
- `node tools/qa/art-critic/candidate-k-evidence.js --game=<K worktree> --publish` -> 3 cases, 0 errors, all accept.
- `node tools/qa/art-critic/candidate-l-evidence.js --game=<L worktree> --publish` -> 3 cases, 0 errors, all accept;
  6/6 handlers, Enter resolves, first jump 113px, maximum scroll reached, 0 obscured.
- `node --test tests/art-director-criteria.test.js` in a full checkout -> 8/8; PR #186 exact-head CI passed.
- `node tools/qa/art-critic/validity-controls.js` -> clean News accept; News + generic grid reject.
- Evidence: `evidence/validity-dec9.md`, `evidence/validity-controls.json`, `evidence/benchmark.*`,
  `evidence/heldout-office.*`, `evidence/candidate-k.*`, `evidence/candidate-l.*`, `evidence/L-REVIEW-DEC9.md`.

## Lessons

- A newspaper is not a dashboard. Exclude editorial tags from card-grid counts and count article/aside/p as content.
- Reset scroll before every screenshot and every viewport sample. A reach probe can leave the shell at the bottom.
- A hit on an ancestor is an overlay, not a click on the control. Test the true centre and the descendant direction.
- Inventory `summary`; a summary is visible when its details is closed, but its children are not.
- Scope decision text to the row. A page-wide substring check is a false pass.
- A scope must contain the title, body and reason, not only the first one it finds. Direction L separates the title
  (header) and reason (margin aside), which exposed an OR test that stopped at the body column.
- Keep functional eligibility and aesthetic preference separate. Neither is an owner label.
- Report visual criticism that no threshold captures; do not turn it into a new gate without a separate decision.

## Next safe step

L has now been captured and reviewed. Present K and L for a blind owner comparison; do not merge #184 or the L
prototype. Do not change the remaining artistic thresholds without a separate, independent validation set.

## Legislature polish review (2026-12-11)

PR #193 at `b8009971` was reviewed against `1ebde832` with `legislature-polish-review.js` (own Pennsylvania fixtures,
own captures, own pixel diff, `whip`/`rnd`/`saveText` wrappers). 26/27 goals met; the M1 seating drawing ends 14px
below the 829px fold at 1440 in a 203- or 435-seat chamber, which the author's 99-seat Ohio fixture does not show.
Both identities are kept (M1↔M2 62.9% at 1440). Rendering is read-only, the save round-trips, and twelve quarters
drawn each quarter equal twelve quarters not drawn. Cost: six `whip()` calls per render, 8–9 ms of ~40 ms.

Two blockers before integration: the branch predates the district save fix (save review on it: record 20/24, legacy
44/49, rng 2/8), and the M1 plan height. The Windows CRLF trap is now fixed on `freebuff/crlf-tooling` (`e3eea6bf`,
PR #194, draft); 28/28 Executive contract tests pass on a `core.autocrlf=true` checkout.

Next safe step: rebase the polish on `511fb2d2`, cap the M1 plan height, compute the chamber-business projection once
per quarter, and keep the preview off by default. No merge.
## The three blockers, closed at `1926d740`

The M1 plan now ends above the pane at 50, 100, 203 and 435 seats (843-885px to 776-819px in a 829px pane), the pen
follows the seat rather than the office (President and Governor lost the drafting shortcut and the schedule row), and a
render projects each distinct bill once (6 whip() calls to 5, the numbers unchanged). The CRLF correction from
`e3eea6bf` is on the branch; the four contracts pass on this checkout. `LEGISLATURE-INTEGRATION-READINESS-1926D740.md`
holds the numbers and the screenshot pairs.

The corrected save system applies to the pilot without a conflict: on `999787d7` the save review is 24/24, 49/49, 8/8,
42/42, 3/3, 4/4 (cycling 1/3 pre-existing), against 20/24, 44/49, 2/8 on the pilot alone. One pilot contract compares
the production blobs to its evidence base and must be re-stamped on the combined tree; that call is the owner's.
