# CH56 — Elections and Office corrective comparison build

**Comparison only. No production merge, no owner approval claimed.** Base: #331 (`08f66e3f`) for production; CH54 (#339, `3a64df79`) is kept in history untouched. The six designs (Elections A/B/C, Office A/B/C) are preserved.

## What changed structurally
CH54 edited `index.html`, `src/menu.js`, `src/ui.js` and `tests/harness.js` and added files to `src/`. CH56 reverts all of that: **production is byte-identical to #331** (`git diff 08f66e3 -- index.html src tests/harness.js` is empty). The six designs now live in `comparison/ch56/` and are applied to a *copy*:

```
node tools/ch56/build.js            # writes dist/ch56-comparison/ (ignored by git)
```
`BUILD-MANIFEST.json` in the build lists the sha256 of every file. Exactly three files differ from production (`index.html`, `src/menu.js`, `src/ui.js`), each by the single-match edits in `comparison/ch56/patches.js` (the build fails if any edit does not match exactly once). Settings use their own key `rpsSetCh56`, so the production `rpsSet` is never read or written. All six alternatives are off by default; with them off the build renders the same DOM as production.

## How to try it (no build step for the player)
Open `dist/ch56-comparison/index.html` (or the ZIP), start or load a career, then **Settings → Display → Elections screen / Office screen (comparison build)**. A switch strip on each screen changes variant; **Original** returns to the shipped screen.

## Defects corrected (from the independent CH54 review)
| Finding | Correction |
|---|---|
| Active-race variants dropped `cdView` (explore another office, withdraw with warning, cancel, confirm) | Every variant calls the shipped `cdView()` first; proven by real clicks against production |
| Omitted information | Each variant ends with a **Campaign file** / **Desk file** holding every other block of the shipped screen: strategy brief, primary detail, third-party candidate, primary results, every opponent, headquarters staff and hiring, full campaign log (8), chamber standing, record, approval, results map; Office: district, platform, staff, press, recent events, all of your bills, agenda, guide, return path |
| Endorsements cut to four | First four visible, the rest behind “N more you could ask”; test asserts every target is reachable |
| 282 EV read as the player’s result | Primary standing leads and is labelled; the general-election figure is a separate “your party’s projection” and says it does not measure the nomination race |
| B: “Mark one / Vote for one”, filled radio-like ovals, bright paper | Renamed **Standings sheet**; “polling standings, not a vote”; decorative rank numerals (`aria-hidden`); paper darkened to `#c8bc9d` with ink contrast ≥ 5.7:1 (no white) |
| C: tile click silently bought ads | Tiles select a state (free). A panel shows that state’s polling and has explicit, price-labelled, affordability-aware buttons. Map only in presidential races; in a primary it is labelled “if your party nominates you” |
| Drawing wrote view state | The default state selection is computed, never stored while drawing |

## Evidence (`qa/ch56/`, reproduce with `node tools/ch56/browser.js`)
See `EVIDENCE.md` in that folder. Limits are stated there.
