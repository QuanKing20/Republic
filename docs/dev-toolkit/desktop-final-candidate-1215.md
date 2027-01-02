# Final consolidated desktop candidate — 2026-12-15

Branch `freebuff/desktop-final-candidate-1215`, base released #263
`5685250e132dd8b98d6ec16c6dc2ff556f64780a`, published claim
`abde0ac55123ba73d4ef1f703476841cbc8741e8` (superseding the earlier local marker
`0aae6ced2ece043f4a27d5ebf02b2c0f401bce92`, whose branch key was incorrect), work commit
`80afdf30a5f2c16d2e5e0dee84dc3dfb9878f889`, evidence/ledger commit
`fa308975fe0d0e90959de0f42ce7dbee382b5ccf`.

One reviewable candidate. It selectively integrates #262's corrected desktop graphics and evidence, keeps every
#263 security, campaign, regression and simulation correction, closes Claude's remaining W1–W5 security-test
gaps, keeps the playtest kit development-only, and enables the required hosted acceptance workflows. No merge,
release approval, spending, mobile work, engine migration, approved-art replacement or PCX enablement is part of
this lane.

## Integrated from #262

| Area | Result |
| --- | --- |
| Corrected visual source | `src/menu.js`, `src/pollwatch.js`, `src/scenes.js`, `src/screens.js`, `src/ui.js`, `src/ui3.css` taken from #262's desktop-polish delta. `src/govui.js` already matched the restored painted 150 px hero. |
| Evidence and design record | `QA/screenshots/art-desktop-polish/`, `QA/screenshots/executive-design-repair/`, `docs/desktop-final-polish-1214/`, `docs/executive-design-repair-1215/` and `.gitattributes` refreshed. The repair captures are byte-identical to the fresh design-lock captures. |
| Preserved #263 work | Campaign lifecycle, secret-scan corrections, simulation-plan repair, 133-case profile, six-shard scheduling, save shape and PCX-off rule are unchanged. #262's `DEVELOPMENT.md` and checkpoint edits were not taken. |
| Design preservation | `tools/qa/executive-design/browser-lock.js --shots=qa-report/executive-design`: **6/6 ok** at every governor and president size; `tests/executive-design-preservation.test.js`: **5/5 pass**. The 150 px painted plate and one-plate rule remain enforced. |

## Security-test gaps closed (W1–W5)

| Item | Change | Verification |
| --- | --- | --- |
| W1 durable stores | `tools/qa/art-director/visual-studio.js` now makes all six durable-store flags decide the `core` result; `indexedDB`, `caches`, `navigator.storage` and cookie isolation have real sentinel checks and fail-closed tests for non-configurable stores. | `tests/visual-studio.test.js` and `tests/bench-brief.test.js`: **22/22 pass**. Skipping `indexedDB`, skipping `caches` or weakening the isolation flag makes tests fail. |
| W2 iframe sandbox | Scene pages are injected through exported `injectScenePage`; tests assert one exact `sandbox="allow-scripts"` attribute and no `allow-same-origin`. | Adding `allow-same-origin` fails the test. |
| W3 benchmark encoding | `tools/dev/bench-brief.js` exports `encodeMarkdown`, `cell`, `taskPreview` and `taskRow`; clips by code point before encoding, flattens CR/LF, numeric-encodes everything outside `[A-Za-z0-9 .,-]`, and applies the same rule to task, expected, got and recall cells. | `tests/bench-brief.test.js` covers pipes, `@`, `#`, URLs, quotes, Markdown characters, surrogate clipping, CR/LF and row-cell safety. Disabling encoding fails the test. |
| W4 replacer hazard | Scene-page injection uses function replacers so `$&` in content is literal. | Literal `$&` replacement test passes. |
| W5 cookie/store isolation flag | The isolation flag is included in the core decision and checked by the sentinel tests. | Weakening the flag fails the test. |

## Executive visual evidence

`node tools/qa/art-director/integration-optin.js` and `node tools/qa/art-director/optin-resilience.js` both exited
0 with `rejects: []` and `errors: []`. Their refreshed captures and records are pinned to work commit
`80afdf30a5f2c16d2e5e0dee84dc3dfb9878f889`: `QA/screenshots/art-executive-optin/evidence.json` and
`resilience.json` name the measured source blobs. `tests/executive-optin.test.js` and
`tests/executive-optin-resilience.test.js`: **22/22 pass**.

## Simulation, saves and package

| Check | Result |
| --- | --- |
| 133-case simulation inventory | **133 cases exactly**, profile digest `1d37a2b134b807a36fdfecc3e04de348621f8ae27970da1a329443862f02aa26`; six-shard schedule unchanged; predicted six-shard model 815 s against 1,186 s on four. |
| Simulation-plan tests | **8/8 pass**, including under `GITHUB_ACTIONS=true` with the candidate revision; shard verification **218 files, each in exactly one of 4 shards**. |
| Focused regression set | **164/164 pass** across visual-studio, bench-brief, gallery, Executive design/opt-in/resilience, campaign lifecycle, package, autosave/nominee/save-governor, accessibility, sprint visual, editorial visuals, visual intelligence, visual review and desktop design. |
| Full tracked regression suite | `node --test $(git ls-files 'tests/*.test.js')`: **1,731 tests, 1,721 pass, 10 skipped, 0 fail**, 186.5 s, exit 0. The 10 skips are the Pillow pixel-fault tests because this machine has no Python Pillow; the Playwright browser tests ran and passed. |
| Existing saves and load shape | `SAVE_VER` stays **11**; old save versions 10, 9, 8 and 7 load and keep playing; save/migration/nominee/governor round-trip tests pass. No state shape changed. |
| Accessibility and interaction | `node tools/audit-m16.js`: **0 errors, 0 defects, 0 overflow**; accessibility tests pass in the full suite. |
| Repository audit | `node tools/qa/repository-audit.js --self-test` and the full audit: **0 high** findings, 35 already classified review items; JS 554/554, JSON 98/98, Python 28/28 syntax passes. |
| Secret scan | Tracked files and full history: **0 findings** (3 verified test fixtures excused by the allow list). |
| Package | **588 entries, 14,622,432 bytes**, SHA-256 `bbb3053c74b2d0244657b69682d7af90e1aeca95a66fcd7a9610869269572b04`; **0 development entries**; only `Federalis/`. |
| Package acceptance | **7/7 steps PASS**: build, ZIP read, portable structure and allowlist, Node extraction with CRC into a path with a space and non-ASCII letter, Playwright load, Chromium opens from `file://` offline with no errors or broken images, and a new game with eight quarters saves, closes, reopens the same profile, loads and compares byte-identical (1,463,416 characters). |

## Preserved boundaries

- Approved artwork is untouched: `assets/`, `index.html` and `src/contest.js` are byte-identical to base
  `5685250e1`.
- PCX remains off and absent.
- Playtest kit is development-only: `docs/playtest-kit/README.md` and the additive
  `docs/playtest-kit/playtest-kit.patch` are tracked; `QA/playtest/` has **0 tracked files** and the package has
  **0 kit entries**. In an isolated worktree at `80afdf30a`, `git apply --check` and `git apply` succeeded and
  `node --test tests/playtest-kit.test.js` passed **16/16**.
- `.github/workflows/alpha-endurance.yml` adds this branch to both job filters; the six-shard matrix is
  unchanged. `visual-studio` covers the branch, `executive-design-lock` path filters include the changed visual
  files, `desktop-head-security` already targets `work/desktop-next-1214`, and the PR label `integrated-qa`
  enables the full QA workflow.

## Workflow and release

The branch is pushed and a draft PR targets `work/desktop-next-1214` with the `integrated-qa` label. Ownership
is released through the branch-owner marker after the checkpoint. Hosted CI was not awaited or polled; the
draft PR is the exact-revision verification record. No merge or release approval is part of this lane.

## Limits

- Hosted exact-revision gates have not completed and were not polled.
- The 10 Pillow pixel-fault tests were skipped locally because Pillow is not installed in this environment; the
  prior release-closure lane recorded them 10/10 in a temporary environment, and this lane changed no Pillow
  detector or fault tooling.
- No person has judged the screens as paintings; that remains the artwork review item.
