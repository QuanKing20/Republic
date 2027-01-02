# Handoff: the most-played screens (2026-12-31)

For whoever continues this work. The owner's order: take Executive, Stories, Laws, History, Office, Elections, Chamber and People to 3.5 of 4 or better from a reviewer who did not do the work. The model screens are "Life before politics" and the private meeting. Keep the layouts. Pictures must not look AI-made. **No portrait work here**: new portraits are made separately.

- Branch: `claude/project-thread-glmreb`, draft PR 1193 into `claude/casting-preview-next`. Not merged.
- It contains the shared line at `004422436` (PR 1190 and PR 1192).

## Done in this round (the twelfth)
- President's race has a headline and its plans in view. Four plan buttons show at 1440x900.
- Small windows: Office, People, History and Stories give space to what matters.
- Office before the first bill: "Files to read" has dark ink; the side column is not squeezed in two.
- Posters give the post held now. The lawbook counts only laws in force as challenged. Each signature issue is compared with the other states.
- Five hand-drawn pictures: cabinet table, speaker's stand, order being signed, dam, levee.
- Details: `DEVELOPMENT.md`, "ROUND TWELVE". Rules for these pages: the stage design notes in the same file.

## Tested
At `e5b98898d` (the game code; only this file came later), all 141 test files that name these pages pass on the cloud machine.

## Not tested
- The online run had not finished when this was written. Read it on PR 1193 before any merge.
- Not run here: `chamber-ch71-combined`, `chamber-ch73`, `chamber-ch76` (they need `dist/` files), `court-confirmation-balance` and `choices` (very long).
- **Not independently cleared.** The reviewer thread was stopped before a final yes. At `e5b98898d` it found no blocking fault in the pages, 60 story choices, 81 people files and 22 older careers, but it cut off its casting, office, storylines, choices and presidential race tests before they gave a result.
- Nobody has played a whole career on this commit, and it has not been started on a real Windows PC.

## Scores
Not at the goal yet. A new reviewer scored 27 pictures of this version: 2.8 to 3.6, average about 3.2.

| Page | Large window | 1138x613 |
|---|---|---|
| Office | 3.2 | 2.8 |
| Executive | 3.0 | 2.8 |
| Stories | 3.0 | 3.2 |
| Laws | 3.3 | 3.3 |
| History | 3.3 | 3.0 |
| Elections | 3.5 | 3.2 |
| Chamber | 3.3 | 3.1 |
| People | 3.2 | 2.8 |

Governor (large): Office 3.3, Executive 3.6, Stories 3.5, Elections 3.0. President (small): Office 2.8, Executive 2.9, Stories 3.2, Elections 3.2. First day (small): Office 3.4, Stories 3.3, People 3.2.

## Next, in this order (the reviewer's points, none started)
1. Office at 1138x613: show every answer with its effect and button; move the long explanation behind "More on this".
2. "What will you be known for?": the reasons argue against the choice ("higher unemployment than 5 of the other 49 states" means the state does well). Say it the right way round. Code: `sigStand` in `outlook.js`.
3. Same card: three answers show the same effect. Show what differs.
4. President's Elections: join "86 electoral votes behind" with plans worth "+0.5 points"; name the closest states.
5. Elections at 1138x613: the best plan is under the bottom bar.
6. President's Executive: the annual address is named twice and its answers are cut off.
7. People at 1138x613: space above the action cards; the portrait's nameplate runs under the bar.
8. Laws: "their cases are still in court" beside "Struck down 2". Say one thing in both places.
9. Executive for a legislator: "In some states senators also confirm" should give the rule of the player's own state, from a source.
10. Two endorsement requests for one race look like two decisions.
11. History: a nearly flat line fills the largest space.
12. Elections: "29.8 points" with a ±6.0 margin; round it.

Reported by the reviewer, to check first (they may be right as they are): the debate missing from the President's bottom bar; "Your party names you its nominee" given as certain; Michigan's rule for cabinet confirmation (`docs/research/`); two people named Gomez shown by last name only; "Blue Dog Coalition" for state legislators.

Older leftovers: a governor without a campaign raises only $8k (`fundRaise()` uses "seat"); a President starts a campaign with $0.

## Run it
On Windows: double-click `START-FEDERALIS.cmd`. Or, from the repository folder with Node installed:

    node desktop-preview/tools/runtime-profile/desktop.cjs

Always judge the game through this launcher, never by opening files directly. The owner plays at 1706x919 with 150% scale, about 1138x613 to the page. Check 1440x900, 1280x720 and 778x745 too.

## Check it
1. The game that ships is `desktop-preview/`. Do not edit the root `src/`, the root `index.html` or `legacy/` for this work.
2. After ANY edit under `desktop-preview/` run `node tools/qa/repin.js` (for a new file, add `src/<file>`), or the launcher will not start.
3. `node --test tests/launcher-stage-1230.test.js`, then every test that names the page, the topic or the class you changed: `grep -l "word" tests/*.test.js`.
4. Styles for these pages are at the end of `desktop-preview/src/stage.css`, blocks ROUND ELEVEN and ROUND TWELVE.
5. If a merge clashes in `runtime-profile/launch.cjs` or `inventory.json`, keep either side and run `repin.js`.
6. The online machine wraps lines that fit here: leave 10 px or more between a button and the bottom bar.
