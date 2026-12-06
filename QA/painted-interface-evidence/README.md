# Painted Republic interface comparisons

This is the painted game approved in [Office PR #132](https://github.com/QuanKing20/Republic/pull/132), with the shared interface changes from [PR #134](https://github.com/QuanKing20/Republic/pull/134). The before revision is `37604662f65113d80c6ee315365701a4f619e3eb`. The after revision is `d361c64c29588cbe3afbbb799d5d80b2bca3501f`. The earlier #133 screenshots came from legacy main. That draft is superseded.

| Painted screen | Before | After |
| --- | --- | --- |
| President’s Oval Office | [Before](before-president.png) | [After](after-president.png) |
| Mobile citizen Office | [Before](before-citizen-mobile.png) | [After](after-citizen-mobile.png) |
| Economy | [Before](before-economy.png) | [After](after-economy.png) |
| Press | [Before](before-press.png) | [After](after-press.png) |
| Elections | [Before](before-elections.png) | [After](after-elections.png) |

The same seed and fixtures were used on each side. The seven-role Office capture includes controlled scenarios for senator, governor, president and former official. Desktop, mobile and 140% text were captured for all seven roles. The broader shell comparison tested 15 screens at five configurations.

- The browser comparison preserved the source paths of the decoded painted scenes and selected curated portraits. The Office captures also matched portrait sizes, quarter, inbox count, and bill count.
- Economy scales from 36px at 100% to 72px at 200% text. Press and Elections each scale from 41px to 82px. The desktop composition and artwork remain specific to the screen.
- The test checks that a working mobile command bar stays compact. The shell measures the bar height when reserving space beneath content.
- Energy retains the legacy body overflow at 320px. The shared shell reduces it; the screen-specific table layout still needs attention. Independent visual review and integrated QA remain merge gates.

[Before browser metrics](matrix-before.json) · [After browser metrics](matrix-after.json) · [Seven-role Office metrics](office-after.json) · [Design standard and research](https://github.com/QuanKing20/Republic/blob/d361c64c29588cbe3afbbb799d5d80b2bca3501f/docs/INTERFACE-DESIGN.md)
