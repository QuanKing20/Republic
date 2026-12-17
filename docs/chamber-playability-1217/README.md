# CH27 chamber quality and playability

Base `e18805c0`, branch `claude/chamber-playability-1217`. Played Elections, Press, Poll Watch, Office, Legislature (state legislator) and the governor's Office as the late-career screen, at 1440x900 and 1920x1080. No national-screen files, no Freebuff 1 integration branch, no pinned V7/V8 source touched: all changes are appended to `src/lg-floor.css` (loaded last) so `tests/chamber-v7`/`v8` source-integrity pins still pass.

## The three defects fixed
1. **Elections: campaign strategy tiles collapsed.** `ui4.css` gives `.career-task` a two-column grid, so in the narrow tile the text column shrank to about 60 px ("Field organization" wrapped to nine lines) and the button floated mid-tile. Now text on top, button beneath, tiles 120 px shorter. See `tile-before-after-1440.png`, `before-Elections-*`.
2. **Legislature: the chamber floor was pushed below the fold.** A 235 px agenda (paragraph plus stacked stats) sat above the hemicycle. The agenda head is now a compact band (about 100 px with the guidance line kept; PR 318 has a tighter 64 px version) (title left, counts right); the floor starts about 65 px higher (more at 1080). The guidance sentence stays visible in a compact line (an earlier revision hid it and wrongly said the guide repeats it; the CH29 review found it does not).
3. **Press: the wire was a run-on strip and the lead story started below the fold.** Two wire items shared a line with no separation; now two columns, one item per cell. The edition banner and masthead are shorter, so the lead headline and its first paragraph are visible at 1440x900 (before: cut off mid-headline).
Also: name links that act as buttons were 20 px high; raised to 24 px (WCAG 2.2 target size minimum).

## Evidence
- `before-*` and `after-*` PNGs (Elections, Press, PollWatch, Office, Legislature at 1440 and 1920).
- `tests/chamber-playability-1217.test.js` (8 tests, Playwright; skips when absent): tile geometry at 1280/1440/1920, agenda height and floor position, wire columns and lead position, accessibility floor (every control named, button targets 30 px or 24 px for name links, no sideways scroll at 200 percent zoom emulated by a 720x450 viewport, keyboard focus indicator after Tab), render purity (state and `rnd` untouched). Negative control: with `lg-floor.css` restored to base, 6 of 8 fail.

## Remaining weaknesses (not fixed)
- Elections repeats the same four actions in "Campaign strategy" and "Campaign activities", and the "Exploring another office" / "Withdraw" pair is confusing next to each other. Needs a content decision, not CSS.
- Office for a legislator: eight open decisions, only one visible without scrolling; a collapsed list would help (touches pinned `screens.js`).
- Legislature hemicycle is still cut at 900 px height; the leadership card beside it is taller than needed.
- Poll Watch and the Press wire are fine but long pages have no sticky navigation. Banner scenes repeat the masthead title on Press.
- No screen reader, Windows high contrast, or hosted CI run. Chromium on Linux only.
- Known base failures (career holdout, three "evidence measured on this revision" tests) are unchanged.
