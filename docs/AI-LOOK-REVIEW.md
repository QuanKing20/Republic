# AI-look review

DQuann asked on 2027-01-01 for a test or reviewer, for every part of development, that judges what looks AI-made. This is it. It has two halves, and a change that players can see or hear needs both.

1. **The automatic check** counts habits that give AI work away. It runs with the normal tests.
2. **The reviewer** is someone fresh (not the one who made the change) who looks at the real thing and fills in the sheet below. Machines cannot see most of what gives a picture away.

The point is work that looks made with care for this game. It is not about hiding how anything was made: much of the art is AI-assisted, and Steam requires saying so for content players see or hear.

## Run the check

```
node tools/ailook/run.js                       everything, about 30 seconds; report and page pictures in ailook-report/
node tools/ailook/run.js screens               one part: screens, writing, names or code
node tools/ailook/run.js file docs/plan.md     any text or code file
node tools/ailook/career.js 40 30              how much of a 10-year career repeats, as printed, and the 30 worst lines (35 seconds)
```

`tests/ailook.test.js` fails when a page newly reaches 4 habits or gains 2, when three or more new worn phrases appear in one part (one or two are only reported), or when repetition or shared surnames grow. Fix the cause. If the habit is right for what the page shows, add it to `FITS` in `tools/ailook/rules.js` with the real-world reason. When a fix lowers a number, lock it in with `--save "reason"`. Never use `--save` to get a worse result through.

## The reviewer's sheet

Look at real pictures of the game at 1440x900 (`ailook-report/` has every page), or play the sound, or read the text as a player would. When a shared style changes (`window-fit.css`, `stage.css` or any file that several pages use), look at Office, Elections, Legislature, Executive and Laws for a legislator and a governor, and at any other page whose number moved in the report. Do not read the author's explanation first. Score each part that changed:

| Score | Meaning |
| --- | --- |
| 4 | Could only be this game. Every detail has a reason. |
| 3 | Looks made by a person. Small lapses. |
| 2 | A player who knows AI work would suspect it. |
| 1 | Most players would say "AI made this". |
| 0 | Broken or a raw default. |

**A part needs 3 to pass.** Every score under 4 names the exact spot, the sign, and the fix. "Feels generic" alone is not a finding: say what could be swapped into another game without anyone noticing. Report the two strongest signs first.

### Screens
- Cover the title. Could this be any app's dashboard?
- Is one thing clearly the most important, or is everything the same size in equal boxes?
- Small label, big heading, gray sentence, row of boxes: is that pattern repeated down the page?
- Does each icon, badge, line, glow and color tell the player something? Remove the ones that don't.
- Do number tiles say what the number means for the player?

### Pictures and portraits
Zoom in to full size. Then look at ten together.
- **Up close:** hands, ears, teeth, earrings, glasses arms, collar sides that don't match, hair that melts into cloth, lettering that is not letters, flags with wrong stripes, light from two directions.
- **Made by one hand?** One medium, one line weight, one light. A style that changes inside a picture is the sign expert artists name first.
- **Together:** same pose, same jaw, same hair, same backdrop. Could you tell the people apart by outline alone?
- **Purpose:** a real place or object that belongs to this moment, or a mood picture that fits anything?
- A mistake is not proof of AI. Expert artists wrongly blamed 21% of human pictures, mostly for ordinary slips.

### Writing
- Read ten in a row. Same opening, same length, same shape?
- Cover the names. Can you still tell who is speaking?
- Is there a fact only this event has (a place, a number, a person's reason)?
- Does it end by telling the player that it matters? Cut that sentence.
- Would a clerk, a reporter or an angry voter really say it?

### Names, numbers and story
- Do colleagues share surnames far more often than in a real chamber (0% to 14%)?
- Do first names fit the person's age and place?
- Do numbers look invented: all round, or all to one decimal?
- Did the same event happen to different people in the same words?

### Sound
Use `tools/sound/rate.py` and the rules in docs/SOUND.md once PR 1204 is merged. A gap under about 0.2 means little, and a high score does not prove that music sounds human-made: famous orchestra recordings score below ours. Then listen:
- Does the tune go somewhere? Does the loop show? Do instruments change character halfway? Would you know this screen with your eyes shut?
- Does any note clash with the chord under it? Programs notice that only weakly.
- Do two tunes ever sound at once, such as a short cue over the page's music?
- After ten minutes on one page, do you want to mute it?
- Does a room sound like the real place?
- Does every recording have a written source and license? Without one it fails, whatever it sounds like.

Trust real people's scores over any program.

### Code and notes
Players never see these, so they are reported and never block. Look for comments that repeat the next line, two functions that do the same thing, settings nobody uses, tests that cannot fail, and claims of "done" with no proof.

## What to hand back

```
Part: Elections page, state legislator
Score: 2
Strongest signs: 1) four equal plan boxes, each with picture, icon, green number and the same button; 2) ...
Fix: ...
Checked: picture at 1440x900, automatic check. Not checked: small window.
```

Accuracy, sources and limits: [docs/research/ai-look.md](research/ai-look.md).
