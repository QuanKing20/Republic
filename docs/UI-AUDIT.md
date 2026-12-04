# UI, readability, onboarding and presentation audit

Driven by direct player feedback. Method: play the graphical build with Playwright at 1440, 900 and 420 pixels wide, capture screenshots, measure contrast with `tools/contrast.js`, read all text against `docs/STYLE.md`, fix, and capture again. Screenshots are in `qa/screenshots/ui/` (`before/`, `after/`, `after2/`, `citizen/`, `help/`).

## Findings and fixes

| # | Finding (player report or audit) | Fix | Evidence |
| --- | --- | --- | --- |
| 1 | The "First day in office" card never resolved and repeated the "Your first term" suggestions | One checklist whose steps read real state (`fdOK`); a Close briefing button; the "Your first term" card is hidden while the briefing is open | `tests/ui18.test.js` (first-day checklist) |
| 2 | Drafting textarea was dark text on a dark field; muted text across the game was below 4.5:1 | Paper-colored editor with dark ink; `--mut`, `--no`, `--tx` raised; paper contexts (hint marks, links, labels, done steps, table heads) get their own dark inks; table header no longer white-on-white | `tools/contrast.js`, contrast test |
| 3 | Portraits looked cartoonish | Realistic eyes, tapered brows, face lighting, neck shadow, fabric sheen, muted backdrops. Every customization option is preserved | `qa/screenshots/ui/after/faces-sheet.png` |
| 4 | Tooltips were clipped at the top of the screen and the "?" help was cut off | One floating tooltip outside the zoomed body: clamped to the viewport, flips below when there is no room, opens on hover and keyboard focus, closes on Escape and scroll | Playwright viewport check on all top-bar chips |
| 5 | Bars on the People tab were unexplained | Labeled trust meter with a legend and a hover value | `qa/screenshots/ui/after/people.png` |
| 6 | Section banners did not fit ("Your Career", "The Almanac", "The Legislature") and several screens had none | New procedural scenes: chamber, career ladder, almanac ledger, drafting desk, lawbook, scales, dotted map, skyline, power grid. Art fades behind the title for legibility | `qa/screenshots/ui/after2/` |
| 7 | Navigation: unclear Schedule circles, inconsistent icons and capitalization | Grouped rail (Career, Legislature, Government, The Nation, Information); icon chips with labels; Schedule shows pips plus "3 of 4 open" | `qa/screenshots/ui/after/1440-office.png` |
| 8 | How to Play was a six-line drawer | Structured guide: 10 categories, 40 topics, search (updates in place), expandable sections, previous/next, opens on the topic of the current screen (Guide chip, H, ?), icon legend, glossary, FAQ | `tests/ui18.test.js` (guide), `qa/screenshots/ui/help/` |
| 9 | Poll Watch was a placeholder | Read-only report: approval, movement, drivers, issue and group breakdowns, with labeled bars | `tests/ui18.test.js`, `src/pollwatch.js` |
| 10 | No way to begin from scratch | Wizard start choice: sitting legislator, community organizer, private citizen. The citizen desk shows a path to the ballot and standing meters; door-knocking, house meetings, fundraising and party work build name recognition, organization, allies and funds; filing is limited only by law; viability lists real numbers | `tests/ui18.test.js` (citizen), `tools/qa-citizen.js` |
| 11 | Text defects: "Lead a education project", "1 pts", British spellings (finalise, weatherisation, left of centre), outdated shortcut list, references to renamed tabs | Corrected; shortcuts list matches the rail order | `docs/STYLE.md` audit by script |
| 12 | Energy "Who runs the grid" card was empty before the first quarter | Explains who will appear and when | `qa/screenshots/ui/after2/1440-Energy.png` |
| 13 | A new citizen's first story had no decision posted until a quarter passed | The first decision is posted on day one | `tests/ui18.test.js` |

## Known limits (stated honestly)
- The contrast script flags some gold buttons and disabled controls by reading the wrong background; those were checked by eye and are not counted as defects.
- Newspaper mastheads are dimmed by a CSS filter; the script cannot see the filter.
- The nation banner is a dotted abstraction of the country, not a map.
- Citizens who win a seat have a path to office, but a long citizen career (declare, campaign, win, serve) has been simulated, not played through the graphical interface from start to finish.
- Portraits are procedural vector art. They are more natural than before but are not photographic.

## Second pass (citizen career, portraits, guide)
- Played a full citizen career in the browser (`tools/qa-career.js`, screenshots in `qa/screenshots/ui/career/`): desk, stories, petition on the Elections tab, declaration, Poll Watch, election night, sworn-in desk. Found and fixed: identical door-knocking and house-meeting paragraphs every quarter; an endorsement offer from the campaign still open after taking office; "a inner suburbs seat"; load/save mismatch of the executive transition marker.
- Portraits repainted (`qa/screenshots/ui/portraits-painted.png`).
- Guide expanded to about 60 topics with worked examples.
