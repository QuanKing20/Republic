# The opening (everything before the first quarter)

Written 2026-12-28 for the redesign the owner asked for ("still needs a lot of work on that portrait and the starting menu in general").

## What was wrong, from playing it
- The title gave no reason to act and did not lead with the player's own career.
- The steps read as forms. The effect of a choice was at the bottom of the page or nowhere.
- Step 1 showed small faces and a small portrait; the person never felt like the subject.
- A new player had to answer six pages before seeing the game.

## How well-liked games open
Read as web search results on 2026-12-28 (the pages themselves were not opened in full):
- Crusader Kings III offers suggested rulers beside a free choice: https://www.pcgamesn.com/crusader-kings-3/best-ck3-start-characters, https://www.gamepressure.com/crusader-kings-3/starting-your-first-playthrough/zff0f3
- Baldur's Gate 3 has ready-made origin characters, and shows the resulting character as you choose: https://www.gamepressure.com/baldurs-gate-iii/character-creation/z0d2df
- Suzerain opens with a timeline of the character's life whose choices set the backstory: https://3rd-strike.com/?p=122426

## Rules of this design
1. The saved career is the title screen: face, name, office, date, in a painting of that kind of office.
2. Four ready-made people (`PR_PEOPLE`), invented names. The label describes the start by the seat setting and whether the person holds office; it is not a measured difficulty.
3. The portrait is full height on every step. Pointing at or focusing a face shows it large; choosing it keeps it.
4. The bar above the buttons (`prEffects`) shows only what the game really does. Goodwill is computed the way `newGame()` sets it, seats come from `LEGSPLIT`, ages from `MINAGE`, money and name recognition from `citizenStart`. Tests start real careers and compare.
5. Nothing before "Begin your career" draws from the seeded random stream or touches an open career.

## Simplifications
- For a start outside office the seat count says "about", because the holder of the player's district is drawn when the career begins and may belong to either party.
- The minimum ages for state house (21), governor and state senate are the game's own table; many states differ (docs/research/candidacy.md).
- The painted rooms illustrate a kind of office, not a particular building.

## Reports from a player's PC (bcc96774, 2026-12-28)
- "The chosen woman became a man on the next step": not reproduced. 333 clicks in that build (all 111 faces, at 30, at 54, and with a saved career) showed the chosen painting on the next step, and none of the 39 women with glasses looks like a man at any age. The nearest real fault was the first page and title after beginning. A test now covers every painting on every step.
- "Begin your career was grey but worked": real. The button turned grey after the first click while the world was built. It now says "Starting your career…".
- "Blank cells for a few seconds": the visible faces took 0.1 s here on a first start and 0.4 s with the processor slowed six times, so seconds were not reproduced. The first twenty are now fetched while the title is up, and a tile shows a plain figure until its painting is there.

## The five steps after the portrait (2026-12-28)
The owner asked for Identity, Politics, Background, Home state and Review "the same quality level as the portrait screen". Code: `src/steps.js`, `src/printart.js` (hand-drawn SVG, no generated pictures), `src/steps.css`. Each step is one printed thing in the colors of the player's party:
- Identity: a sample ballot with the typed name, and the same person at seven ages. Politics: a poster in each party's colors; each identity sits on a left-right line at its real average. Background: seven job prints and a card of promises. Home state: three ways to start, the map, a sheet of the state's figures from the game's own tables. Review: the campaign flyer, with Change beside every part.
- Ballot layout. Opened 2026-12-28: Ohio Revised Code 3505.03, https://codes.ohio.gov/ohio-revised-code/section-3505.03 (the office title heads its candidates; the party is in smaller type under the name). Seen only as search results, not opened: the federal Election Assistance Commission's field guide, https://www.eac.gov/sites/default/files/document_library/files/Field-Guide-Vol-01-20130620.pdf, and Ohio directive 2014-24, https://www.ohiosos.gov/assets/dir2014-24.pdf (oval left of the name, number of choices under the title, write-in line). Seen in search results; the layout is the game's own.
- Simplifications: the ballot is a generic sample headed "State Representative", without a party or an opponent, because state, party and start are chosen on later steps. The job and place prints illustrate a kind of work, not real places; the signs in them are invented.
- Figures on these pages come from the game's own tables: state houses led by each party from `LEGSPLIT` (Nebraska left out, it has one nonpartisan chamber; docs/research/state-chamber-splits.md), the map from each state's lean for president. A state can lean one way for president and elect the other party's legislature (Texas after 2026), so the map says which it shows.
- The caucus named on Politics and Review is the one the career assigns (`facOf`). Before, the pages used other limits and named a wrong caucus for three of ten identities. Goodwill on Politics counts beliefs only; Background adds the job.
- A job suggests its own field as a promise until the player touches the promises; after that another job no longer changes them. Trying an identity keeps answers given by hand ("Your own mix" brings them back).
- Scored by reviewers who did not do the work, 0 to 4: see docs/SCREEN-CHECKLIST.md when that list lands.
- The owner approved this style on 2026-12-28 and asked for four corrections, all made: every identity card in full at 1440x900 and 1280x720, with "More below" beside Back where it covers nothing; a larger map, and every share on one scale and in one color (45% fills a bar); ages past 70 shown normally, with the ages a career can start at; one portrait frame on all six steps and gray until a party is picked.
- Seat counts on Home state are the career's own: the leading party's number plus the third-party members and vacancies the game gives to it (docs/research/state-chamber-splits.md), called "about" because the player's seat can come from either party. Real counts without that rule: Vermont 102 (the game: 112), Maine 87 (90). Tested in all 50 states.
- "Districts, estimated" is the mix of district types the game draws for the state (`dkw`, from the real urban share alone; the types are the game's own). Where the House and the vote for president differ, the bar below says so.
- The age for a first seat follows the state (`legAge`). Before Home state the pages say "at 18 to 25, by state"; on Home state a start in office closes with the reason when the player is too young there, and opens again with another state or age.
