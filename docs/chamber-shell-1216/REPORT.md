# Chamber 08 report: pre-handoff visual critique

Method: same pinned career (seed 21, Dana Whitfield, Ohio) rendered in each shell. Images in `qa/shell-1216/`: `compare-*.jpg` (Current | A | B), `s-<role>-<tab>-v<variant>-<size>.jpg` (Office, People, Courts, Legislature at 1280x720 and 1440x900 for governor and citizen), `zoom-*.jpg`. I opened and inspected the comparison, Office, Courts, Legislature and zoom images; the remaining sizes and roles were checked through measurements (`matrix-final.json`), not by eye. Test passing is functional evidence only; the visual judgments below are mine and need the owner's eyes.

## Research applied
- Paradox's Victoria 3 UX patch cut non-actionable notifications by about half and made top-bar figures clickable summaries with drill-down ([dev diary 74](https://admin-forum.paradoxplaza.com/forum/developer-diary/victoria-3-dev-diary-74-ux-improvements.1567815/page-3), [coverage](https://www.gamepressure.com/newsroom/victoria-3-expects-overhauled-interface-players-praise-changes/z150d8)). Applied: strip shows summaries; one decision signal; detail stays on the screens.
- "Detailed yet Approachable" pillar ([dev diary 30](https://forum.paradoxplaza.com/forum/developer-diary/victoria-3-dev-diary-30-user-interface-overview.1507166/post-28024475)). Applied: A names everything; B hides names until asked.
- WCAG 2.2 AA: 4.5:1 text contrast, 24 px minimum target (1.4.3, 2.5.8). WCAG sets no font minimum; the 12 px floor is the project's own rule from audit PR 268 (search results were secondary sources, verify against w3.org).
- Genre fact from experience, not a source: strategy UIs keep time controls in a fixed, always-visible place; both variants keep them in view without covering content.

## Findings
| ID | Finding | Severity | Resolution |
|---|---|---|---|
| C-1 | Current: status band 94-104 px plus 72 px bar; 10.5-11 px labels in rail and strip (`matrix` SMALL) | High | Fixed in A and B: 57/49 and 52 px; 12 px floor |
| C-2 | Current Economy item clipped at 1280x720 rail | Medium | Fixed in A (30 px items, footer row) and B |
| C-3 | A at 1280: metric labels and role line ellipsized | Medium | Fixed (sub hidden under 1360 px, columns rebalanced); matrix shows no clipping |
| C-4 | B at 1280/1440: pills ellipsized, date collided with metrics, chip text widened cluster | High | Fixed by sentence-case labels, count-only chip under 1600, `+1 year`, reserved width |
| C-5 | B icon-only rail loses group names until hover | Medium | Accepted trade for width; dividers mark groups, tooltips and aria-labels remain. Owner to judge |
| C-6 | Under 760 px (200 percent zoom on 1440) variants fall back to the old responsive shell, 235 px content | Medium | Deferred: mobile is out of scope; desktop 150 percent is covered |
| C-7 | B count-only chip ("8") is terse at 1440 | Low | Deferred; the rail badge and tooltip repeat it |
| C-8 | Accent only recolors chrome; painted cards keep gold, so the role identity is partial | Low | Deferred to the screen owners |
| C-9 | Governor brick and president gold read similar in B's button | Low | Deferred to owner preference |
| C-10 | Hover-opened B rail overlays content (no push) | Low | Intentional; avoids layout shift |

## Honest limits
Hosted CI not awaited. Full suite run locally: see PR body for the final count; `career-holdout` fails on this base independent of this change (FB2 career recovery). Only Chromium on Linux was tested; no screen reader, no Windows high-contrast pass. A and B are alternatives; nothing is selected. Owner acceptance is not claimed.
