# Starting party split of the state chambers

**Review status.** These are starting scenarios for fictional careers. A second statewide dataset now checks every modeled split. Legislative seating, vacancies and caucus agreements can change. A projection cannot certify a seated legislature.

## Independent comparison on December 25, 2026

I compared all 99 chambers against [MultiState's December 5 projection](https://www.multistate.us/resources/2027-governors-and-legislatures-projected). The comparison used the Democratic, Republican, other and vacant columns, with Nebraska's single chamber mapped to H. The source counts agreed exactly for 90 chambers before modeling. The following nine required a closer look.

| Chambers | Reconciliation |
| --- | --- |
| AR, FL and TN Senates | Allocating the projection’s vacancies and other seats to the larger party gives the same modeled split in each case. |
| VT Senate and House | The sources classify some non-Republicans differently. The two-bloc conversion gives the same results in both chambers. |
| AK House and Senate | The game uses the organizing coalitions. D represents a coalition with [25 House members](https://alaskabeacon.com/2026/12/03/alaska-house-of-representatives-coalition-majority-stays-at-25-members-after-recounts/) and [11 senators](https://alaskabeacon.com/2026/11/14/alaska-senates-coalition-majority-shrinks-to-bare-minimum-as-three-republicans-leave/). Treating these as literal party memberships would misrepresent both bodies. |
| LA Senate | [Cleo Fields won the December special election](https://lailluminator.com/2026/12/14/fields-louisiana-senate/), filling the vacancy in the projection. Use 11 D and 28 R. |
| MS Senate | The [Senate's November 17 roster](https://billstatus.ls.state.ms.us/members/s_roster.pdf) lists 17 D, 33 R and two vacancies, districts 33 and 34. [Johnny DuPree won district 34](https://magnoliatribune.com/2026/12/23/dupree-wins-senate-district-34-special-election/) while already representing district 45. Counting him once gives 17 D. [District 33 has a spring election](https://www.wtok.com/2026/12/16/special-election-set-senate-district-33/). The roster snapshot and projection differ on vacancies but both yield 17 D and 35 R under the game rule. The prior game counted 18 D. Recheck against the January roster by February 1. |

Run `node --test tests/real-state-chambers.test.js` to compare with the fixed, independently converted projection. Only the two Alaska chambers and Louisiana Senate override the projected two-bloc numbers. For a refresh, compare the raw columns first, document changes and review the independent fixture separately from the runtime and facts. Use `node candidate-qa/desktop-cross-build.cjs /path/to/previous/desktop-preview` to check saved careers from both Mississippi parties.

## Original source review (December 25, 2026)
- Wikipedia, "Political party strength in U.S. states", table "U.S. state party control from Jan 3, 2027, as of December 2026": https://en.wikipedia.org/wiki/Political_party_strength_in_U.S._states . Gives the party and seat count of every State Senate and State House (all 50 states) for the legislatures seated in January 2027. Read as the raw page, parsed table by table; the raw numbers are in `desktop-preview/src/data.js` (`LEGSPLIT`).
- Wikipedia, "2026 United States state legislative elections", "Result" column of the electoral-predictions table: https://en.wikipedia.org/wiki/2026_United_States_state_legislative_elections . Used as a cross-check for the 87 chambers it covers (the chambers of states that had no 2026 race, or no race for that chamber, are not in it: Kansas, Louisiana, Mississippi, Nebraska, New Jersey, New Mexico and Virginia Senates, South Carolina Senate and the others the page leaves out).
- **Not opened:** Ballotpedia (the page returned no text), NCSL (HTTP 403) and the Ohio Senate's own site (no party column). This original pass did not confirm figures against an official or non-Wikipedia source. Both tables are one encyclopedia's compilation of the same results; the cross-check catches transcription errors, not errors in that compilation.

## Findings
- 99 chambers (49 bicameral states and Nebraska's single chamber). After the rule below, every chamber's total equals the game's chamber size (`SIZES`) except one: the party-strength table gives Illinois' Senate as 45 D to 15 R (60 seats; the Senate has 59). The results table gives 45 D to 14 R, which fits, so that figure is used.
- The two tables disagree by one or two seats in six chambers; control never differs: Florida Senate (27 R-13 D vs 26 R-13 D-1 other), Georgia House (92 D-88 R vs 91-89), Illinois Senate (above), Texas House (82 D-67 R-1 vacant vs 83-67), Vermont Senate (20-8-2 others vs 20-8-1-1) and Vermont House (102-38-10 vs 102-38-6-4). The party-strength table is used where it fits the chamber size.
- Notable results the game now reproduces: Democrats hold the Georgia House (92-88), the North Carolina House (71-48-1), the Texas House (83-67 with the vacancy) and the Pennsylvania Senate (26-24); Republicans hold the Georgia Senate (29-27) and the North Carolina Senate (26-24); Arizona's chambers are Democratic; Ohio's Senate is 22 R-11 D.

## Game rules (new games only)
- `legSeats(state, "S"|"H")` returns the Democratic and Republican seats. `H` is the lower chamber, or Nebraska's single chamber.
- The home state's House and Senate are built from fictional districts (`distBuild`). `legShift` moves every district's lean by one common amount until exactly the real number lean Democratic, `legParties` gives the seats their party by lean (highest first), and a seat within a hair of the line is nudged across it so label and district agree. The player's own seat keeps the player's party and the kind of district chosen on the setup screen (safe, competitive, uphill) in the shifted lean.
- Other states' legislatures are one abstract chamber each (`alLeg`): they now start with the real lower-house majority and a margin from its seat share. The upper chamber is not read for them.
- A game begun with this change carries `G.rl = 1`; saves without it keep the lean-based start and are never rebuilt (loading creates no people and uses no random numbers).

## Simplifications (also in `tests/facts/real-world-facts.json`)
- **Districts are fictional.** Chamber splits use the scenario above; boundaries, names and which district is safe are generated.
- **Independents, minor-party members and vacancies** are counted with the chamber's majority party. The game has two parties in a chamber; this never changes which party controls it. Alaska's bipartisan coalitions are the majority bloc, labelled Democratic (the real coalitions include Republicans). Nebraska's Legislature is nonpartisan: the game uses its de facto split (Republican 30, Democratic 18, one other counted with the majority = 31 R, 18 D).
- Governors, Congress and the other offices are not changed here (the same table lists them).

## Verification
Facts `legsplit.<state>.<chamber>` (99) carry the source and a review date of 2027-07-01 (2027-02-01 for MS Senate) (special elections and vacancies change the real splits). `tests/real-state-chambers.test.js` starts a game in every state and checks each chamber against the table.
