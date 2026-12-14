# Visual review of the real captures — 2026-12-14

What I saw when I looked at the gameplay captures at 1440 wide, 1× and 2×, taken by the studio at revision `f23b1ea0d`. The pictures are in `QA/screenshots/art-desktop-polish/`; the paired page is `art-review.html`.

I did not change the game in this lane. Each item below says what to do and what it would cost. Nothing here needs new artwork.

## Priority 1 — Executive: the band under the banner is empty

**Evidence.** `after/executive-full.png` against `before/executive-full.png`. Before, the Executive tab showed the same room twice: a 1182×164 banner and a 1182×150 band, both the `governor-office` painting, both enlarged 1.42× and both cut. After, the banner draws at its own 830 px and the second band is **empty dark space**, about 1,100×145 px, with "AT YOUR DESK / The Governor's Mansion" on the left and two sentences on the right.

**Cause.** This is my change in #255. To stop one screen painting the same file twice, `.xhero > .scene-paint` is hidden when the page already shows a plate. The duplicate went; nothing replaced it.

**Effect on a player.** The second thing a player sees on a core tab is a large hole. It reads as missing art or a load that failed.

**Recommendation.** Put a *different* room in that band, at its native width, from the approved set already in the manifest: `citizen-office` (830×464) or `president-office` (830×465). If the owner prefers no second picture, cut the band to about 90 px so it reads as a heading rule, not as a missing picture. CSS only. Needs one decision: which room, or none.

## Priority 2 — Office and People open with the same room

**Evidence.** `office-full.png` uses `legislative-office`; `people-full.png` uses `citizen-office`. Different files, nearly the same picture: bookcase, flags, leather chair, window with the Capitol, lamp. Seen one after the other, they read as one screen with a different list below.

**Effect.** People does not feel like a different place, and the set looks smaller than it is. A player who visits both in the first ten minutes learns that the top of a screen is decoration.

**Recommendation.** Choose a different approved banner for People (the manifest also holds `campaign-hq`, 1024×576), or drop the People banner to a short band so the list starts 60 px higher. The second option is safer: the list is the point of the screen.

## Priority 2 — Press: two rows of tabs, and an empty right half

**Evidence.** `press-full.png`. "Newspapers / Poll Watch" is one row, and the three mastheads are a second row. Together they take about 90 px, and the right 40% of both rows is empty. The "CURRENT EDITION" card sits on the busiest part of the painting — the window and the screens.

**Effect.** The press reads as a settings panel, not as a front page, and the eye has no single place to start. This is the screen a player opens most often for flavour.

**Recommendation.** One row of tabs (mastheads only, with "Poll Watch" beside them), and the edition card on the caption side of the plate, not over the painting. CSS and one template string.

## Priority 3 — Elections: the cycle card over the brightest window

**Evidence.** `elections-full.png`. The "ELECTION CYCLE 2030 / Filing open" card sits over the window and its lights. Heading contrast measures 10.53:1, so it is readable; the cost is composition, not legibility: the card's dark panel cuts the painting's brightest area, and the right of the banner looks like a separate block.

**Effect.** Small. The screen still reads clearly.

**Recommendation.** Move the card about 40 px left, or darken only the strip behind it.

## Priority 3 — People: the relationship bar can look empty

**Evidence.** `people-full.png`. The bar reads "Friendly 0 · Neutral 98 · Wary 0" with a full grey track. The legend has three colours; the bar shows one.

**Effect.** A new player can read a full grey bar as progress. Small, but it is on the screen that explains the core system.

**Recommendation.** Write "98 neutral" inside the bar, or draw the neutral share in the legend's grey so the three parts match.

## Priority 3 — 2×: painted plates are doubled by the display

**Evidence.** `after@2x/executive.png` (1660×328 from an 830 px painting) and `after@2x/office.png`. The room pictures are soft at high density, and the detector reads `blockiness` on the Office plate at 2× that it does not read at 1×. Text stays sharp: it is drawn, not sampled.

**Effect.** On a high-density laptop the picture is soft. Nothing is unreadable.

**Recommendation.** Owner decision, and no new art now. If a larger source is ever approved, 1660 px wide is the target for a full-width plate. Do not upscale: an upscaled file would raise bytes and hide the same limit.

## What is clean, and should stay

- **Chamber plan** (`legislature.png`): the floor plan is crisp at 700×403, no clipping, and the highlighted member is easy to find. The 132.8 px clip that phase 3 reported was a capture fault, now gone.
- **Courts band** (`courts.png`): line art only, no painting, no crowding. It reads as a different kind of screen on purpose.
- **Portraits**: People and Press now show the whole frame (1.000 and 1.000 of the picture). Faces are no longer cut at the forehead or the shoulders.
- **Palette and type**: the paper-and-ink look holds across all five screens. The headings are one family and the plates are one tone. Do not change this in a fix for the items above.

## Order I would fix them in

1. Executive band — seen on every visit to a core tab, and it is the one item my own change caused.
2. Press tabs — seen on every press visit; the screen looks unfinished.
3. People banner — noticed on the second tab of a session.
4. Elections card — small.
5. People bar — small.
6. 2× softness — only on high-density screens, and it needs art, not CSS.

Items 1 to 5 are layout and CSS. None of them needs a new picture, a GPU job or a new tool.
