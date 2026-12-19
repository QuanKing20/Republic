# Independent review: political acceptance hardening (#217) · 13 December 2026

Reviewer: Freebuff (independent). Candidate `d6b75b6362e140ae88a8cfbfc33584e4b22cae4f`, base `53d2620b74f30faf434df04aa1d1fa345883a5f9`. **Accepted in substance.** The verified tooling is carried on an isolated successor of #216 (`44290682ccc82a391f35aafb104a05752198f446`) at `52ee4af019adff3727843f5178ef001c40397bd5`. No merge, no spending, no mobile work.

## What the candidate changes

Twelve files, +545/−176, all under `tests/` and `tools/qa/`. The frozen six-case judge is preserved byte-for-byte as `tools/qa/gui/career-contract.js` (blob `49ee215f4aeaf9f8bfe469f1c6a2fc0de615b5c9`, identical to the `career-gate.js` blob in #216 and in the base). The new public gate requires, in order: evidence integrity (`measure()`), a signed outcome, all ten capabilities, and the frozen contract's own accept. An outcome alone can no longer authorize acceptance.

The 12 holdout careers were registered at `6a62ccbbd0f6b74663db9347c3e8c49fea0766ac` before sampling; `holdout.json` at the candidate is byte-identical to that registration. The runner refuses dirty inputs, refuses a gameplay tree that differs from the registered base, and writes once per revision.

## Reproduced independently

Windows, Node 26.14.0, Playwright 1.65.2, Chromium 159.0.8154.6 (the author ran Linux, Node 24, Chromium 149). Verdicts matched; timings differ.

| Check | Published | Reproduced | Result |
|---|---|---|---|
| Focused tests (`career-gate`, `political-shadow`, `political-hardening`) | 80 pass | 80 pass, 0 fail, 0 skipped | matches |
| Damaged-evidence controls | 81/81 rejected; 35 false successes and 13 false defeats eliminated | 81/81 rejected; identical JSON to `challenges.json` | matches byte-for-byte |
| Control classes | 12 interaction, 27 coverage gap, 42 integrity | 12 / 27 / 42 | matches |
| Predeclared holdout careers | 12 consistent, 7 full, 5 defeats (CA 6 signed; OH 1 signed, 5 defeats) | same, per-case identical to `report.json` | matches |
| Prior 36-case replay | 0 classifications changed (21 wins, 15 defeats) | 0 changed | matches |
| Candidate six careers | CA 12 signed; OH 8 veto defeats; gate red | accepted `false`: CA 3 wins, OH 3 veto defeats | matches |
| Successor six careers | — | accepted `true`; six consistent, signed, 10/10 capabilities | passes |
| Candidate full suite | 1,477 passed, one browser skip | 1,478 tests, 1,476 pass, 2 fail (inherited, below) | see below |
| Successor full suite | — | 1,477 / 1,477 pass, 0 fail, 0 skipped (183.6 s) | passes |

The 35 formerly accepted false successes in the challenge set include sub-majority passage counts, scheduled-but-never-held hearings, duplicated or missing roll calls, impossible totals, and spurious overrides. The 13 formerly credited false defeats include deleted passage or override votes, missing vetoes, and failed conference votes. Legitimate outcomes did not move: all seven signed holdout careers stayed wins with the full chain, all five genuine losses stayed political defeats, and the frozen veto fixture stayed a defeat.

## The red deterministic gate is inherited, not introduced

The candidate's gameplay tree is byte-identical to its base (`git diff 53d2620b d6b75b63 -- src assets index.html` is empty), and the frozen judge also returns `political-defeat` for all three OH 8 rows. The candidate's two full-suite failures reproduce identically on the untouched base and pass on #216:

| Test | Base `53d2620b` | Candidate `d6b75b63` | Successor `52ee4af0` |
|---|---|---|---|
| M14b public-plant ledger (seed 10: `0 0`) | fail | fail | pass |
| Advisor prompt length (1,849 > 1,800 characters) | fail | fail | pass |

They belong to #206 gameplay, which #217 neither fixes nor worsens; #217 only adds tooling. The red career gate and both failures stay visible on #217 and are not claimed as resolved.

## Port composition

Nineteen files: the candidate's 12, plus the tooling-only prerequisite it builds on at `53d2620b` (`measure.js`, `plan.json`, `policy.js`, `run.js`, `political-shadow.test.js`, and five captured fixtures). That prerequisite commit touches 8 files, none in `src`, `assets` or `index.html`. Excluded in full: every #206 gameplay change, including judicial selection and retirement. No workflow, source, asset or save version changed; `SAVE_VER` remains 11.

Tool hashes, contract blob and the exact per-case assessments are in `hashes.txt`, `verification.json` and `career-interface.json`.

## Limitations

- The holdout is registered to base `53d2620b`. On this successor it refuses to run (`git diff --exit-code 53d2620b HEAD -- src assets index.html` fails) and was not re-registered; replaying it on #216 would be a new, unregistered cohort. It remains valid for its registered base only.
- The 36-case replay was validated from the published `replay.json`, not re-run from the historical trees.
- The holdout covers two states, one party and twelve careers; it supports no balance or general-coverage claim and confers no release authority.
- The candidate keeps two inherited suite failures and a red career gate by design. #217 is a tooling hardening, not a release candidate.

## Reproduction

~~~sh
# Focused suite (80 tests)
node --test tests/career-gate.test.js tests/political-shadow.test.js tests/political-hardening.test.js

# 81 damaged-evidence controls (from the tooling root, evidence at ../evidence)
node ../evidence/challenge.cjs ../evidence/raw.json > /tmp/challenges.json
cmp /tmp/challenges.json ../evidence/challenges.json

# Twelve predeclared holdout careers (clean checkout at the registered base)
node tools/qa/political/holdout.js

# Six deterministic release careers
node tools/qa/gui/career-interface.js
~~~
