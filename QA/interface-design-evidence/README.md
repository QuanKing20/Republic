# Shared interface verification

[Interface design system PR #133](https://github.com/QuanKing20/Republic/pull/133) was tested on Windows Chromium from head `0f42acef5c632eeea5900ac5b7e3fbd3bdae91cf` and on Linux Chromium from GitHub’s synthetic PR tree `b778450af9661cdfd50a7bb5cd318f4f1d7a25c2`. The matched Linux baseline was main `0746cf2b3eb75864a3e994b183baa9449dafe8b9`. Review the [screen-by-screen standard](https://github.com/QuanKing20/Republic/blob/0f42acef5c632eeea5900ac5b7e3fbd3bdae91cf/docs/INTERFACE-DESIGN.md) for implementation guidance and research.

## Matched browser samples

| Screen | Baseline | Candidate |
| --- | --- | --- |
| Office at 390px | [Before](before-mobile-Office.png) | [After](after-mobile-Office.png) |
| Economy at 1440px | [Before](before-desktop-Economy.png) | [After](after-desktop-Economy.png) |
| State House at 140% text | [Before](before-text140-Legislature.png) | [After](after-text140-Legislature.png) |

The first two show the shared shell on the legacy main branch. The separate Office PR carries the full painted Office and role-specific career layout.

## Measured results

- The Windows and hosted Linux matrices each passed 75 screen/layout checks on 15 screens with no page errors. The candidate’s quarter action advanced the clock exactly one quarter in each of the five tested configurations.
- On Linux at 320px, the fixed bar measured 175px and now has 187px reserved. At 390px and 320px, the shared quarter controls fit their available width and meet the 44px project target in the test.
- The common desktop scene title grew from 36px to 72px at 200% text. Clear layout remains a separate check from size. Four existing screen-specific content overflows at 320px were reduced and remain at Office, Elections, Legislature, and Energy.
- The scratch tree `cdbab286c2d7b38a048f9c0d4cc53fb8c0190822` combined this design PR, current main, and the Office repair at `3760466`. It passed the 75-case matrix against the Office repair baseline. The earlier scratch tree with identical Office handlers passed its 70 keyboard checks.
- Local regression passed 735/735. [Hosted regression](https://github.com/QuanKing20/Republic/actions/runs/47712698827), [quick QA](https://github.com/QuanKing20/Republic/actions/runs/47712698867), [Windows compatibility](https://github.com/QuanKing20/Republic/actions/runs/47712698840), and [hosted browser comparison](https://github.com/QuanKing20/Republic/actions/runs/47712698854) passed. Broader integrated QA and independent review remain separate merge gates.

[Linux baseline measurements](linux-before.json) · [Linux candidate measurements](linux-after.json) · [Windows candidate measurements](windows-after.json)
