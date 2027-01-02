# Federalis visual direction

Rewritten 2026-12-28 at the owner's request. The December 5 version described painted portraits as the look of the game; that is no longer true. The older text is in the file's Git history. This file says how the game looks now. Scores and faults per screen are in `docs/SCREEN-CHECKLIST.md`.

## People are angular illustrations

Since 2027-01-01 everybody has a new drawing: flat angular planes, few tones, simple hair shapes, on a blue wall. It replaces the campaign posters of 2026-12-28. Details and rules: `docs/research/new-portraits.md`.

- The drawing has no party color. The name plate, the party badge and the edge of a card carry it: blue for Democrats, red for Republicans, plum for independents, judges, constituents, staff, company heads, gray for a new character who has no party yet.
- All drawings are framed alike. A wide slot cuts from the bottom, never from the head. At the size of a coin only the face is shown.
- Someone with no portrait yet gets a pale initials card in flat party colors, never a dark plate.
- The original paintings stay in the package behind Settings, "Portrait style". Everybody keeps the same face in both, and old careers keep every face they have.
- No portraits are generated or trained unless DQuann asks.

## Background pictures are real places

DQuann, 2026-12-29: the old painted backgrounds "look ai a bit still like the one with the book", but the layouts are liked. All 20 were replaced. Each picture is now drawn by hand as flat shapes, like the pictures on "Life before politics", with a photograph of a real American place as the model (`tools/scenes/draw.js` and `draw-rooms.js`; no image generator, no photo filter). One palette of 15 colors serves all of them. Research, rubric and scores: `docs/research/scene-pictures.md`.

- The picture stands at the top right of the page, large enough to recognize, and fades into the page color. It is never stretched behind the cards, and words never sit on it without a dark ground.
- The picture belongs to the page: a president sees the White House, a member of Congress the Capitol.
- Do not repeat one place on every page, and do not add a picture only to fill space.
- No recognizable living people, no readable signs, no company names.
- A new or changed picture needs its line in `tools/scenes/photos.json` (photograph, page) and its entry in `desktop-preview/assets/scenes/accuracy.json` (place, link, rights, what matches, what does not).

## Pages and papers

- Dark panels (about `#0a111a` at 88%) for the desk, lists and figures.
- Cream paper (`#fffaf0`, border `#a8935f`) for real documents: bills, letters, newspapers, decision cards. Paper needs dark ink (`#2a2218`, or `#443a28` for lesser text). Cream words on cream paper are the most common fault this project has had, so check every message, empty state and button on paper.
- Gold marks one main action or the chosen item, green moves time or means yes (`#1f6b3f` on paper), red means no or loss (`#a32a22` on paper). Blue and red also mean party, so always add a word or a letter to them.
- Serif for headings and names, sans serif for figures and controls.
- Text contrast at least 4.5 to 1. No text under 12 px.

## What a finished screen does

- The first view at 1280x720 shows what the page is for and the next thing to do. A banner may not push that out of sight.
- After a click, the result is visible without scrolling.
- An empty page says why it is empty and offers one next step.
- A chart with nothing to show is replaced by a sentence.
- Words are for a player: no version numbers, code names or programmer notes.
- Lists line up with what they describe. No half page is left blank beside a long column.

## Screens to match

**The standard is the Background step of a new career, "Life before politics"** (DQuann, 2026-12-28: match its pictures, spacing and simple wording on every other screen). What makes it work:

- One large serif title, one short sentence under it, then the choices. Nothing else competes.
- Even gaps, few boxes, short words. Each card has a name and at most two or three plain facts.
- Flat poster pictures in the campaign poster colors (navy, blue, pale blue, cream), used where they help the player choose, not on every screen.
- The chosen card turns cream with a gold edge. One gold button moves on.
- A page of figures stays clean and easy to read, with no pictures added.
- Nothing ever covers content ("More below" included). Bars that are compared share one scale. A color that means something is explained. Plum means Independent.

Also good: the Portrait step of a new career, the title screen, election night with a result, and the signing sheets a governor or President gets.

## Checking a change

Open the real launcher and look at 1440x900 and 1280x720, and at 1706x919, which is DQuann's own window. Take the before and after pictures from the same career. `tools/qa/screens/tour.js` photographs every view.

Changes to shared style go at the end of `desktop-preview/src/ui4.css`, scoped to one page. Only one person edits shared style files at a time.
