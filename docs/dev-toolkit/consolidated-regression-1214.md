# Consolidated regression repair — 2026-12-14

Branch `freebuff/consolidated-regression-1214`, base `6856d2a7fb6814ea4989ae018394552626c5c4cb` (#259 release),
claim `ab1616f387afd06b42ded9113e5b05ac13f8cbf2`. This lane changes one test file and its evidence only. It does
not touch runtime source, the save shape, the package inputs, PCX or the three ChatGPT Work files
(`tests/artwork-lab-gallery.test.js`, `tests/visual-studio.test.js`, `tools/dev/bench-brief.js`).

## The hosted failure

Run 49414184261, job 152097504488, failed `tests/ci-simulation-plan.test.js:51` with
`Checkout differs from workflow revision` from `tools/qa/lab/distributed-careers.js:74`.

The test makes a clean throwaway repository, commits one fixture file and calls `contract()` there. `contract()`
correctly checks `GITHUB_ACTIONS === "true"` and compares the checkout's `HEAD` with `GITHUB_SHA`. On a hosted
runner the test process inherits the outer workflow's `GITHUB_SHA` (the PR revision), while the fixture's `HEAD`
is a different commit. The test was asking the production provenance check to compare two unrelated repositories.
The production check is not wrong; the test environment was.

Reproduced locally before the change:

```text
GITHUB_ACTIONS=true GITHUB_SHA=6856d2a7fb6814ea4989ae018394552626c5c4cb \
  node --test tests/ci-simulation-plan.test.js
# 1 fail: Checkout differs from workflow revision (tests/ci-simulation-plan.test.js:51)
```

## The repair

`tests/ci-simulation-plan.test.js` now:

- reads the fixture commit and tree after the fixture commit;
- runs `contract()` inside a scoped `hosted(sha, fn)` helper that sets `GITHUB_ACTIONS=true` and `GITHUB_SHA` to
  the fixture revision, then restores both values in `finally`;
- asserts the proof names the fixture commit and tree;
- keeps the production check intact and proves it can fail:
  - a different 40-character `GITHUB_SHA` throws `Checkout differs from workflow revision`;
  - a modified tracked file throws `clean checkout`.

The scoped environment is restored even when an assertion fails. The test does not suppress the check, skip the
contract, or call `contract()` with the check disabled.

## Results

| Check | Result |
| --- | --- |
| Reproduced failure on base | 1 fail at `tests/ci-simulation-plan.test.js:51` |
| Focused file under hosted variables | 7/7 pass |
| Full suite | 1,717 tests, 1,705 pass, 12 skipped, 0 fail (198.1 s) |
| The 10 Pillow fault tests | 10/10 pass with Pillow 12.3.0 and NumPy 2.2.6 |
| Gallery and nominee browser tests | 24/24 pass with Playwright |
| Focused package, save, shard and integration set | 61/61 pass |
| Integration evidence and workflow tests | 25/25 pass |
| Package | 588 entries, 14,620,388 bytes, SHA-256 `238167538b4de461c35560bb59646adb07f07eca1a4940c82ac40ff70c0a377f`; 0 development entries; 3/3 structure steps |
| 133-case inventory and six shards | preserved; the test still sees 133 cases and assigns every case once |

The 12 full-suite skips were environmental: 10 need Pillow and 2 need Playwright. Both groups pass in the separate
runs above. The package is byte-identical to the #259 candidate because no runtime input changed.

## Timing profile

> **Update 2026-12-15:** run 49414184399 finished. Its six shard artifacts were ingested on
> `freebuff/desktop-release-closure-1215` into an exact 133-case profile; see
> `docs/dev-toolkit/desktop-release-closure-1215.md`. The paragraph below records the state before that run finished.

The 133-case full simulation had not yet been refreshed on 2026-12-14. The only 133-case run, 49414184399, was still `in_progress` when
checked and held only `qa-report-quick` and `integrated-browser` artifacts. It had no simulation shard artifacts,
so there was nothing valid to ingest. The committed profile stays at 109 measured cases with 24 cold-start
estimates; the proof says `timing:"partial"` and `timingCases:109`. `tools/ci/ingest-simulation.js` correctly
refuses a 109-case input for a 133-case plan. No workload was repeated.

## Limits

Hosted exact-revision gates were not awaited. The final branch head includes this evidence and a checkpoint record;
the source tree differs from the measured tree only in those records. A complete 133-case timing profile still
needs a finished hosted simulation run and a deliberate ingest.
