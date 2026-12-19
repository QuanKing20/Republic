# Desktop release closure — 2026-12-15

Branch `freebuff/desktop-release-closure-1215`, base `6856d2a7fb6814ea4989ae018394552626c5c4cb` (#259 release),
claim `9e8fbb267a692a23e76c062a6c66707de1461fee`. This lane integrates three reviewed corrections, refreshes the
133-case timing profile from the completed hosted run, and prepares the next consolidated desktop candidate. It does
not import #261, merge, spend, change the save shape, touch approved artwork or add a shard.

## Integrated changes

| Source | Commit | Files | Effect |
| --- | --- | --- | --- |
| Hosted simulation-plan repair (FB1) | `4447f2992d411219c6cf17fab79b724f2c9df0bf` | `tests/ci-simulation-plan.test.js`, `DEVELOPMENT.md`, `docs/dev-toolkit/consolidated-regression-1214.md` | The fixture runs `contract()` with its own revision; the proof names that commit and tree; a wrong `GITHUB_SHA` and a dirty checkout are negative controls. The production check is unchanged. |
| Security correction (Work) | `8fcfdfafc1f3b50938eea8e4fbe5601b932e3551` | `tests/artwork-lab-gallery.test.js`, `tests/visual-studio.test.js`, `tools/dev/bench-brief.js` | The loopback URL is matched literally; the exact served wrapper is asserted before the shim runs; benchmark table cells are clipped and encoded before Markdown. |
| Campaign lifecycle (#260, selective) | `dafb5d2849c79790c6bcb03677d17c96c463c51c` | `src/office.js`, `tests/campaign-lifecycle.test.js`, `docs/research/campaign-lifecycle-review-1214.md`, `qa/campaign-edge-1214/*` | The run-again prompt goes through `setRun`; a held nomination is not replaced, a post-deadline accept is refused, a stale decline cannot sit an officeholder out, and a prompt left open past the deadline expires. PCX stays off and no election weight changed. |
| Timing refresh | run `49414184399` | `tools/ci/ingest-simulation.js`, `tools/ci/simulation-times-1214.json`, `tests/ci-simulation-plan.test.js` | `--plan=full` rebuilds the profile from complete artifacts; the committed profile now covers all 133 cases exactly. |
| Endurance gate | this branch | `.github/workflows/alpha-endurance.yml`, `.github/workflows/distributed-simulation.yml` | Both endurance jobs name the new branch; the schedule comment names the refreshed model. The six-shard matrix is unchanged. |

## Timing refresh

Run `49414184399` completed on 2026-12-14T23:17:08Z at head `6856d2a7`. Its six shard artifacts hold 23, 24, 22, 22,
21 and 21 case results: **133 cases**, no duplicate and no missing key. The assembly proof names case digest
`1d37a2b134b807a36fdfecc3e04de348621f8ae27970da1a329443862f02aa26` and seed `20261204`; the artifact durations match
the proof exactly. The measured work is **13,947.71 s**; the slowest case is 393 s.

The slowest shard job ran 22:57:35 → 23:14:42 = **1,027 s**. That run was scheduled with the earlier partial profile
(109 measured weights and 24 cold-start estimates), so its wall time is not the exact profile's prediction. The exact
profile predicts **815 s** on six shards × 3 workers (ideal 775 s, 5.2% over) and **1,186 s** on four shards × 3
workers. The six-shard work spread is 1.21%. The test asserts the exact model does not exceed the measured 1,027 s
run and stays within 10% of its ideal worker bound; it does not claim the old run used the new schedule.

The profile was generated with:

```sh
node tools/ci/ingest-simulation.js \
  --from=<six downloaded shard directories> \
  --run=49414184399 \
  --tree=6856d2a7fb6814ea4989ae018394552626c5c4cb \
  --plan=full \
  --out=tools/ci/simulation-times-1214.json
```

No workload was repeated and no shard was added.

## Verification

| Check | Result |
| --- | --- |
| Campaign lifecycle tests | **8/8 pass** |
| Campaign negative control on base `6856d2a7` | **7 fail, 1 pass** (the unchanged no-campaign decline) |
| `tests/ci-simulation-plan.test.js` with `GITHUB_ACTIONS=true` and the outer `GITHUB_SHA` | **8/8 pass**, including the wrong-revision and dirty-checkout controls |
| Visual Studio and gallery tests | 39 tests: **38 pass, 1 Playwright skip, 0 fail**; the gallery and nominee browser files pass **24/24** with Playwright |
| Focused package, save, shard and integration set | **36/36 pass** |
| Full regression suite | **1,726 tests, 1,714 pass, 12 skipped, 0 fail** (273.7 s, exit 0) |
| The 10 Pillow fault tests | **10/10 pass** with Pillow 12.3.0 and NumPy 2.2.6 in a temporary environment |
| The 2 Playwright skips | **24/24 pass** in the separate gallery and nominee browser run |
| `node tools/audit-m16.js` | **0 errors, 0 defects, 0 overflow** |
| Secret scan, tracked files | **906 files, 0 findings** |
| Secret scan, full history | **0 findings**, 3 verified test fixtures |
| Repository audit | **0 high** findings; 35 review items already classified |
| Package | **588 entries, 14,620,727 bytes**, SHA-256 `241980733401cf71ee3fee1ba313cbac7c58c184cc69809872fb83194ce00ea1` |
| Package acceptance | **6/6 steps PASS**: structure 3/3, Chromium opens offline with no errors, and an eight-quarter save reopens and loads byte-identically (1,463,416 characters) |
| Save shape | Unchanged; `SAVE_VER` stays 11; save, migration and nominee round-trip tests pass |
| Approved artwork | `assets/`, `index.html` and `src/contest.js` unchanged from `6856d2a7` |

The package differs from #259 only because `src/office.js` changed; the artwork and every other packaged file are the
same inputs.

## Workflow and release

- The draft PR targets `work/desktop-next-1214` and carries the `integrated-qa` label, which enables the full
  simulation and independent browser jobs.
- `desktop-head-security` already names `work/desktop-next-1214`, so its head scan, CodeQL and full-history secret
  scan run on the PR.
- `alpha-endurance` now names `freebuff/desktop-release-closure-1215` in both jobs.
- `visual-studio` runs on the PR; `executive-design-lock` is not triggered because no Executive drawing file changed.
- #261 is not imported. No merge, release approval, spending, mobile work or engine migration is part of this lane.
- Hosted CI was not awaited or polled. The draft PR is the exact-revision verification record.

## Limits

- The exact profile is measured from a completed run but has not yet been exercised by a hosted run; the next hosted
  run will validate the new schedule.
- No person has judged the screens as paintings; that remains the artwork review item.
- The campaign fix is covered by controlled tests and the existing career suite, not by a new human playthrough.
- PCX remains off and absent; its loss-rate review is read-only evidence from #260.
