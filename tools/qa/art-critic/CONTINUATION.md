# ART-CRITIC-DEC9 — continuation checkpoint

Compact state for the next session. Read this before opening a new branch.

## Published state

- Branch `freebuff/art-critic-pilot`; PR [#184](https://github.com/QuanKing20/Republic/pull/184), **DO NOT MERGE**.
- Previous checkpoint `e16809e8`; this session adds the measured-body type scale and the Candidate J calibration.
- Base `freebuff/art-director-reconciled` `225c26d2`. Scope: `tools/qa/art-critic/`, the typography adapter in
  `tools/qa/art-director/criteria.js`, and `tests/art-critic.test.js`. No gallery, studio, review, preference or
  Lane 1 feedback file.
- No merge, spending, mobile work or owner gallery.

## What is done

1. **Type-scale correction.** The adapter counted 13 resolved sizes as 13 steps. Candidate J has a 13.5px measured
   body and a 2.52x heading; normalising by body and grouping within 12% gives 6 steps. `rubric.js` `typeScale()`
   is used by `dom-evidence.js`; `criteria.js` `stepsOf()` applies the same rule to the Art Director adapter.
2. **Candidate J calibration.** `candidate-j-evidence.js` injects the real prototype and records actions, reach,
   surface, columns, duplicated art and typography. J is rejected at 1440 for `actions, reach, surface, balance,
   duplicate-art, type-size`, and at 1920 for `actions, surface, duplicate-art, type-size`. The repaired control is
   accepted with artistic score 1.00.
3. **Regression.** Re-ran the 27-case DOM benchmark after the change: 0 decision or failure changes; defects
   accepted 0/10, strong accepted 6/6, repairs accepted 10/10.

## Verification

- `node --test tests/art-critic.test.js` -> 16/16 pass.
- `node tools/qa/art-critic/candidate-j-evidence.js --game=<game> --publish` -> 3 cases, 0 page errors.
- The 27-case rerun used `Republic Desktop Alpha 2026-12-08/Republic`; it is a regression check, not a new
  benchmark. The committed 27-case benchmark and metrics are unchanged.

## Evidence

- `tools/qa/art-critic/evidence/candidate-j.json` (raw DOM, findings, digests)
- `tools/qa/art-critic/evidence/candidate-j.md` (readable receipt)
- `tools/qa/art-critic/evidence/candidate-j-1440.png`, `-1920.png`, `-repaired-1440.png`
- `tools/qa/art-critic/prototype/` (exact Candidate J CSS/JS bytes)

## Lessons

- Measure the body copy before constructing a type scale. `document.body` describes the shell, not the pack.
- A cropped portrait is not clipped content; only hidden text is a clip finding.
- A drop shadow is not a framing edge. Materials need a visible transition.
- Missing one functional channel must not outrank measured artistic failures; abstain only on a majority.
- A reading-size floor is policy. Supply it per candidate; do not retroactively fail older screens.

## Next safe step

Wait for Lane 1 / owner direction. Do not merge #184. If asked to continue, add a second real candidate or a
cross-screen family to test generalisation; do not invent owner labels.
