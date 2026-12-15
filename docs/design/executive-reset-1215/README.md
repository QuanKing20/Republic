# Executive reconstruction (Graphics Recovery 05), 2026-12-15

Branch `claude/graphics-executive-reset-1215`, from the frozen #264 commit `145e968aa46f916a3ae4a51c2b2bff29cf031a03`.
No merge, no change to the shared integration branch, `index.html`, `src/menu.js`, saves, artwork or portraits.
Both alternatives are **off by default**; the shipped Executive screen is unchanged (the design lock passes 9/9 on it).

## Try it (plain steps)
1. Open `executive-preview.html` (double-click; same folder as `index.html`). It is `index.html` plus two files and defaults to layout A.
2. Start or load a career as governor or president, open **Executive**. The bottom row switches **A · Briefing / B · Cabinet room / Original**.
   Settings also has an "Executive screen (preview)" row. `?exg=a`, `?exg=b`, `?exg=` pick a layout from the address.
3. Opening plain `index.html` shows the original screen, exactly as before.

## What was wrong (measured on the shipped screen, governor, 1440x900)
- Three stacked headers before any decision: top bar (name, office), text masthead ("Governor Dana Whitfield" plus a tagline), hero ("The Governor's Mansion"), then a four-card "Administration priorities" box whose counts ("0 · Executive decisions") repeat the sections below it. The first decision is below the fold.
- Every section is a bordered card; the page is 2,723 px tall in a busy quarter (A 1,615 px, B 829 px).
- Bills awaiting signature are listed with no Sign or Veto control; the player has to find the bill in the Legislature tab.
- A legislator's page repeats the executive's name in a banner and again in the hero.

## Alternative A · Briefing (decision-first)
One ranked list of what needs the officeholder, soonest deadline first: decisions, bills awaiting signature (with the real Sign/Veto, `setAct('x<id>')`), cabinet nominees with their chamber outlook and the Nominate buttons, emergencies. Below it the cabinet as one table: department, head, standing with you (from `relLbl`), performance with its measured effect on that program area (`s.agf`), flags (acting head, ethics, strained, thin staffing, court setbacks, under investigation), Replace. Then "Levers of office", closed by default with a one-line status each: legislative program, budget, executive orders, orders in force, investigations. The builders behind the levers are the shipped ones (`progH`, `budH`, `ordCatH`, `ordsH`, `probesH`), so every control is the real control.

## Alternative B · Cabinet room (relationship-first)
A tabbed workspace (Desk, Cabinet, Budget, Orders, Program; arrow keys, Home and End move between tabs). It opens on Desk when something is due this quarter and on Cabinet otherwise. Cabinet is a master/detail pair: the list shows each department with its head, a performance bar and a count of decisions waiting; the detail shows the head's file (competence, record, ideological distance, your standing and the last three dated memories from `mem`), department vitals, what its performance does to the program area, the decisions and nominees that concern it, a budget stepper for its area when the budget is open, and "Order on <area>" which opens Orders with that area selected. Decisions are one line with the options visible and the briefing folded.

## What both remove
The text masthead and the second statement of the same name; the four-card priorities box; the "Government at a glance" card; per-section card chrome. What both keep: the painted hero (`heroH`, the 150 px plate, "At your desk") and the one-plate rule: governor and president have exactly one painted plate, a legislator keeps the chamber plate plus the hero's own so two distinct plates remain. The lock was not edited or weakened; `browser-lock.js` is the fixed version from `claude/executive-lock-control-fix-1215` (9220dadf).

## Research
Reused from `docs/design/DESIGN-SYSTEM.md` (PR #268): Victoria 3 dev diaries 49 and 74 (emphasis where the player decides, fewer notifications, surface relevant detail high up, jump between related panels), NN/g progressive disclosure (few options first, at most two levels). New this pass: Paradox's [Console Dev Diary 3, UI/UX and controls](https://www.paradoxinteractive.com/games/crusader-kings-iii/news/ck3-console-dev-diary-3-uiux-and-controls) and [PC Gamer's report on Crusader Kings 3 learnability](https://pcgamer.com/the-crusader-kings-3-team-is-working-hard-to-make-the-game-easier-to-learn) support "the challenge should come from playing well, not from hunting for numbers". **Only search snippets of these were read, not the full pages**; nothing beyond that sentence is claimed. No Suzerain or Football Manager claim is made (not read). The two layouts apply the principles; they are not copies of any game.

## Verification (`node tools/qa/executive-reset/verify.js`, real Chromium, DPR 1, effective viewport equals requested)
- Governor, president, legislator x 1280x720, 1440x900, 1920x1080, 2560x1600 x before/A/B (36 captures in `QA/screenshots/executive-reset/`, sheet `comparison-1440.jpg`): hero 140 px or taller with a painted plate, plate rules, no horizontal scroll, no text under 12 px (outside the preserved hero), 4.5:1 on flat backgrounds (the probe cannot judge gradients), controls 24 px or larger, no page errors, and three extra renders leave `G` and the random stream byte-identical.
- Real controls, in A and B: signing an order (spends a slot, adds the order), Sign then Veto on a bill, Replace (opens a vacancy), Nominate (a quarter later), a budget step, tab arrow keys with focus kept, save then load gives an identical game.
- `node --test tests/exgov.test.js` plus the existing Executive tests (opt-in, preservation, resilience): 37 pass.
- Render time (headless, noisy, one machine): shipped 8-12 ms median, A 14-20 ms, B 10-14 ms; JS heap 12.8 MB shipped, 16.3 A, 13.6 B. The extra time is the adapter drawing after the shipped render (the same design as the existing `exview.js`), so it is above 10 percent in relative terms and about 2-8 ms in absolute terms. Fixing it means a hook before the shipped render, which is a shared-shell change and was out of scope.

## Not done, plainly
Screen readers and Windows were not tested; only keyboard and automated checks. DPR 2 and long-career states were not run. The legislator screens keep the large chamber banner because the lock requires two plates; dropping it needs an owner decision. Scenarios are three seeded states, not many careers. Wording such as "has not dealt with you" is the game's own `relLbl` text. A is dense on a 720 px window (the cabinet table starts below the first decision).

## Design-system compatibility notes for ChatGPT Work
- Integration is two lines in `index.html` (after `src/exdesk.css` and after `src/exview.js`: `<link rel="stylesheet" href="src/exgov.css">`, `<script src="src/exgov.js"></script>`) plus `"exgov"` after `"exview"` in `tests/harness.js` `ORDER` (then drop the `load(g)` helper in `tests/exgov.test.js`). None of this was applied here because pinned evidence (`executive-optin*.test.js`, `save-gov-integrity.test.js`) hashes `index.html` and `tests/harness.js`; re-measure that evidence in the same commit. `tools/qa/executive-reset/build-entry.js` shows the exact edit; a test fails if `executive-preview.html` drifts.
- CSS is scoped to `.xg`; it sets no global rule, so it cannot leak into other tabs (unlike a body-level prototype). It uses existing tokens (`--ln`, `--pan`, `--serif`, `--sans`) and fixed colors that match `DESIGN-SYSTEM.md` slate and brass. Text floor 12 px, sentence case, serif only for headings and names, one accent (brass), amber/brass only for "needs your decision".
- It composes with PR #268's A/B shell prototypes (`?proto=`): independent flags, no shared selectors. Under B's top navigation the tab strip is not sticky, so the sticky offsets do not interact.
- JS adds globals prefixed `xg`, wraps `window.render` after `exview.js` (so the ex2 desk is drawn first and replaced when `exg` is on), and restores the shipped markup if anything throws. Interface state (`XGV`) is not saved; `SAVE_VER` stays 11.
- The Settings row is injected by the adapter so `src/menu.js` stays untouched.
- Reusing `.c` builders: inside `.xg` the `.c` card chrome and its `<h3>` are hidden on purpose; if a builder later adds a control inside its `<h3>`, it will disappear.
