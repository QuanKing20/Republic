# Political career shadow benchmark

This opt-in diagnostic has no release authority. Run the existing career-interface workflow and its negative controls unchanged. The original six scenarios must still pass for acceptance.

Use a clean checkout of this tooling branch, Playwright with Chromium, Node 24 and the exact reference commit available to Git. The reference worktree is a sibling directory. The runner compares tracked game files and the gate against the declared worlds. Use fresh checkouts without ignored runtime overrides.

~~~sh
git fetch origin 7bcdea6c06f2eafc04cd1d395e71b2c377547e8b 8374b033f94a0f30090fe6ebba296facc02d3238
git worktree add --detach ../political-reference 7bcdea6c06f2eafc04cd1d395e71b2c377547e8b
node --test tests/career-gate.test.js tests/political-shadow.test.js
node tools/qa/political/run.js ../political-reference
node tools/qa/political/measure.js "qa-report/political/$(git rev-parse HEAD)/raw.json"
~~~

A pre-existing output directory stops the run. Keep the complete raw file. The scorer exits nonzero for review items and throws on missing, duplicate or substituted cases. A successful process can never authorize a release.

The runner pairs each scenario across the two game builds with four workers and fresh browser contexts. It reuses the original desktop actions. Shadow mode turns off PNG and tracing overhead and adds read-only instrumentation. Fixed controls retain campaign order. Additional seeds use at most five campaign options per turn and consider up to three swing contacts when projected support falls short. Existing political capital, scheduling, meeting and deal constraints still apply. No world is retried. The campaign ends at 40 quarters or election and the bill path at 20 more quarters or resolution.

Read the measures separately.

- Integrity checks chronology, office, bill identity, committee evidence, chamber totals, passage rules, conference and overrides. A contradiction warrants investigation. Missing evidence is inconclusive. Browser errors are a separate category.
- Capabilities require evidence from the row. A signature alone cannot certify negotiation. Committee hearing text distinguishes an actual hearing or a waiver from a scheduling notice. The original gate remains stricter about requiring the whole chain in a single run.
- Outcomes report observed results by state. Compare seeds within states. Three layouts on one seed represent one political world. This is a small diagnostic sample with no calibrated win-rate standard. Loss of coverage in any paired row requires review.
- The independent arithmetic oracle covers only California and Ohio state chambers. Changes in rules, membership, language or procedural routes require independent review. Recorded events are observations, not protection against a forged report. Reproduce from trusted commits.

## Hardening candidate

The original six-case policy is preserved byte-for-byte in ../gui/career-contract.js. The candidate gate requires that contract plus an independent check of observed game records. The existing test suites still exercise the frozen contract. New tests call the public gate directly. No cohort grants release authority.

From a clean checkout containing the base commit named in holdout.json, with Chromium and Playwright installed, run the following.

~~~sh
node --test tests/career-gate.test.js tests/political-shadow.test.js tests/political-hardening.test.js
node tools/qa/political/holdout.js
~~~

The second command consumes the frozen holdout once and writes raw.json and report.json under qa-report/holdout/<revision>. A successful diagnostic requires all 12 internally consistent records, at least one supported political loss and at least one full signed career. A signing without the full negotiation chain is a coverage gap even where enactment is intact. Unsupported outcomes stay unresolved. A failed deterministic career still blocks release independently.

An interaction failure indicates a browser or control error. An integrity failure indicates contradictory records that require replay to distinguish broken simulation behavior from damaged evidence. A coverage gap cannot certify success. A political defeat requires positive evidence of a loss. The California and Ohio thresholds and English event formats are specific to these scenarios. Extending the gate to other states requires an independent rule check.
