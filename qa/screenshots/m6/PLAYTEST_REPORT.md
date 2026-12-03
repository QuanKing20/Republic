# Milestone 6 gameplay playtest (graphical, Playwright)

Run: `NODE_PATH=$(npm root -g) node tools/playtest-m6.js` (screenshots in `screenshots/m6/`, log in `playtest-log.txt`). The script drives the real interface; the only shortcut is a state edit that grants "years, laws and allies" so that higher offices are unlocked (earning them takes real play) and, in scenario B, a hidden-noise nudge to force a loss/win.

## A. Competitive primary and general election (U.S. House, Ohio Democrat)
- Declared for the U.S. House; the district's incumbent was a Democrat, so the **primary was real**: the player challenged `Taylor Osei`, a front-runner with a hidden weak point. After fundraising, a hired campaign manager, record ads, field work, a suburban appearance, town halls and one endorsement request the primary went **52.4% to 47.6%** (screens A2-A5). Primary result and withdrawals are shown round by round.
- Debate and the final weeks: contrast ads, record ads, polling ±5.5 points with named "what moved" causes (A7-A8). Election night showed reporting progress with the early lead changing as suburban and urban precincts came in; the player won (A9).
- Findings: the activities panel is dense but readable; costs are visible on buttons; money without time (slots) or time without money both leave you exposed. Opponent weakness stays "unknown" until town halls or a pollster, which made the contrast-ad choice a real gamble.

## B. Losing office and recovering
- Defending the State House seat with no money and a bad draw, the player lost (B2): `You lose the state legislative seat race`, record retained, `lost=1`, career log "Lost the 2028 race". The winner is a named person who now remembers the player as a rival (People → Former & candidates, B3).
- A new campaign opened for 2030 (B5); the player won back the seat with a "Comeback" milestone (B6).

## C. Presidential campaign
- Unlocking the presidency required a major office or national profile; once unlocked the HQ shows projected electoral votes, battleground states with per-state ad and attack buttons and national costs in the hundreds of thousands (C1-C2). The player lost the nomination in this run to strong rivals (`Victor Voss`, `Priya Alvarez`), i.e. the nomination is genuinely hard and the player ended out of office (C4-C5).

## Bugs found and fixed while playtesting
- Candidate name clash `statusOf`, `Advance a quarter` locator, "u.s. house" lower-casing, "Your own standing: 100%" shown in uncontested primaries, outsider gubernatorial hopefuls lacking `st` for federal seats, promoted members leaving vacancies without seat attributes, save/load breaking candidate identity (now rebound).

## Remaining rough edges
- Presidential primaries are brutal for a single-slot-per-quarter player; consider more early money. Endorsement gain is not shown numerically per person. No explicit bid action for committee chair or party leader yet.
