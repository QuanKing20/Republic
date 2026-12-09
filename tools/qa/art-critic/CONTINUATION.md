# ART-CRITIC-GENERALIZE-DEC9 — continuation checkpoint

Compact state for the next session. Read this before opening a new branch.

## Published state

- Branch `freebuff/art-critic-pilot`; PR [#184](https://github.com/QuanKing20/Republic/pull/184), **DO NOT MERGE**.
- Base `freebuff/art-director-reconciled` `225c26d2`. Scope: `tools/qa/art-critic/`, the typography adapter in
  `tools/qa/art-director/criteria.js`, and `tests/art-critic.test.js`. No gallery, studio, review, preference or
  Lane 1 feedback file.
- No merge, spending, mobile work or owner gallery.

## What is done

1. **Mandatory-gate repair.** `rubric.js` now emits `pass`, `fail`, `abstain` (missing), `invalid` (malformed) and
   `not-applicable` (explicit `applicability.<gate> === false`). Acceptance requires every applicable hard gate to
   be measured and passing. Missing or invalid evidence blocks approval; a confirmed hard or artistic failure is
   still reported and keeps priority. The old majority-abstention shortcut is gone. Decision order: hard fail ->
   reject; two artistic fails -> reject; one artistic fail -> revise; invalid hard -> abstain; missing hard ->
   abstain; fewer than three measured artistic criteria -> abstain; otherwise accept.
2. **Screening split.** `screen()` returns an early `fail` / `review` / `clear` opinion and never approves.
   `evaluate()` returns `acceptance.status` (`eligible` / `rejected` / `blocked`) plus lists of missing, invalid and
   not-applicable gates, so a defect is visible even when the capture is incomplete.
3. **Real action/reach capture.** `dom-evidence.js` reads inbox buttons and decision rows, records all options and
   rendered counts, and measures control reachability. Reach follows the actual scroll container (`div.main` in the
   shell, not only `main.view`); a scrollable workspace can bring a control clear of the bottom bar. The 27-case
   benchmark now has measured actions/reach instead of absent channels.
4. **Tests.** `tests/art-critic.test.js` is 26 tests: the original 16 plus missing actions, missing reach, both
   missing, zero versus invalid counts, malformed and non-list action rows, negative counts, explicit non-decision
   N/A, confirmed artistic defects with missing hard evidence, hard failure plus missing evidence, and the
   screening/acceptance split.
5. **Benchmark unchanged.** Re-ran the 27-case DOM benchmark after the repair: **0 decision or failure changes**.
   Defects accepted 0/10, strong accepted 6/6, repairs accepted 10/10. The committed metrics keep the earlier
   Qwen/DINO summaries.
6. **Held-out Office, blind.** The Office screen was not in the 27-case calibration. Thresholds and gate semantics
   were frozen before capture. Both 1440x900 and 1920x1080 are accepted (eligible, screening clear); 7 decisions
   expose every option, 37 controls are reachable, contrast is 7.72:1 / 7.34:1, and the type scale is 5 / 6 steps
   from a 13px measured body. Surface, balance, duplicate-art and type-size abstain for lack of evidence and are
   recorded as abstentions, not N/A. Findings and screenshots were committed before any reviewer note for the
   Office screen was read. No tuning followed.
7. **Candidate J re-check.** Re-captured after the gate change: 1440 reject (`actions, reach, surface, balance,
   duplicate-art, type-size`), 1920 reject (`actions, surface, duplicate-art, type-size`), repaired control accept
   (score 1.00), 0 page errors. Candidate J is a calibration case, not blind discovery.

## Verification

- `node --test tests/art-critic.test.js` -> 26/26 pass.
- `node tools/qa/art-critic/calibrate.js` -> defects 0/10 accepted, strong 6/6, repairs 10/10.
- `node tools/qa/art-critic/heldout-office.js` -> 2 cases, 0 page errors, both accepted.
- `node tools/qa/art-critic/candidate-j-evidence.js --game=<game root> --publish` -> 3 cases, 0 page errors.
- The 27-case rerun used the local `Republic Desktop Alpha 2026-12-08/Republic`; it is a regression check, not a
  new benchmark. The committed benchmark metrics are unchanged.

## Evidence

- `tools/qa/art-critic/evidence/candidate-j.json` / `.md` and three screenshots.
- `tools/qa/art-critic/evidence/heldout-office.json` / `.md` and two screenshots.
- `tools/qa/art-critic/evidence/heldout-office-review.md` (post-freeze comparison; no independent Office verdict found).
- `tools/qa/art-critic/evidence/benchmark.json` / `.md`.
- `tools/qa/art-critic/prototype/` (exact Candidate J CSS/JS bytes).

## Lessons

- Missing evidence and explicit not-applicable are different facts. Never turn a missing channel into N/A to keep a
  headline result.
- A majority of hard gates is not enough. Every applicable gate must be measured and pass before acceptance.
- Screen early; accept late. A confirmed defect must remain visible when another channel is incomplete.
- Measure the real scroll container. The shell scrolls `div.main`, so controls under the bottom bar are reachable
  there even though `main.view` itself is not scrollable.
- Measure the body copy before constructing a type scale. `document.body` describes the shell, not the pack.
- A cropped portrait is not clipped content; only hidden text is a clip finding.
- A drop shadow is not a framing edge. Materials need a visible transition.
- Freeze thresholds and semantics before a held-out capture. Do not tune after seeing the held-out result.

## Blocked

Freebuff 1's next candidate is not published. At the last check `freebuff/u1-u2-152` (PR #181) is still
`a7819c682e88949f574bd83584465a5d90608a1e`, the Candidate J head. Lane 1 acknowledged ART-REFINE-DEC9 in #65
`7566059015` at 21:15, but no new commit exists. Do not present Candidate J again as the next candidate or as blind
discovery.

## Next safe step

Review Freebuff 1's next candidate when it is published (ART-REFINE-DEC9; confirm the new head on
`freebuff/u1-u2-152`). Evaluate it independently with the frozen rubric, record findings before reading its reviewer
feedback, and do not manufacture owner preferences. Do not merge #184.
