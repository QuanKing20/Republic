# Milestone 7 playtest report

**Method.** `tools/playtest-m7.js` plays through the real on-screen controls in Chromium (seed 7, Pennsylvania Democrat, 22 years). It never edits game state: no injected relationships, money, experience, accomplishments or election results. It only reads state to write the log. The executive and court screens were inspected in a separate, clearly scripted scenario (`tools/playtest-m7-exec.js`, `screenshots/m7/exec/`), which puts the player into the governor's mansion and the Oval Office for four quarters.

**Natural run result.** Elected state representative (2028), first law in year 4–5, won U.S. House (2034), ran for governor and lost the primary (2042, left the seat), returned to the House, then won a U.S. Senate seat (2048). About 20 years of play. The ladder is achievable through play, but only with steady bill work.

## What was boring, confusing, repetitive or unrealistic

| # | Finding | Status |
|---|---|---|
| 1 | **Unreachable ladder.** After 8 years of active play no colleague was above relationship +7; the "colleagues who back you" gate (relationship ≥ 15) was never met, so a legislator could never move up. | **Fixed.** Enacting your bill now warms the members who carried it, yes votes on your bills count for more, and the gate counts colleagues at 8+. Tests added. The first step up now comes after about 6 years. |
| 2 | **Slow first law.** First law only after 4–5 years; bills die in the Senate if the sponsor does not work the second chamber. The Office "Your bills" list is the way in, but it is easy to miss. | Left as is (realistic); the Office list already links to each bill. Candidate for a "your bill moved to the Senate" inbox nudge. |
| 3 | **Repetitive Capitol buzz.** Six identical "X won Y's vote and now owes a favour" lines. | **Fixed.** At most two vote-trading lines; the rest collapse into a count. Test added. |
| 4 | **Moving downward.** A U.S. Representative could file for State Senate / U.S. House. | **Fixed.** The ballot list only offers offices above your own. Test added. |
| 5 | **Banner layout.** The new Mansion/Oval Office banner clashed with an older `.hero` style: the scene filled 80% of the width and the title sat on the artwork. | **Fixed.** Renamed to `.xhero`, full width, with a text scrim. |
| 6 | **Money barely matters in a friendly seat.** The player won the House 64–36 with $0 raised because partisan lean and ideology fit carried it. Competitive seats and primaries do need the campaign. | Known; realistic for safe seats. Seat competitiveness varies by state and year. |
| 7 | **Executive screens work as a hand-over desk.** Decisions at the top, cabinet with performance, orders with legal authority, courts with named justices and a live docket. | Fine. |

## Is higher office achievable through enjoyable play?
Yes, up to the U.S. Senate in about 20 years with a simple bot that does not use endorsements, polling staff or deals. Governor needs a statewide profile; the bot lost a governor primary. The presidency was not reached by the bot (needs governor/senator plus national recognition), which is intended. A real player using the HQ tools should be faster than the bot.

## Still rough
- Early years (before the first law) are quiet: mostly constituent letters and drafting.
- Election-night summaries are good, but several nights repeat "X retires, Y wins the open seat" phrasing.
- Campaign money stays at $0 unless the player fundraises; the bot rarely did.
