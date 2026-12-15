# Executive design repair — 2026-12-15

Branch `freebuff/executive-design-repair-1215` from the released #261 head
`0cc22c4edaf7cbef56e259ef01a60af1f73b1261` (its tree is #261 work `a1365ef8d`). The comparison baseline is #259
`6856d2a7fb6814ea4989ae018394552626c5c4cb`.

This lane repairs the Executive design-lock failure in #261. It adds no artwork, changes no approved original, makes
no playtest-kit change, no mobile change, no merge and no spending. The design-lock test and workflow are unchanged.

## The failure reproduced

Run 49419735991 job 152116844229: `node --test tests/executive-design-preservation.test.js` passed 5/5, then
`tools/qa/executive-design/browser-lock.js` failed all six gov/pres layouts:

```
FAIL gov-1280x720   hero is only 76 px tall; hero has no painted scene
FAIL gov-1440x900   hero is only 78 px tall; hero has no painted scene
FAIL gov-1920x1080  hero is only 78 px tall; hero has no painted scene
FAIL pres-1280x720  hero is only 76 px tall; hero has no painted scene
FAIL pres-1440x900  hero is only 78 px tall; hero has no painted scene
FAIL pres-1920x1080 hero is only 78 px tall; hero has no painted scene
```

**On this Windows machine, on the unmodified `0cc22c4ed` tree** (`QA/screenshots/executive-design-repair/lock-before.txt`):

```
FAIL gov-1280x720  hero is only 81 px tall; hero has no painted scene
FAIL gov-1440x900  hero is only 83 px tall; hero has no painted scene
FAIL gov-1920x1080 hero is only 83 px tall; hero has no painted scene
FAIL pres-1280x720  hero is only 81 px tall; hero has no painted scene
FAIL pres-1440x900  hero is only 83 px tall; hero has no painted scene
FAIL pres-1920x1080 hero is only 83 px tall; hero has no painted scene
Executive design lock failed: gov-1280x720, gov-1440x900, gov-1920x1080, pres-1280x720, pres-1440x900, pres-1920x1080
```

The height differs by a few pixels between platforms (font metrics); the failure is the same six cases: the `.xhero`
band is under the lock's 90 px minimum and contains no `svg`, `img` or `canvas`.

**Root cause.** #261 replaced `scenePaintH(...)` in `heroH()` with a new `bandPaintH()` that returned nothing when the
screen banner above already painted the same file, and added CSS that turned a no-paint `.xhero` into an 81-83 px
strip. That removed the painted hero the design lock protects. The real duplicate was the other way round: on a
governor's or president's Executive screen, `banner()` in `src/menu.js` used `sceneH("ceremony", ...)`, whose
`decorativeSceneH("ceremony")` painted `officeSceneKey(G.off)` — the same `governor-office` / `president-office` file
the hero below paints.

## The fix

One picture, in the hero; a text masthead above it.

1. **`src/govui.js`** — `heroH()` paints `scenePaintH(l==="F"?"president-office":"governor-office")` again, the
   accepted markup from #192. The painted hero is 150 px high at 1280, 1440 and 1920.
2. **`src/menu.js`** — the Executive `banner()` uses kind `"executive"` for a governor or president. `decorativeSceneH`
   has no plate for that kind, so `sceneH` renders the same title, kicker and subtitle in the compact text masthead
   from `interface.css` (`.shell main.view > .scene:not(.editorial-hero)`: 116 px caption, no painting). It is not an
   empty section: it carries "THE GOVERNOR'S OFFICE" / "THE WHITE HOUSE", the officeholder's name and the screen's
   one-line description. A legislator keeps the painted `legislative-office` banner; the hero below paints the
   executive they report on, so the two plates differ.
3. **`src/scenes.js`** — `bandPaintH` removed; it has no callers.
4. **`src/ui3.css`** — the desk-strip rules removed (`.xhero:not(:has(>.scene-paint.is-ready))` etc.); the accepted
   `.xhero` rules (`min-height:110px`, `:has(>.scene-paint.is-ready){min-height:150px}`) remain. The comment now names
   the new owner of the choice, `banner()`.

No other change from #261. Press (one navigation row), Elections (cycle card under the name, 66% 40% plate framing),
Office/People (two rooms, `archives` for People) and the People relationship bar keep the exact code and evidence of
`0cc22c4ed`. Relative to `0cc22c4ed`, only these four files change (`repair-delta.patch`).

## Measured, before and after

`QA/screenshots/executive-design-repair/measure.json` is one headless Chromium run at 1280x720, 1440x900 and
1920x1080 with the lock's own fixture; `before/` and `after/` are the lock's own screenshots at the same six layouts.

| Case | Before (0cc22c4ed) | After |
|---|---|---|
| gov 1280 / 1440 / 1920 hero height | 81 / 83 / 83 px | **150 / 150 / 150 px** |
| pres 1280 / 1440 / 1920 hero height | 81 / 83 / 83 px | **150 / 150 / 150 px** |
| Painted element inside `.xhero` | none | `img.scene-paint` (`governor-office` / `president-office`) |
| Plates on the gov/pres Executive screen | 1 (in the banner), hero unpainted | **1 (in the hero)**, duplicate scenes: none |
| Banner | painted 166 px (a second copy on #259's base) | text masthead 118-119 px, title and subtitle |
| Legislator Executive screen | banner `legislative-office` + hero `governor-office` | unchanged: same two distinct plates |
| Sideways scroll / page errors @ 3 sizes | false / 0 | false / 0 |

`lock-after.txt`:

```
ok   gov-1280x720
ok   gov-1440x900
ok   gov-1920x1080
ok   pres-1280x720
ok   pres-1440x900
ok   pres-1920x1080
Executive design lock passed (6 renders).
```

The lock still runs its own negative control (removing `.xhero` must fail) and its four brief-button checks at every
layout; nothing in `tests/executive-design-preservation.test.js`,
`tools/qa/executive-design/browser-lock.js` or `.github/workflows/executive-design-lock.yml` was edited.

## Checks on this branch

- `node --test tests/executive-design-preservation.test.js` (unchanged): **5/5 pass**.
- `node tools/qa/executive-design/browser-lock.js`: **6/6 renders pass** (exit 0).
- Focused design/accessibility set (executive design, opt-in, opt-in resilience, polish, sprint-visual,
  visual-intelligence, a11y, editorial-visuals, desktop-design): **94/94 pass**.
- Full suite, `node --test tests/`: **1,717 tests, 1,714 pass, 0 fail, 3 skipped** (exit 0, 372.7 s).
- `src/menu.js` is hash-pinned by the Executive opt-in evidence (`tests/executive-optin.test.js`,
  `tests/executive-optin-resilience.test.js`). Its runners were re-run on this tree:
  `node tools/qa/art-director/integration-optin.js` and `node tools/qa/art-director/optin-resilience.js`
  (both exit 0), refreshing `QA/screenshots/art-executive-optin/evidence.json`, `resilience.json` and the captures
  they describe. The tests pass on the refreshed evidence; no test assertion was changed.
- `git apply --check docs/playtest-kit/playtest-kit.patch`: passes; the kit is unchanged and still a separate patch.

## Transferable patches

- `docs/executive-design-repair-1215/desktop-polish-integration.patch` — the corrected #261 delta against #259
  `6856d2a7` (`src/` only): all five visual improvements with the Executive hero repaired. Apply to #259 with
  `git apply`.
- `docs/executive-design-repair-1215/repair-delta.patch` — the minimal correction on top of #261 `0cc22c4ed`
  (`src/` only, 4 files, +6/-24).
- `docs/playtest-kit/playtest-kit.patch` — the playtesting kit, separate and unchanged (11 added files).

## Not done

- Hosted CI was not awaited, per the lane instruction. A hosted run of `executive-design-lock` on the pushed branch
  is still the authoritative pass.
- No human playtest; the visual judgement is from the captures.
- 2x softness of the approved plates is a source-resolution limit; no artwork was made or replaced.
