# Last months in office
Source for the rule: the seat is held until the winner is sworn in (U.S. Const. Art. I and the states' own terms; opened 2026-12-28 via the game's own calendar, which already holds the seat after a lost primary). Simplification: the game swaps the seat at election night, so the chapter runs in the 4 quarters before it. Goodbyes in PR 1053 (farewell.js) covers other people leaving; this covers the player leaving.

## The open seat of a retiring player (added 2026-12-28)

**What the game does.** When members of the game's own chambers retire, die or are term-limited out, their seats are open races: both parties name a nominee and `vs()` (district lean, the national tide, ideology fit, money, local factors) decides (`chamberRace` in `src/campaign.js`). Until this change a retiring *player's* seat was skipped by that race and filled by a newcomer of the player's own party, so the seat could never flip. It now runs through the same path (`ltOpen`, `ltBackPrimary`). The player's endorsement of a former officeholder is worth a little in the party's primary (a fixed bonus of .18 on the primary score, plus noise, so it can fail) and, if the person wins the nomination, half a point in November (`ex` term "Outgoing member’s endorsement"). Without an endorsement the race still runs.

**Measured in the game (2026-12-28, 10 states, seeds 40-49 for the members; 60 and 80 seeds for the player).** Share of retiring members' seats won by the other party, by the retiring party's lean in the district (points, own party positive):

| Lean for the retiring party | Seats | Flipped |
|---|---|---|
| 10 or more | 1,663 | 0% |
| 3 to 10 | 339 | 13% |
| -3 to 3 | 176 | 44% |
| -10 to -3 | 9 | 89% |
| All | 2,187 | 6% |

The player's own retiring seat, same districts and the same function: 10 or more 0% (20 seats), -3 to 3 40% (20), -10 to -3 80% (5), 10 against 100% (15). Within 10 points either way, 52% flipped without a backed candidate (42 of 80) and 48% with one (32 of 66); the backed person won the primary in 60 of 66 and held the seat in 33. The endorsement is a small advantage, not a certain win.

**Real open seats (background; nothing here is a number the game uses).** Ballotpedia's 2022 U.S. House pages count 68 open seats; 36 were held by Democrats and 27 by Republicans (five new), and afterwards the parties held 30 and 38 of them (https://ballotpedia.org/Election_results,_2022:_U.S._Congress, https://ballotpedia.org/United_States_House_of_Representatives_elections,_2022, read as search excerpts on 2026-12-28), so at least 6 of the 63 seats with a prior holder changed hands, about one in ten. Multistate's open-seat tracker states that open seats are "disproportionately likely to flip" but gives no counts in its text (https://www.multistate.us/elections/open-seats, opened 2026-12-28). A Marquette Law blog post counts Wisconsin Assembly flips of 1.8% to 8.8% of seats per decade without splitting open seats (https://law.marquette.edu/facultyblog/2024/page/10, opened 2026-12-28). The game's all-seats rate of 6% sits inside that range; the lean table shows why: most seats are lopsided, and open seats flip when the lean is under about 10 points. The pages with exact open-seat flip rates were not readable, so the match is a range check, not a calibration.

**Simplifications.** A player who runs for another office still has the old seat filled by a newcomer of their own party (no race); a player who loses their own primary is handled by the contest engine as before. The backed person must be a former officeholder of the player's state and party who is in the people pool; with none there is no card and the party's own nominee runs.

### Running for another office
A player whose seat is on the ballot while they run for a different office leaves the seat the same way as one who retires: it is an open-seat race (`ltOpen` no longer requires sitting out, only that the player is not seeking the seat). Checked in `tests/last-term.test.js` (lopsided Democratic and Republican districts go to the party the district leans to). Simplification: the player's departing endorsement applies only when the player named a successor in the last-months card.

## The transition briefing (2026-12-28)
Every President or governor who leaves at an election gets one card once the results are in: retired, term-limited, beaten in the primary, beaten in November, or elected to another office. It names the person who now holds the office and counts what is handed on (departments, vacancies, orders in force, bills waiting, open cases). Giving the briefing is remembered by the successor. Before this it hung on the nominee of the player's own primary, so only a primary loser ever saw it.
- Source, opened 2026-12-28: https://en.wikipedia.org/wiki/United_States_presidential_transition. The transition formally starts when an apparent winner is declared and runs until inauguration day, so the card comes after the election and is for the winner, not for a nominee.
- A term-limited officeholder is now told which rule keeps them from running, not that they failed to file.
- Simplifications: the 72 to 78 days of a transition are one quarter and one decision, because the game moves by quarters; governors get the same card. Someone convicted and removed from office gets no card, because they leave the same day.
- Nominations, rules and budget papers of the lost office leave the desk on election night; before, a former President could still be asked to answer them for one quarter. A lawsuit over a measure stays until the court takes it up, as before.
