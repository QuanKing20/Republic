# How a political career ends

Read before changing `desktop-preview/src/ending.js`. All sources were opened on 2027-01-02.

## What the sources say

| Question | Finding | Source |
| --- | --- | --- |
| How likely is death within a year at each age? | Whole population, United States, 2022: 2.0% at 70, 3.0% at 75, 5.1% at 80, 8.6% at 85, 14.8% at 90, 24.1% at 95, 33.0% at 99. Years left on average: 12.0 at 75, 8.9 at 80, 6.4 at 85, 4.4 at 90. | National Center for Health Statistics, *United States Life Tables, 2022*, National Vital Statistics Reports vol. 74 no. 2 (April 8, 2025), table 1: https://www.cdc.gov/nchs/data/nvsr/nvsr74/nvsr74-02.pdf |
| How old are members of Congress who simply stop? | Of those leaving in 2026 who did not seek another office, the median senator was over 70 and the median representative 67. | Associated Press, January 17, 2026: https://www.pbs.org/newshour/politics/ap-analysis-shows-10-of-u-s-house-members-have-announced-theyre-not-running-for-reelection |
| Do people die in office? | Yes. From 1973 to 2012, 84 members of Congress did: 69 representatives and 15 senators. | Congressional Research Service RL34347: https://www.everycrsreport.com/files/20120425_RL34347_48ab1e6c25d08321277797189167cb7d5d60f8c0.html |
| What do they do next? | Of 84 people who left the 118th Congress, 54 took new work, 18 retired, 6 ran again and 4 died. | Roll Call, July 31, 2025: https://rollcall.com/2025/07/31/where-are-they-now-happily-often-anyplace-but-here/ |
| What happens to their papers? | A member's personal papers "remain the property of the Member", and many give them to an archive, "often in a home state". | National Archives, Center for Legislative Archives: https://www.archives.gov/legislative/research/getting-started/personal-papers-members-congress |
| And a President's? | They are publicly owned, and pass to the Archivist of the United States as soon as the President leaves office. | National Archives, Presidential Records Act: https://www.archives.gov/presidential-libraries/laws/1978-act.html |

## What the game does

1. **Retire.** History, Your career, "Retire". On any day, in or out of office. Nothing happens before the gold button.
2. **Serve out the term.** The player keeps the desk, does not run again, and the career ends after the successor is sworn in. It can be taken back. A nominee has to wait for the election, as in `setRun()`.
3. **Age.** From 75 the game draws once, from the table above, how many years are left to somebody of that age. The last two are spent at home, so the career ends then. Two warnings come first: at least ten quarters before the end, and again four quarters before. Resting one schedule slot a quarter buys six quarters, once. Announcing a last term after the second warning lets the player finish it.
4. **Dying in office** can only happen to a player who was warned twice and chose to stay in office.
5. **The closing page** is an edition of The Capitol Ledger about the career, read from the record. Nothing in it is invented except the last paragraph, "Where (name) is now".

`tick()` never ends a career, so simulations of idle worlds are not affected. Only the player's own button (`nq()`) does.

## Simplifications, and why

- No career ends through health before 75. Younger people do fall ill, but an ending that nobody saw coming would take a career away for no reason the player could act on.
- The table is for everybody, not for politicians, who live longer than average. We found no official table for them.
- One table for women and men, because the game does not ask.
- Above 99 the yearly chance stays at 33%. The published table stops there with an open group.
- "The last two years are spent at home" and "35% die at the desk if they insist on staying" are our judgment, not statistics. So are the ten quarters of warning: they give a player who opens an old career at 90 or 100 time to finish things.
- Who fills the seat after a resignation is not played out, because the career is over.

Checked by `tests/career-ending.test.js`.
