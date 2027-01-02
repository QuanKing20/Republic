# Consolidated desktop candidate — 2026-12-14

Base: `1acf8d39187a5a343ee7cb1c6965fd5977ca7f75`, the released #256 head.
Visual delta: `f23b1ea0d4148526be5b91d63c54dec64b46b9d8` (#255) measured against its true base
`7759153bb4eca28a60a78b3736e57563f82fd813`. The branch is `freebuff/desktop-consolidated-1214`.

This is an integration and verification candidate. It is not a merge, release, spending decision or an independent
approval of #255's visual direction.

## What was integrated

The #255 delta was applied by file, never by whole tree. Its `DEVELOPMENT.md` and `docs/CHECKPOINT.*` copies would have
reverted #256's measured work, so the #256 copies are kept.

- `src/scenes.js`: each painted plate carries the approved picture's own width (`--scene-w`).
- `src/ui3.css`, `src/ui4.css`: plates draw at that width; the Executive screen does not paint the same room twice;
  portrait frames follow the 4:5 source ratio.
- `.github/workflows/visual-studio.yml` and the Visual Studio tools, tests, fault detectors and evidence records:
  `tools/qa/art-director/{artwork-lab-gallery,desktop-polish,ingame-art,paper-tone,studio-transfer,visual-studio}.js`,
  `tools/gpu/{art_faults,ingame_faults,test_art_faults}.py`, four new test files, `QA/screenshots/art-desktop-polish/`,
  `QA/screenshots/art-judgment/` and `QA/screenshots/art-next/`.
- `tools/qa/lab/case-plan.js` and the simulation scheduling change below.

Preserved from #256: the campaign-decline fix in `src/office.js`, career coverage, ladder strategies, the runtime
profile and budget test, election-integrity tests, mutation results, package guards and the six-shard CI schedule.

Not in this candidate: #257 and its PCX experiment, any change to `src/contest.js`, approved binary artwork, save
shape, mobile work, engine, dependencies, spending or a merge.

## The 133-case simulation inventory

#253 added four ladder strategies (`ascender`, `ascender-house`, `ascender-gov`, `coaster`), six seeds each. The full
simulation inventory therefore grew from 109 to 133 cases. The committed timing profile still describes the 109 cases
it measured; it is not a profile of the new plan.

The scheduler now reuses the 109 measured per-case weights and gives only the 24 new cases the cold-start estimate.
The proof records `timing:"partial"` and `timingCases:109`. No case is dropped, no shard count changes, and acceptance
never reads the timing data. `tests/ci-simulation-plan.test.js` builds the real 133-case plan through
`tools/qa/lab/case-plan.js`, proves the profile is partial, proves every case lands on exactly one shard, and runs the
contract in a clean temporary repository. A full profile remains the next optional optimisation; it needs a complete
hosted run.

## Verification on this tree

The full regression suite ran on the code tree before this record was committed: **1,717 tests, 1,707 pass, 10 skipped, 0 fail**, exit 0, 518.6 s. The 10 skips are the in-game fault tests, which need Pillow; they were run separately with Pillow 12.3.0 and NumPy 2.2.6 and passed 10/10. The Python detector unit tests passed 18/18.

| Check | Result |
|---|---|
| #255 studio tests (`visual-studio`, gallery, paper tone) | 43 tests, 42 pass, 1 skipped (Windows symlink case), 0 fail |
| In-game fault report, with Pillow 12.3.0 / NumPy 2.2.6 | 10/10 pass |
| Python fault-detector unit tests | 18/18 pass |
| Save compatibility: 200-quarter career, migrations, governor round-trip | 12/12 pass |
| Accessibility, scene integrity, Office, editorial visuals, runtime budget | 40/40 pass |
| `node tools/audit-m16.js` | 0 errors, 0 defects, 0 overflow |
| Real Chromium captures, 1440/1920/2560 | 12 screens, 0 defects, 0 page errors; record in `consolidated-captures.json` |
| Secret scan, tracked files and full history | 895 files, 0 findings, 3 recorded test-fixture exceptions |
| Repository audit | 0 high findings; 35 review items already classified |
| Package | 588 files, 14,620,388 bytes, SHA-256 `238167538b4de461c35560bb59646adb07f07eca1a4940c82ac40ff70c0a377f` |
| Package exclusions | 0 development entries; only `Federalis/`; `index.html` present |

The capture used the real game through `tools/qa/screen-shots.js` at revision `8ac08632f301e25e4334a9f878b6d62f04a6f176`.
Office, Executive, People and Press were inspected at 1440×900: the plate sits at its picture width, the Executive
band no longer repeats the painting, and portraits are whole. The committed capture record names all 12 screens and
reports no error. A person has not judged the screens as paintings; that remains #255's open review item.

## Workflows

- `tests`, `qa` (quick), `visual-studio`, `repository-audit`, `windows-compatibility` and the other pull-request
  workflows run on the candidate PR.
- `qa` integrated verification is enabled by the supported `integrated-qa` label.
- `desktop-head-security` now names the `work/desktop-next-1214` base, so the candidate PR runs its head scan, CodeQL
  and full-history secret scan.
- `alpha-endurance` now names `freebuff/desktop-consolidated-1214`, so its browser endurance and active-career jobs run
  on the candidate PR.
- The six-shard distributed simulation remains the schedule. No shard was added.

## Limits

- Hosted CI was not awaited or polled in this session. The PR is the independent verification record.
- A full 133-case timing profile was not measured; the partial schedule is safe and explicit, not calibrated.
- The local Pillow install was temporary and is not part of the repository or package.
- At device ratio 2 the fixed 830 px Office painting can read as blocky, because no larger source exists. This is a
  source-resolution limit stated by #255, not a regression in this integration.
- The automated checks do not prove the game is enjoyable, balanced or visually finished. A human playtest remains
  required.
