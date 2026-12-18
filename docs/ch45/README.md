# CH45 political correctness candidate

**Bounded disposition.** Keep the political corrections separate from a change to the acceptance player. The desktop player is an explicit experiment. It is **not qualified** to replace the frozen player. Do not treat a passing frozen benchmark as evidence of corrected desktop behavior.

Base #318 `3bdc07f2b96939666c4f3e64745ba74b1f03846b`. [Controlled isolation](isolation.md) at eda059c246988df5b44b5a93a754cb2ca2f7f33b. Political code af644a0b17eafee87e9d3da8e4cda21137082f3f. QA player 7686c7dfcaf4d58a0054116603f6d2bd17db07e8. Fresh governor evidence f2dfb91a6a77bd332289c05560582e4a2da5c7b6. This is the author's follow-up to #325, not independent certification. Node 22.24.0 on Linux x64, matching the version in [the failed regression run](https://github.com/QuanKing20/Republic/actions/runs/50190024934). The passive/noisy holdout is a separate CH46 investigation.

## What changed the outcomes

| Fixed career | First different filing result (quarter index) | Old → desktop | Consequence |
| --- | --- | --- | --- |
| OH D 9001 ascender | 39, Permit Reform | SH → SS | 8 → 12 successful filings, 597 → 753 roster memories |
| TX R 122 networker | 57, Income Tax Cut | SH → USH | 13 → 14 successful filings, governorship at q63 → no governorship |
| FL R 174 networker | 36, Living Wage | SH → USH | 16 → 19 successful filings, governorship at q47 → no governorship |

At each split the title, available capacity, eligible chambers, office and RNG state before filing match. The old player attempted to file in an ineligible chamber. The game refused. Opening Draft as a human would selects an eligible chamber, so a bill enters the simulation. The bot can differ in UI selection before the first material split. Compare [base](base.json), [bot only](bot.json), [plus typed events](pledge.json) and [plus story presentation](story.json) with `node tools/qa/ch45/compare.cjs`. It checks the first different filing and all observed political traces across the three CH41 stages. Typed history changes save bytes. No subsequent change in observed filings, sampled offices, RNG or memories was found between those stages for these careers. This is a bounded comparison.

Of the extra 156 OH records, vote memories increase by 106 and help by 67, with other kinds down 17 net. Only one of 753 is an exact duplicate including owner. This is a count of political memories, not heap usage. No evidence justifies deleting constituent relationships, changing promotion odds, dropping filings or tuning seeds to reach the old result. A larger response to real legislative work needs separate design review. Inspect vote/help retention and the first post-filing race together with policymakers before any player replacement.

## Candidate boundaries and receipts

- The shared Bot and all pre-existing tests, seeds, thresholds, source pins and src/screens.js remain byte-identical to #318. The shared bot still exhibits the historical stale-chamber behavior. DesktopBot independently models Draft selection and delegates submission to the same Bot. No environment switch, seed exception or test detection changes the player.
- The original CH41 congress and office sources retain typed committee outcomes, successful passage and enactment. Legacy ambiguous same-quarter events remain ineligible. No retroactive regrading, save version change or statutory amendment lineage inferred from prose.
- Story presentation now supplies display copies for the pinned Office row and old pending letters. The category follows the current career on the desk and the story origin in the archive. New citizen and organizer, controlled comeback and pending legacy letter tests are included. The Office adapter depends on the existing script order. No historical manifest changes.
- [Focused TAP](focused.tap) covers 69 checks including three imports generated from the base via CH41_WRITE, both pinned suites and the real Draft selector. [Save TAP](save.tap) covers ten further checks. The unmodified governor runner at 7686c7dfcaf4d58a0054116603f6d2bd17db07e8 produced [39 cases](save-run.json), 90 cycles, no rejects, max difference 0. Its built-in reference is chatgpt/integrated-alpha, not the branch point. See QA/screenshots/save-integrity/gov.json and governor-office.png. Playwright 1.62.1 used a temporary browser directory with Chromium 158.0.8127.0.
- [Nevada](continuation.json) matched 3/3 continuation saves. [Offline desktop](desktop.json) at 1440×900 confirmed successful USH filing live and after reload. [Citizen and organizer](citizen.json) had zero text conflicts and no page errors. For these three probes the tested source was the tree published as 7686c7dfcaf4d58a0054116603f6d2bd17db07e8.
- [Separate desktop gate run](desktop-gates.tap) still fails 2/13. This rules out adopting this player under the current requirements. Full hosted shard counts and any further blockers belong in the PR and ledgers. No production merge.

## Reproduce

Use Git Bash or Bash with the Node version above. See isolation.md for the base comparisons. The historical traces use the existing strategies with observations only. CH41_DIR is temporary and contains generated saves that should not be published.

```sh
export CH41_DIR="$(mktemp -d)"
node tools/qa/ch41/nevada.cjs
node tools/qa/ch41/desktop.cjs
node tools/qa/ch41/citizen.cjs
node --test tests/{career-progression,runtime-budget,first-base,desktop-bot-jurisdiction,constituent-pledges,save-gov-integrity}.test.js
node tools/ci/shard.js verify --of=4
(cd docs/ch45 && sha256sum -c SHA256SUMS)
```

For the desktop gate control only, use a disposable archive. Both test files stay byte-identical. Change only which exported player the archive supplies. The command is expected to exit nonzero.

```sh
shadow=$(mktemp -d)
git archive 7686c7dfcaf4d58a0054116603f6d2bd17db07e8 src tests index.html tools/qa tools/career-bench.js | tar -x -C "$shadow"
cd "$shadow"
mv tools/qa/play/bot.js tools/qa/play/frozen-bot.js
sed -i 's|require("./bot")|require("./frozen-bot")|' tools/qa/play/desktop-bot.js
printf '%s\n' 'module.exports={...require("./frozen-bot"),Bot:require("./desktop-bot").DesktopBot};' >tools/qa/play/bot.js
node --test --test-concurrency=1 --test-reporter=tap tests/{career-progression,runtime-budget}.test.js
```
