# CH70: Chamber and History desktop designs (V8.4.6, comparison only)

Base: #354 CH67 `54a32f6c80e8f57573a4ba5810e571878ca22ff5`. Branch `claude/ch70-chamber-history-1218` content pushed on `claude/project-thread-9ar445`. **No production merge, no default switch, no simulation change, no new assets.** `src/`, `index.html`, saves and every earlier overlay are untouched (test-enforced).

## Build and switches
`node tools/package.js`, then the `comparison-v8` .. `_v8_4_5` builds in order, then `python3 tools/qa/comparison-v8_4_6/build.py` (copies `dist/ChamberV845` to `dist/ChamberV846`, adds `chamber-ch70.css/js`, writes `CH70.json` with hashes).
`?ch70c=A|B` (Alt+Shift+Y cycles off/A/B) for the Chamber; `?ch70h=A|B` (Alt+Shift+U) for History "Your career". Independent of `?ch52/59/63/67`. Default off. Desktop only.

## Problems found in V8.4.5 (screenshots `sidebyside/`, left column)
- Chamber: the seating plan starts below the fold. At 1440x900 the hemicycle bottom is at 984 to 1703 px (window 900), 0 of 99 seats in view for populated careers.
- History: a banner, a tile sheet and two columns; the career timeline shows 14 events, no chronology by year, an empty career shows blank cards.

## Designs
| | Idea |
|---|---|
| **Chamber A: floor board** | Slim masthead; the production seating panel (legend, colour select, member finder in one strip) on the left with the chamber figures under it; on the right the live desk: meeting, signature desk, your bills, business, last division. Leaders, committees, caucus and records below. |
| **Chamber B: rail board** | Three columns: your desk (signature, your bills, leaders) on the left, the hemicycle in the middle with figures below, the floor (business with Project vote, last division) on the right. |
| **History A: ledger** | Compact banner and measures; one chronological career record (newest first, grouped by year, type chips with counts that filter in place) beside the production voting record, allies, promises and laws. |
| **History B: year board** | One column per year (latest four open, older years collapsed) oldest to newest, with the production panels below. |

Chamber panels are **moved, not rebuilt**: every control is the production control. History entries come only from stored dated fields (`G.ms`, `me.car`, `me.acc`, `G.dl`, key votes from `recOf`); the production 14-event timeline is kept in a collapsed panel. Empty career: explains what will appear, shows baseline facts (office, years, bills before the legislature, next election) and links to Chamber, Drafting, People.

## Evidence (`verify.json`, `METRICS.md`, `screens/`, `sidebyside/`; `tools/qa/ch70/verify.cjs`, `report.py`; headless Chromium, axe-core 4)
Careers: sparse legislator, populated legislator (9 quarters), populated executive (13 quarters, signature desk). Sizes 1280x720, 1440x900, 1920x1080, 2560x1600. First view = window minus the 56 px quarter bar.
- Failures 0, page errors 0, no horizontal overflow, no clipped text, in 72 layout rows.
- Hemicycle fully above the fold: original 0/12, A 12/12, B 12/12; all 99 seats in view in A and B (original 0 to 41).
- Default off: V8.4.6 without a switch has identical Chamber and History text to V8.4.5 (18/18, three careers x seeds 5, 11, 23).
- Purity: G hash and RNG state unchanged across 6 switch states x 2 screens (9/9 careers x seeds).
- Action parity: project a vote, Sign (executive), switch chamber: same saved state and same actions in original, A and B (6/6). History vote search yields identical results; chips filter with 0 calls to `render()` (3/3).
- Keyboard: Tab reaches the member finder and colour select in all four Chamber cases, every control has a name and a visible focus ring; axe (wcag2a/aa) on main content: 0 violations on 8 pages.
- Live legislative controls in view at 1440x900: original 2/2, 5/6, 3/7 (sparse, legislator, executive); A 2/2, 6/6, 4/7; B 2/2, 6/6, 7/7.
- History record rows in first view at 1440x900 (legislator): original 2, A 6, B 6.

## Limits and open items
- **A at 1280x720 trades controls for the plan**: live controls in view for the populated legislator 2/6 (original 5/6), executive 2/7 (original 2/7); B keeps 5/6 and 4/7. Judgment needed: B is stronger on small windows, A on large ones.
- Page height is not smaller everywhere: History A/B are taller than the original because they show more record (original 857 to 992 px, A 1055 to 1259, B 1128 to 1575 at 1280/1440). Chamber A legislator at 1280 is 3360 px (original 3210).
- The fixture executive is an Ohio Democrat who holds no chamber seat ("You hold no seat in this chamber" appears); the real executive path is shown by the signature desk. Citizens were not part of the three careers.
- Seats remain individual Tab stops (production behavior), so the finder takes about 105 Tab presses; not changed here.
- "The world" History tab is unchanged except the shared compact banner. One machine, fixture states, no human or assistive-technology run, no real browser zoom. Not tested against CH61/CH65 combined runtime. No mobile.
- Portrait identity art/coverage is a separate follow-up and untouched.
