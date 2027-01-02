# The two copies joined into one game

Joined on 2 January 2027. Owner's instruction that day: finish the game; box 1 of the finish line is "one game". Nothing here was merged into `main`, and no branch of ChatGPT's was changed.

| | Branch | Commit |
|---|---|---|
| Our line (the start) | `claude/casting-preview-next` | `c27f4858898f3d9bc1dcedc25e166af1eedb08f9` |
| ChatGPT's line (brought in) | `development/federalis` | `20cc8e82065e28393792ca033aa0b068558fa580` |
| Where they split, 31 December | | `0821b353728fd90650c080ff0d257aad5b50f617` |

It is a true merge commit, so Git knows both histories and a later merge only shows what is new. Not in it: ChatGPT's open pull request 1216. Our redrawn screens (1217) and real-world rules (1219) were merged into our line first and brought in later the same day (`97fb6d7a`); our pull request 1209 is separate.

## Kept from ChatGPT's copy

- **Campaigns and elections.** Party loyalty and crossover voters (`electorate` in politics.js); campaign reach with fewer new voters on each repeat; statewide crossover in Senate races; ads that backfire; the strongest rival chosen as the opponent; Maine and Nebraska district electors in the forecast; the corrected committee chair race.
- **Saves.** The full 50-state check, the exact seat and identity check, in-place use of the existing save store.
- **The name.** Federalis everywhere, including the start and stop files and the local address.
- **Speed and keyboard.** The quarter report is painted first; the menu gives the cursor back to where it was; the save drawer fixes.
- **Tools.** Find a screen (Ctrl+K, and a button at the foot of the menu); compare two states; filter the long election table by year; compare hearings and vote margins; hearing docket and lobbying desk in the Chamber; congressional leadership; registers for stories, press and history; the Office section index; endorsement, fundraising and advertising panels; debate preparation; the report history on election night; judicial approach; agency comparison; the vote count beside a private meeting.

The tools stand after each page's own subject. In ChatGPT's copy most stood above it, which pushed the decision the page is about off the first screen.

## Kept from our copy

Every redrawn page, the background pictures, the new portraits, the F logo, the starting screens, the sound system (`sound.js`, 18 pieces and the effects, all original or CC0), the real-life district names and voter blocs, newspapers, living people, and every rule and test of the shared line.

## Not kept, and why

| Left out | Reason |
|---|---|
| `score.js`, `ambience.js`, four recordings, the sound settings section, the night theme button, the music cues | One sound system only. The owner put sound in our hands on 1 January. Two of the recordings are AI-made and ChatGPT's own register marks all four "hold": no license is recorded. Mute and volume for ours are in Settings and in the menu. |
| `capitol.css`, `gallery.css`, `union.css`, `civic.css`, `floor.css`, the menu recolor in `navigation.css`, eight pictures in `assets/chronicle` | A second look laid over the same pages. The two cannot both apply, and the owner gave graphics to us. |
| The recolored newspaper pictures (`pdBlockPrint`), the shorter start screen without its picture, the separate Settings block for shortcuts | Graphics are ours. Git brought these in without a clash; they were put back by hand. |
| `folio`, `decision-art`, `crisis-art`, `president-desk`, and the small drawings inside the campaign, chamber and returns tools | Illustrations drawn for that second look. Our pages have their own pictures. The facts in the tools stayed. |
| The White House picture menu and seat bars (`president-desk.js`) | Our Executive page already opens with the bills to sign, each chamber's count and the override line. |
| The impeachment picture card (`crisis-art.js`) | It repeated the trial date and the vote needed, which the trial notice already gives. |
| The "Write, Analyze, Review" strip in Drafting | It repeated the status line beside the bill and pushed the bill down. |
| "Committee seats" on People | The Chamber's hearing docket shows the same seats, the chair and the bills as well. |
| The second vote count on vote cards | Our count stays and is now always today's count, as ChatGPT's was. |
| `tools/new-portraits/build.js` and the separate portrait build | The new portraits are part of the game now, so nothing is assembled first. `npm run dev` starts the same game. |
| The three tools that render ChatGPT's score | Their source is gone with the score. |
| Our `START-REPUBLIC.cmd` and `STOP-REPUBLIC.cmd` | ChatGPT's copy renamed them `START-FEDERALIS.cmd` and `STOP-FEDERALIS.cmd`, and its name test refuses the old ones. `PLAY-FEDERALIS.cmd`, the file the owner starts, is unchanged. |

## Tests that had to say something new

Each keeps its purpose; none was removed.

| Test | What changed | Why |
|---|---|---|
| `civic.test.js` | It looked for ChatGPT's wall paintings. It now checks that the same pages show our drawn scenes. | The paintings are not kept. |
| `federalis-review-0101.test.js` | The last quarter's field work and visits are each compared with doing nothing, not with each other. | Under ChatGPT's campaign reach rule a first field team is worth 1.2 to 1.3 points, where it was 0.4 to 0.6. Visits are worth 1.4. |
| `choices-outlook.test.js` | The vote card's count is checked in our wording. It must still be today's count, and now must be there once. | ChatGPT's second count panel is not kept. |
| `sector-renewal`, `aid-refund`, `michigan-retention` | The test's governor now really leaves the State House seat. | ChatGPT's save check refuses a governor who also sits in the House, which no played game makes. |
| `federalis-brand.test.js` | The save mark `republic` is one more allowed use. | Older copies open nothing else. |
| `nightview.test.js` | The chart's axis labels are read with their percent sign. | The redrawn election night (PR 1217) writes it. The scale checked is the same. |

## Names kept on purpose

- Saves carry the mark `republic` inside the file, and the existing save store is used where it stands. The last copies sent to the owner open nothing else, so a career moves freely between an old copy and this one. Both marks are read.
- The launcher also answers under the old local address, and asks a running older copy to stop under it, so two versions never block each other.

## Bringing in later changes from ChatGPT's branch

1. `git fetch origin development/federalis`
2. `git merge --no-commit FETCH_HEAD` on a branch made from the shared line.
3. If Git says a file in the "Not kept" table was changed on their side, leave it deleted (`git rm`).
4. Expect clashes in `index.html`, `menu.js`, `ui.js`, `nightview.js`, `raceview.js`, `stage.css`, `contest.js` and the two launcher files. Pages and sound: ours. Campaign, election and save rules: read both, keep both.
5. `inventory.json` always clashes. Take either side, then run `node tools/qa/repin.js` last.
6. `node --test tests/joined-copies.test.js` fails if a second sound system or a dropped layer comes back, or if a rule from either side is lost. Then run the whole suite and play it in the launcher.
