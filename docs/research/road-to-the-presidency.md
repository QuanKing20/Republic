# How hard the road to the presidency is (opened 2027-01-02)

Question: a script that always runs for the next office became President in every 40-year career. Which step was too easy, and what should it be?

## Sources
| Source | Opened | Used for |
|---|---|---|
| Pew Research Center, 14 Feb 2007, [How reliable are the early presidential polls?](https://www.pewresearch.org/politics/2007/02/14/how-reliable-are-the-early-presidential-polls/) | 2026-12-28 (moving-up.md) | Early leaders won 10 of 15 open nominations (67%). |
| Roll Call, 26 Feb 2019, [Can a senator be nominated and win the White House?](https://rollcall.com/2019/02/26/can-a-senator-be-nominated-and-win-the-white-house/) | 2027-01-02, by a page-reading tool | Of 30 major-party nominees since 1960, 8 were last senators and 2 of them won; 6 were last governors and 4 of them won. |
| Congressional Research Service, [Membership of the 119th Congress, R48535](https://www.everycrsreport.com/reports/R48535.html) | 2027-01-02, by a page-reading tool | Of the senators, 45 had served in the U.S. House, 12 as governor, 41 in a state legislature. So a Senate nomination draws known figures. |
| Wikipedia, [2020 Democratic presidential primaries](https://en.wikipedia.org/wiki/2020_Democratic_Party_presidential_primaries) | 2027-01-02, by a page-reading tool | 29 major candidates. The game has five. |
| HISTORY, [Franklin Pierce is first sitting president denied nomination for second term](https://www.history.com/this-day-in-history/june-6/franklin-pierce-first-sitting-president-denied-nomination-for-second-term) | 2027-01-02, by a page-reading tool | Pierce (1856) is the only elected president who sought renomination and was refused. |
| Volden and Wiseman, table A1 (moving-up.md) | 2026-12-29 | 52% of 1,191 state legislators who ran for the U.S. House won the primary, 26% the seat. |

Seen only in a search summary, **not opened** (the page now redirects): FiveThirtyEight counted 17% of governors and 9% of senators who ran since 1972 as winning the nomination. Those are all candidates, most of them long shots. Nothing in the game rests on it.

## The target
A well-prepared front-runner: about two in three to be nominated, about even in November, so about **one try in three**. The long-term climber gets two or three tries in 40 years and does not always reach the Senate, which comes to **about half of careers**. That last step is our arithmetic, not a published figure.

## What was wrong
Measured race by race in 12 careers: President in 12 of 12; nominated in 22 of 25 tries; U.S. Senate won in 22 of 26.
1. **Momentum never ended.** A primary win gives momentum for the next round. It was kept on the person for life, so a senator brought about 3 points of it, from every primary since the State House, into the presidential race. That was a fault in the code, in every copy.
2. **Only the player had supporters.** The player's side averaged nearly the full 3 points of endorsements; a rival for President or senator had about none, in the primary and in November.
3. **Only the player had a record.** Laws, years in office and interest groups counted for the player in November. An opponent with ten years in office got nothing.
4. **Meeting the party's checklist was a bonus** worth up to .75 in a primary, on top of the record it is made of. Rivals never got it.
5. **A Senate nomination had one unknown opponent.**
6. In the joined game, **only the player held town halls** ("Campaign reach", 2 to 3.5 points).

## Rules now (`contest.js`)
- Momentum is kept in the race (`cs(C,c).mo`), not on the person.
- `HOMEBACK`: rivals in a primary for President or the Senate start with supporters of their own. `PARTYBACK`: once nominated for President, senator or governor, the player's November opponent has the party's leaders behind them.
- A party's officials stay with its own sitting president or senator, so challengers inside that party get no `HOMEBACK`. Without this an idle President was renominated in 4 of 32 careers; with it, 27 of 32, the same as before this work. Five of 32 is still more often than history, where it happened once; those Presidents did not campaign at all. Presidents who campaigned were renominated in all 22 careers measured.
- `rivalRecord`: "Opponent's record", up to 1.4 points for President (2.6 until the approval work of the same day, see below) and 1.5 for senator and governor, by years in office. A sitting opponent is left out, because "Incumbent's record" already counts theirs.
- `stdTerm`: a full checklist is worth 0; a thin one still costs.
- `senateRivals`: two rivals join a Senate primary unless a sitting senator of the party is in it. House members from the state who want the seat come first.
- `RIVMEET`: nominees for President, senator and governor hold town halls in the fall.
- The defeat card says what hurt most and what the player could do better (`lossWhy`, career.js). Chance is never listed as a reason.

## Simplifications and judgments
- The sizes of all of these are judgments, set to reach the target above.
- A rival's supporters are a number, not named people.
- Races for the State House, State Senate and U.S. House keep their older, separately measured odds. Races between two other people are unchanged.
- No limit on the number of tries. A career ends only by choice or from about age 77 (the ending is separate work).

## Measured odds
Measured 2027-01-02 on the joined copy of the game: whole careers of 40 years, start at age 30 in a seat that leans the player's way, played by a script that always runs for the next office up (the same script as the finish-line check). Two separate sets of careers were played; nothing was changed between them.

| | First set (24) | Second set (24) | Both (48) |
|---|---|---|---|
| Became President | 12 | 14 | 26 (54%) |
| Tries for President | 57 | 47 | 104 |
| ... nominated | 37 | 25 | 62 (60% of tries) |
| ... elected | 14 | 14 | 28 (27% of tries, 45% of nominations) |
| Tries for the U.S. Senate, elected | 37 of 58 | 50 of 57 | 87 of 115 (76%) |
| Sitting President re-elected | 4 of 10 | 7 of 12 | 11 of 22 |

Before the change, on the same joined copy and the first 16 of the same careers, the script became President in 15 of 16: 16 of 28 tries for President won (57%), 26 of 28 tries for the U.S. Senate, and 13 of 15 sitting terms defended. Our own copy before joining gave 12 of 12, and the finish-line check 15 of 15.

A slower script (starts as a citizen, waits for good openings) became President in 1 of 16 careers. It was 2 of 8 before. It seldom tries: 8 tries for President in 16 careers.

What this does not show: a script campaigns every quarter without tiring, but it does not read the race, pick its moment or repair a weakness the defeat card names. A careful person may do better and a casual one will do worse. With 48 careers, 54% could honestly be anything from about 40% to 68%.

The first set was played again after the correction for a party's own sitting president: 12 of 24 again.

## Measured again after the approval work (2027-01-02)
Small laws no longer earn a member of Congress the credit of a big one ([governor-approval.md](governor-approval.md), [law-effects.md](law-effects.md)). That took about .9 of a point off the player's "Public record" in a race for President, and the climb became slower. Same script, 40 years, 24 careers in each set.
| | President |
|---|---|
| Joined copy with the rivals above, before the approval work | 15 and 14 of 24 |
| With the approval work, nothing else changed | 8 and 8 of 24 |
| With `RIVREC` for President at 1.4 | 6 and 10 of 24 |
| And rivals' record in a presidential primary at .8, not 1 (`recTerm`) | 11 and 11 of 24, on two new sets |

The last row is what ships: 22 of 48, near the goal of half. The rivals' two figures were set against a player who was credited too much, so they came down with the credit. Both are judgments fitted to the goal. A sitting President won again in 4 of 19 careers in the last row and 21 of 50 over all sets with the approval work, against 14 of 29 before. The slower script: 0 of 12.

## Fresh batches (2027-01-02, later)
With the state map, the President's jobs and the even seats corrected (`state-lean-2024.md`, `presidential-approval.md`, `even-seats.md`), 48 new careers gave 20 Presidents. After the limit on even seats was softened (it changes margins, not winners) 48 others gave 25. With the 48 before: 67 of 144, or 47%; by luck alone the true figure could lie between about 38% and 55%. Tries for President won in the two new batches: 52 of 198.
A sitting President won again in 14 of 39 of these careers, 21 of 50 before. The script only campaigns; it does not govern for approval. Real sitting Presidents do better; see the next lines for the cause.

With a party behind its own President (`presidential-reelection.md`, same day): 22 of 48 new careers, 24 of 102 tries for President, and a sitting President won again in 11 of 18. Over all four batches: 89 of 192, or 46%.
