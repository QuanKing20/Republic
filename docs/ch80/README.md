# CH80 — People desk (opt-in compact political roster)

Internal comparison work. **No production merge, no default change, no new artwork, no spending.**
Base `693a036da6658b4328f5c8f91ee4c787bdf294be` (#366 CH77). Production `src/`, `index.html`, saves, RNG and every earlier layer are untouched.

## What was inspected first (CH77 package, Chromium, 1440×900)
| Existing treatment | Concrete shortcoming found |
|---|---|
| Default / CH75 compact cards | Portrait cards are large; 4–7 colleagues fit; party-first card grid, no leadership emphasis |
| CH57 A (leadership desk) | 4 cards above the fold; leadership is a text list in a side rail |
| CH57 B (committees) | 4 rows; cluster rail is the only place committees filter |
| CH57 C (directory) | Best base (5 rows) but leaders look like every other row, wing/committee are text only, 98 rows repeat "has not dealt with you", dossier empty state is a quick-open list |
| All | Relationship filter has only Friendly/Neutral/Wary, so on a fresh career every filter result is identical; no way to ask "who have I actually dealt with" or "who works against me" |

## What changed (`?ch80=1`, new launcher modes `people-desk`, `people-desk-cat2`, `people-desk-chamber-b`)
* **Leadership bench**: Speaker and Minority leader as framed cards with portraits; in the roster, leaders carry a gold/blue rule and a role badge, chairs a muted rule.
* **Committees, wings, caucuses** as one filter rail with member counts, chair names, "your seat" marker, majority/minority split. Click toggles; Enter/Space work.
* **Dealings filter** (All, On record, None yet, Rivals) and two added sorts (Coolest first, Most recent dealing) next to the unchanged production Party, Relationship, Sort, Search, tabs and Clear filters.
* **Relationship cell** reads real state: *No dealings yet* (dashed, no fake bar) until a memory exists, then Friendly/Neutral/Wary/Rival, trust number and count of dated memories.
* **Dossier beside the list**: the production profile drawer is pinned in place (same buttons, same handlers), with an at-a-glance strip (standing, wing, committees, relationship, last dealing).
* **Distinct honest empty states**: no record yet, no rivals, filters with the list of active filters, empty chamber, no caucuses, nobody selected.
* **Portraits** stay restrained (40×50 in rows, 46×58 on the bench). Painted faces come from the CH77 allocation; a person without one keeps the procedural face with a dashed frame and a tooltip. Nothing is generated or recycled.
* The production card grid is hidden, not removed, so `peopleRefresh()` and every control keep working. The desk does not call `rnd()`, create people, assign faces or write `G`.
* An explicit `?ch57=A|B|C` layout wins; the desk then yields (`data-ch80-yield`).

## Measured (real Chromium, `node tools/qa/ch80/verify.cjs`, `verify.json`, 0 failures)
Rows fully visible above the fold (bottom bar excluded), best earlier People treatment vs desk:

| Viewport | Default cards | CH57 A | CH57 B | CH57 C | CH75 compact | **Desk** |
|---|---|---|---|---|---|---|
| 1280×720 | 0 | 2 | 2 | 3 | 0 | **5** |
| 1440×900 | 0 | 4 | 4 | 5 | 4 | **9** |
| 1920×1080 | 7 | 12 | 6 | 8 | 7 | **12** |
| 2560×1600 | 7 | 15 | 8 | 10 | 14 | **14** |

(CH57 A shows 15 cards at 2560 because a card is shorter than a desk row there; the desk shows more at every size where density was the problem.)

Also verified: launcher 31 modes (first 28 equal CH77); all-off parity with the unchanged CH77 package (same saved game, identical text on 7 tabs, no `r80-` node or attribute); CH57 A and B unchanged with the switch off; second catalog (`G.catV` 2, 0 shared faces); 4 sizes × 8 scenes without page overflow, clipped cells or errors; click and keyboard (arrows, Enter) pin the same dossier, focus returns to the row, saved state unchanged by opening a dossier; dossier button labels identical to production; filters (committee 33/33, wing, party, name sort, search) and every empty state; relationship rows after real `remember()` calls (Friendly +40, Rival −35, "On record" lists exactly those two); save/load keeps every face; sparse, 10-quarter and citizen starts.

Screenshots: `shots/` (before-* and after-* at 1440, desk at all four sizes, relationships, three starts) and `sheet-before-after-1440.jpg`.

## Limits (not claimed)
* The CH79 typography overlay is not in this base and was not imported; coexistence was checked only through the existing CH73 typography layers. Re-test on the integrated package.
* Hosted full regression for this head is not claimed; no production file changed. The inherited "held the State Senate" ladder assertion was not touched or loosened.
* Desktop Chromium on Linux only; Windows, mobile and the owner's judgement of the visual result are outstanding. The Former & candidates subview keeps its production layout.
* A few painted-library faces are stylistically different (cartoon-like); that is CH77 art coverage, not addressed here.

## Rebuild
`node tools/qa/ch73/ci-package-gate.js --prepare` → `node tools/qa/ch75/build.js --base=dist/ChamberV849/Game --force` → `node tools/qa/ch80/build.js --force` → open `dist/V850-PEOPLE/LAUNCH.html` and choose "People desk (CH80)". Tests: `node --test tests/ch80-build.test.js`.
