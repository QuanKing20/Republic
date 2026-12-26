# Republic desktop audit · December 25, 2026

**Decision — hold production.** The tested line runs from [#870](https://github.com/QuanKing20/Republic/pull/870) through #871 to #872 at `f6da4ca827f8ae85136c165324ed4c7ce45fd56f`. Review the latest commit on this branch before promoting any build. This audit sampled gameplay, saves, packaging, team coordination and desktop screens. It does not certify every historical branch, every career path or artistic quality.

## What the screenshots caught

Chromium 131, Ohio Democrat, seed 45123, eight quarters, 1280 × 720. Before is #871. After includes #872 and this fix. Each pair uses the same scripted career and real navigation buttons.

| Before | After |
| --- | --- |
| [![Story buttons obscure the titles](beforeStories.png)](beforeStories.png) | [![Titles and deadlines visible](stackStories.png)](stackStories.png) |
| [![Empty leader frames](beforePeople.png)](beforePeople.png) | [![Leadership portraits visible](stackPeople.png)](stackPeople.png) |

The Stories hit targets inherited an opaque fill. They now remain transparent with a light hover and focus treatment. The People header selector hid nested portrait images together with background art. Restricting it to direct children restores the existing faces. No portrait, identity, simulation or save data changed in this patch.

The previous graphics audit returned 90 passes while rendering Office for Chamber and Nation in all six configurations. It assigned display labels to the route variable, ignored navigation timeouts and explicitly looked for the Office career graphic. That covered only 13 distinct destinations per configuration. The repair clicks the sidebar, verifies active navigation and the actual screen key, checks the legislative workspace and national comparison, decodes visible leader portraits and checks the story overlays. The layout gate still cannot judge narrative coherence, typography or visual appeal. Inspect captures before approval.

## Where progress stands

- Main remained at `0755c88` from December 8. At the initial GitHub snapshot 666 PRs were open, 642 drafts, 37 targeting main. 67 merges targeted `claude/integration-preview-1224`. Counts change during active development. Stacked PRs include repeated work, so counting PRs as features or completion percentage would mislead.
- #870 hosted tests [passed](https://github.com/QuanKing20/Republic/actions/runs/51874104081). #871 hosted tests [passed](https://github.com/QuanKing20/Republic/actions/runs/51874806473). Neither had a formal GitHub review at inspection. Skipped workflow entries carry no approval. The historical CH76 gate is also called inside regression shards.
- #353's [older failure](https://github.com/QuanKing20/Republic/actions/runs/50384583835) was one of five careers holding office against a minimum of two. The unchanged root holdout passed four tests on #871. The added preview replay reached quarter 64 for all five, with 21 wins from 26 elections and three careers in office. Each final save reloaded byte-for-byte. Five deterministic examples establish regression coverage, not balance across every state.
- 60 of the 63 root JavaScript filenames have different contents in the desktop simulation directory. The preview has another 41 JavaScript files. Root tests and desktop tests must retain separate results. Never overwrite either tree wholesale.
- The #872 package with these CSS changes served all 2,096 inventory entries, 97,168,831 bytes. The portrait directory has 1,883 byte-distinct WebP files taking 90,667,222 bytes. File hashes cannot establish distinct likenesses. Preserve identity mappings and measure actual decode and first-paint cost before attempting asset conversions.
- The #857 reader and #864 worker branch contain the same inbox reader at the inspected revisions. Issue #856 showed a Buff 2 acknowledgement and a local QA acknowledgement. This is evidence of specific handoffs. It does not establish continuous operation on the owner's PC or a completed review from both developers.

## Integration order

1. Pin one desktop commit in #65. Record branch, base, commit, launcher inventory, test commands, review and screenshot links in #63. Count repeated worker reports on the same commit and inventory as one build. Acknowledgement, completed work and independent verification are separate states.
2. Independently replay this stack. Run `node candidate-qa/desktop-review.cjs` with an idle machine and a free preview port. It checks the committed inventory first, then runs browser, simulation, recovery and roster suites serially. Any failing suite returns a nonzero exit. Use `node candidate-qa/ch154a-packaged-graphics.cjs --strict-profile --out PATH` for screenshots. Keep root regression and Windows checks as separate requirements.
3. Keep #859 separate until its political assumptions and fixtures are reviewed. An isolated Git merge simulation against #872 using their common base `a1a85960` found conflicts in `tests/chamber-swing.test.js`, the inventory and launcher. Retain both browser coverage and the deterministic chamber-change assertions. Rebuild the inventory from the combined sources, refresh the launcher pin, and rerun chamber, budget, election and career tests. Verify treatment of vacancies and independents before accepting majority counts.
4. Classify older PRs by ancestry, equivalent patches, partially incorporated changes and outstanding unique work. Review the last two groups manually before closing anything. Keep tooling separate from the game release. No branch cleanup or production merge was performed.
