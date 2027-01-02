# Federalis plugin pilot

> These are ChatGPT's own check scripts and results for its copy. The ones about its score, orchestra, ambience, gallery, floor, folio, crisis, decision and president pictures test parts that are not in the joined game (see [JOINED-COPIES.md](../JOINED-COPIES.md)) and do not run here. They are not part of `npm test`.

This is a local desktop integration of [draft #1189](https://github.com/QuanKing20/Federalis/pull/1189) at cb7c2ef5e onto [candidate #1059](https://github.com/QuanKing20/Federalis/pull/1059) at 9ee91973f. Runtime commit 46969f48e59611ea91a46e8017bc231811a315d8 is isolated from the shared branches. Keep the production hold in place.

## Try it

Use Node 22 or newer and desktop-preview/START-FEDERALIS.cmd. The normal launcher uses the same port and local browser storage as other Federalis builds. Use a separate browser profile for testing and avoid running another Federalis server at the same time. Automated checks use separate ports and temporary browser profiles.

Open **Settings → Sound → Chamber ambience**, press Space or click the switch, then return to **Chamber**. The preference stays on this computer. Existing settings without the preference default to off. The player makes no audio request while disabled. Leaving Chamber, opening Settings or hiding the page pauses playback. The browser can deny playback without blocking play.

The original Sound stereo recording is preserved at cb7c2ef5e in docs/plugin-pilot-1230/chamber-ambience.ogg. The desktop asset is a 10.8-second Ogg Vorbis loop with a 1.2-second equal-power crossfade across the original cut. The revised join was auditioned separately. No online service is involved during gameplay.

## Design and QA

The [Figma foundation](https://www.figma.com/design/3SGlbTUwSLJwglhhhUSQlL?node-id=2-22) matched all 19 CSS colors. The [Chamber ambience component](https://www.figma.com/design/3SGlbTUwSLJwglhhhUSQlL?node-id=7-14) has Off and On variants. The 1440×900 Chamber screenshots for Ohio seed 5 before and after integration have identical SHA-256 digests. Settings was also checked at 960×600. The existing screen is a comparison reference pending design approval.

Run from the checkout root with Playwright and its Chromium available. Local verification used Node 26.14.0 and Playwright 1.66.1.

```powershell
node tools/qa/repin.js --check
node --test --test-concurrency=2 tests/launcher*stories*.test.js tests/gui-failure-trace.test.js docs/plugin-pilot-1230/chamber-ambience.test.js tests/save*.test.js tests/career-endurance-200.test.js
node --test docs/plugin-pilot-1230/browser.test.js
node docs/plugin-pilot-1230/careers.cjs
node tools/qa/qa.js gui --quick --width=1440 --sd=5
```

The career sweep opens 1,000 synthetic careers across five states and both major parties. It advances four quarters per seed and checks that Chamber renders without allocating an audio controller or requesting the recording. The separate 200-quarter test exercises the root simulation and save round trip. Neither certifies a future consolidated release.

The GUI command exercises the root game. Set FEDERALIS_QA_TRACE_DIR to an absolute private directory outside the checkout to record synthetic high-severity failures. Clean runs discard traces. The browser test creates a synthetic failure trace, checks its contents, then removes its own temporary directory. Never upload private traces or real saves without review. The GUI audit now compares pressed control labels as well as markup length when checking for inert controls.

## Remaining release checks

Jam search returned zero Federalis recordings. To validate Jam intake, use an authorized synthetic recording, match it to the commit, seed, screen, viewport and reproduction steps, deduplicate issues, and demonstrate a failing regression test before the fix and a passing test afterward. Keep private links and recordings private.

The pilot does not clear the shared hold. Owner handoff, independent design and gameplay review, full workflows, the consolidated career regression and the existing [quality rubric](https://github.com/QuanKing20/Federalis/issues/311) still apply to the actual release commit. Regenerate the inventory after integrating other owners’ changes and verify the extracted package again. Preserve historical evidence pins.

## Local verification record

- All 44 focused checks passed, including the Stories keyboard-focus regression and the 200-quarter save check. Both additional browser tests passed, including trace retention, removal, switch focus, real loop playback, simulated background visibility, returning to Chamber and the missing-file case.
- Final desktop sweep passed all 1,000 distinct seeds with zero page errors or unexpected audio requests. After normalizing line endings, the two browser tests and career sweep were repeated on the final inventory. The 1440×900 root GUI rerun reported zero findings after the pressed-state detection change.
- The extracted ZIP verified 4,161 files against inventory cca6f9e78c9b6b4eb8a855f09a0d813e6401074c14e04bec863fad1051507207. The ZIP SHA-256 is 084b71f11c0c90fdf1cffb95088e918cfde4ace5e77d2c8846bf0566b52ef0ea.
- With sound off, three alternating Chromium runs per build measured median Chamber render times of 21.9 ms for the base and 23.2 ms for the pilot. Median JS heap after garbage collection was 8,156,828 and 8,163,144 bytes respectively. No run requested audio. Concurrent QA and overlapping ranges limit performance conclusions.
- The shared candidate was still a draft with 24 successful checks and 38 skipped when inspected. None of those hosted checks certifies this local build.
