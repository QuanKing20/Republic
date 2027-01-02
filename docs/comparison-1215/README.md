# Federalis • Graphics Recovery 05

**Internal visual comparison only. No merge recommendation.** Try the dark preset first. The graphic direction remains open. Original returns to the #264 presentation with preview controls, isolated save storage and the same #267 campaign fixes. Legislature reconstruction is pending. The normal Legislature renderer and existing settings remain available.

Implementation checkpoint 6a0550765d200b5ff7583d126498f45ef2cda358. The ZIP manifest records the exact branch revision and SHA-256 of each payload file. The [builder](../../tools/qa/comparison/build.py) checks the two campaign source files against #267 and reads only the named files from pinned Git objects. Build in a fresh checkout with those commits available. No source branch is merged.

| Input | Revision | Treatment |
| --- | --- | --- |
| #264 | 145e968aa46f916a3ae4a51c2b2bff29cf031a03 | Game, assets, original renderers |
| #266 | 9c2b61e0a7c558863b8dfaa62545a84e3a303156 | Three openings with reversible wizard functions |
| #267 | bb75ba218fd497dfd9bb4330200fe9c8b09316b9 | career.js, office.js and lifecycle tests |
| #268 | fb858015070153dd48ec737e30707c445f654cdf | Two shell styles, controlled on render in place of the reload switch |
| #269 | fe9540c76d124f816c214890d344476cb5b57707 | Print and Broadcast with a reversible original view |
| #270 | b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa | Election renderers and CSS, routed only for the custom choices |

## Try it

Extract once, open START HERE.html in desktop Chromium and choose Play suggested dark. Use Designs or Alt+G to combine options. The active preset uses Chamber, Ledger navigation, Elections C and Print. The launcher compares all four presets at the same point in one career per viewport. Use the screen selector and click images to enlarge. [Election comparison](elections.webp).

Choices survive navigation until reload. The comparison uses a separate federalis.compare05. prefix for local slots, settings and last character. The optional IndexedDB path is disabled in this build. All four choices share preview slots and browser quota. Export important careers before play, import a copy from Load career, and export before relocating the extracted folder. If storage is full, use the game's export action.

## Integration evidence

- [Chromium checks](browser.json) cover 1280×720, 1440×900, 1920×1080 and 2560×1600 with DPR 1.25 on the last. Four real wizard journeys through portrait selection, Ohio legislator start, quarter advance into the primary, campaign fundraising consuming a slot, navigation, reload, slot 1 and frozen #264 save import. Serialized comparisons passed and sentinel keys in the regular namespace remained intact. Offline, no page or console errors or remote requests. 15 scoped axe WCAG A/AA scans at 1280 with CSS preloading disabled on file URLs. Keyboard checks cover portrait choice, Designs and menu traversal. No claim of manual screen reader or native Windows acceptance.
- [Mixed layouts](mix.json) cover 87 render combinations at 1280 with unchanged save and no measured main viewport overflow. The horizontal rail compacts its identity and icons at narrow desktop widths and permits scrolling. Preview styles preserve the Executive art. The Executive browser lock ran against the built game with the launch target and menu readiness selector adapted. All six governor/president renders and missing-hero controls passed. The original Executive preservation and secret-scan tests passed 16/16. Local tree and history scans found no unexcused secrets. Hosted security status is unverified. The existing desktop-head-security workflow does not target this PR base.
- [Timing](timing.json) rotates four presets on a shared frozen save at 1440, 52 warm synchronous full redraws per view, under concurrent regression load. Median Elections/Press times were 19.2/8.9 ms original and 20.1/9.2 ms suggested dark. Ink Elections took 21.4 ms. Studio Press took 10.6 ms. Investigate reusing the story index and election action rows before adoption. The parallel matrix was noisier, with post-GC JS heap at most 7.51 MB. These figures exclude GPU and native allocations. Repeat on target Windows hardware for frame pacing.

## Campaign gate remains blocked

All six new tests failed against #264 and all 14 lifecycle tests passed with #267. The fixes preserve an existing seat nomination, retain refusal text after rendering, suppress post-deadline prompts, expire stale prompts, disclose shelving another primary and preserve that primary when declining. Election scoring and test thresholds were untouched.

[Paired holdout results](holdout.json) show all five 64-quarter careers finishing without simulation exceptions. The unchanged gate requires two final officeholders. The baseline had two and the corrected run had one. The difference was Texas Republican seed 302, chaos strategy, which moved from three wins and two losses to four wins and four losses. At quarter 14, #264 emitted a closed-filing run prompt with ID 50. Removing it also changes IDs for later stories. The strategy uses IDs when making seeded choices. A disposable diagnostic that reserved that ID still finished out of office, so ID drift alone does not establish causality. No diagnostic changes were included. The 200-quarter boundedness and exact reload test passed.

[Action trace](trace.json) identifies the first different action. At quarter 14 Texas has already lost the governor primary, filing is closed, the random state matches and both have $36.5k. The baseline bot declines the invalid prompt, clears its campaign, attempts to climb and raises $10k. The corrected version has no late prompt. Its eliminated contest stays recorded. The bot reads any non-dead contest as a campaign and skips the climb attempt. Both runs fundraise with the same random state, but fundRaise uses the retained office to scale the result ($31k). The next quarter shows a live seat campaign in both runs with different balances. This is a gameplay and automation interaction, not evidence of a crash. Reproduce with node /absolute/path/to/tools/qa/comparison/trace.cjs in both checkouts. Independently review campaign finance behavior after primary defeat and how the bot recognizes inactive contests before any follow-up change. Keep the gate blocked pending review. Do not tune an election, reinstate a stale action or edit the seeds to restore the count.

## Reproduction

Fetch the pinned PR heads, then run from the repository root with Node, Python 3, Playwright, Chromium and axe-core available for QA. Use a separate frozen checkout for the legacy fixture. No runtime dependencies are installed into the game.

```sh
git fetch origin refs/pull/{266,267,268,269,270}/head
git worktree add --detach /tmp/federalis-frozen 145e968aa46f916a3ae4a51c2b2bff29cf031a03
export LEGACY=/tmp/federalis-frozen.json
(cd /tmp/federalis-frozen && node -e 'const g=require("./tests/harness").newGame("OH","D",42);g.run("render=function(){};tick(1)");require("fs").writeFileSync(process.env.LEGACY,g.run("saveText()"))')
python3 tools/qa/comparison/build.py
node tools/qa/comparison/check.cjs
node tools/qa/comparison/mix.cjs
node tools/qa/comparison/measure.cjs
python3 tools/qa/comparison/bundle.py /tmp/Federalis.zip
unzip /tmp/Federalis.zip -d /tmp/federalis-preview
node tools/qa/comparison/verify.cjs /tmp/federalis-preview
node --test tests/campaign-lifecycle.test.js tests/career-holdout.test.js
```

Full local regression on the integrated source files (Node 24.24, Playwright Chromium available, node --test --test-concurrency=5 --test-timeout=300000 "tests/*.test.js") completed in 894.7 seconds. 1,737 tests, 1,736 passed, one failure, no skips or cancellations. Only tests/career-holdout.test.js failed, at the unchanged minimum of two final officeholders. The initial run lacked the default browser binary and was stopped. The complete run used the available temporary Chromium path.
