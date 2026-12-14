# Republic — internal playtest (T10)

This folder is the playtest kit: one guide, one feedback page, one owner review page and one checker. It is for a small internal session. The game is not distributed, published or shared outside the project.

Read this page first. It takes four minutes.

---

## 1. What this session is

- A closed playtest of the desktop game with one or two people at a time, on the owner's machine.
- The goal is to learn what a player finds. It is not a test of code, and it is not a review of your skill.
- The build you play is the packaged game: `index.html`, `src` and `assets` only. Tests, tools and review notes are not in the package, so the session stays spoiler-free.
- Nothing you do is uploaded. The feedback page has no network code.

## 2. Consent — read before you play

- You choose what to send. The page collects **no private data**: no name, no e-mail, no account, no location, no browser or screen details. Every session fact is a fixed choice you pick.
- Free text is optional. Notes stay off the export until you tick "Include the notes I typed".
- You can stop at any time, clear the page, or hand back nothing.
- The file you export is a review of the game. It is not shared outside the project, and it is not published.
- The consent box on the page is not a formality: the export stays locked until you agree, and the checker refuses a file without consent.

## 3. Start the game

1. Open this folder in File Explorer.
2. Double-click `Play Republic.cmd`. It builds `dist/Republic` from the game files and opens it in your browser.
3. Leave the game open in a window of 1440 wide or wider if you can. The game is desktop-first.
4. Keep `QA/playtest/feedback.html` open in a second tab, or open it after you stop playing.

Do not open `QA/`, `docs/`, `tests/` or `tools/` while you play. Those folders hold the answers.

## 4. Spoiler rules

- Do not name story outcomes, endings, hidden facts or later chapters in a note.
- Name the screen and the thing you saw: "Elections, the column under the banner is empty".
- Do not post screenshots, this guide or the package anywhere.
- If you already know the game, say so at the top of your first note. A fresh player finds different things.

## 5. The session — about 75 minutes

Stop at any checkpoint. Write a note when something surprises you; you will not remember it later.

| Checkpoint | Time | What to do | What to look at |
|---|---|---|---|
| Setup | 5 min | Create a character. Pick a state and a party. | Is the first screen clear? Do you know what to press? |
| First office | 15 min | Take the office you are offered. Read the Office screen. Start one bill. | Is the room picture clear? Can you read the text over it? Do you know what is next? |
| First bill | 15 min | Draft, file and work the bill. Watch the chamber. | Did your choices change the result? Do you know why it passed or failed? |
| First election | 15 min | Run the campaign. Read the Press screen. | Is the race readable? Are the portrait and the headlines clear? |
| People and Press | 10 min | Open People, then Press. Open a dossier. | Do the people feel real? Is the page easy to scan? |
| A second career | 10 min | Start again with a different style, then stop. | Would this career be different? Would you play it? |

## 6. How to answer

- Score each statement from 1 (No) to 5 (Yes). Use 3 for mixed.
- If you did not reach a screen, press "—" (**Not seen**). Not seen is not a low score and does not count against the game.
- At the end, pick the **one** problem you would fix first, and how bad it is.
- Words are welcome. A note is most useful when it says what you expected and what happened.

## 7. After the session

1. Open `QA/playtest/feedback.html`.
2. Tick the consent box. Tick the notes box only if you want your words in the file.
3. Press **Export the file**. Your browser saves `republic-feedback-<time>.json`.
4. Check it with one command:

```
node tools/qa/playtest/feedback-export.js --kind=feedback --check republic-feedback-<time>.json
```

5. Hand back the file. If the check prints an error, remove what it names and check again. The checker refuses anything that looks like an e-mail address, a home folder, a phone number or a link with a parameter.

The file goes to the owner. The lane reads it and puts only the scores and the chosen problem in the project ledger, never the notes without your consent.

## 8. For the owner — artwork review

Open `QA/playtest/art-review.html`. It shows seven pictures in the game: the screen before, the screen now, and the picture at high density, with the studio numbers beside them. Say **keep**, **hold** or **new** for each, and export the review. The full set is in `QA/screenshots/art-desktop-polish/index.html`.

The written review of the captures, with priorities by player impact, is in `VISUAL-REVIEW.md`.

## 9. Diagnostic file, optional

The feedback file already holds the session facts you pick. If a problem needs more, the guide asks for three things only:

- the screen name,
- what you pressed,
- what happened.

That is enough. Do not attach a save, a log, a screenshot with a name in it, or a path from your computer.

## 10. Stop conditions

- The game stops responding, or a value looks wrong: stop, save the file you have, write what happened.
- You feel you have to guess: that is a finding, not a failure. Write it.
- If you are not sure the session is still useful, stop it. A short honest session is better than a long tired one.
