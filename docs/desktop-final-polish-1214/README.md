# Desktop final polish — 2026-12-14

Branch `freebuff/desktop-final-polish-1214`, base `6856d2a7fb6814ea4989ae018394552626c5c4cb` (the consolidated
candidate of #259). This lane fixes the five visual weaknesses named in the playtest review
(`QA/playtest/VISUAL-REVIEW.md`, written on `freebuff/owner-playtest-review-1214`) and prepares the playtest kit as a
separate transferable patch.

No new artwork, no change to an approved original, no mobile work, no merge, no spending, and no file owned by another
lane. `assets/` is untouched.

## What changed

### 1. Executive: the band under the banner

**Was.** #255 stopped a screen painting the same file twice with one CSS rule. The Executive band then had no picture
and kept its 150 px height: about 1,100 × 145 px of empty dark plate under the banner, which reads as art that failed
to load.

**Now (corrected 2026-12-15).** The first attempt here moved the choice into `bandPaintH` and drew a 81-83 px desk
strip for a governor or president. That removed the painted `.xhero` hero the Executive design lock requires (six
failed renders in run 49419735991). The repair is in this branch and reported in
`docs/executive-design-repair-1215/README.md`: the hero keeps its accepted 150 px painting (`scenePaintH` in
`heroH()`), and `banner()` gives the Executive screen a text masthead when the hero paints the officeholder's own
room, so one picture remains and no section is empty. A legislator still gets two distinct plates.

### 2. Press: one row of navigation, and the edition card off the painting

**Was.** Two stacked rows of tabs ("Newspapers / Poll Watch", then the three mastheads), with the right 40 % of both
rows empty, and the "CURRENT EDITION" card sitting on the newsroom window.

**Now.** One row (`pwHead`, `src/pollwatch.js`): the three mastheads, a rule, Poll Watch, and the quarter and edition at
the far right. Measured: **one tab row at 1280, 1440 and 1920**; four buttons, one per view. The edition folio runs
under the title on the caption side, 332 px wide, with a dark plate (15.29:1 between its ink and its plate) instead of
sitting on the window.

### 3. Office and People: two rooms, not one

**Was.** Both tabs opened with the same room (bookcase, flags, leather chair, Capitol window). Seen one after the
other, they read as one screen with a different list below.

**Now.** The People banner uses the approved `archives` painting (1024 × 576) from the manifest that already ships.
The Office banner keeps the officeholder's room. If `archives` is ever missing, `decorativeSceneH` falls back to the
office plate, as before. `Stories` uses the same function and also gains the records room; both screens are about
records and dossiers, not a workplace.

### 4. Elections: the cycle card off the brightest area

**Was.** The "ELECTION CYCLE 2030 / Filing open" card cut the window and its lights, the brightest part of the
campaign plate.

**Now.** The card sits under the candidate's name on the caption column, 191 px wide, and the plate is framed at
`object-position: 66% 40%` so the room's right side (window, light and plant) stays whole. Card ink over its plate:
14.82:1, read from the rendered pixels.

### 5. People: the relationship bar says what it contains

**Was.** 98 neutral colleagues filled the bar with one grey block under a three-colour legend. It read as progress, or
as a bar that had not loaded.

**Now.** The bar is 22 px high and names its largest share inside itself ("100% neutral"). The legend carries the share
next to the count ("Neutral 98 100%"), one line says what the bar means ("Nobody in this chamber is a friend or a rival
yet. The bar fills only as you deal with people."), and the bar is a named image for a screen reader
(`role="img"`, `aria-label="Friendly 0, neutral 98, wary 0 of 98 colleagues"`). Ink over the bar: **6.19:1** from the
computed colours (WCAG AA for small text is 4.5:1), and the label does not pass the bar's right edge at any of the
three widths.

## Measurements

From the same Visual Studio capture of the same five screens at 1440 × 900, device ratio 1 (`--measure=before|after`,
`metrics-before.json` / `metrics-after.json`). *Before* is the revision the #255 work started from; *after* is this
branch.

| Screen | Plate scale | Picture shown | Heading contrast | `render()` median | JS heap |
|---|---|---|---|---|---|
| Executive | 1.424 → **1.000** | 0.248 → **0.353** | 15.11 → 15.11 | 3.4 → 3.2 ms | 14.11 → 13.17 MB |
| Office | 1.424 → **1.000** | 0.381 → **0.561** | 14.83 → 14.86 | 3.9 → 3.1 ms | 11.23 → 11.23 MB |
| People | 0.150 → 0.150 | 0.967 → **1.000** | 15.11 → 15.13 | 6.4 → 7.0 ms | 20.54 → 20.59 MB |
| Elections | 0.158 → 0.158 | 0.992 → 0.992 | 10.82 → 10.30 | 5.6 → 5.1 ms | 36.07 → 22.32 MB |
| Press | 0.163 → 0.163 | 0.962 → **1.000** | 12.34 → 11.88 | 2.2 → 2.2 ms | 53.48 → 40.18 MB |

Every heading stays far above 4.5:1. The small contrast changes come from a different crop of the same caption (the
folio no longer covers part of it). The heap figures move between runs; the two lower numbers on Elections and Press
are not claimed as a speed or memory gain.

## Checks

- Full suite on this tree: **1,717 tests, 1,714 pass, 0 fail, 3 skipped** (exit 0, 195.6 s). The 3 skips are the
  Windows symlink cases.
- Studio and gallery tests run inside that suite (`visual-studio`, `artwork-lab-gallery`, `paper-tone`, `a11y`,
  `executive-design-preservation`, `sprint-visual`, `visual-intelligence`, `editorial-visuals`, `desktop-design`).
- Real Chromium captures through the studio's own `/scene/<id>` page: 17 screens at ratio 1 and at ratio 2, **0 page
  errors, 0 missing regions**. Fault report at `after/ingame-faults.json` and `after@2x/ingame-faults.json`.
- Art faults, 1×: **7 before, 7 after**, the same name on the same screen (press, elections, executive, people). At 2×:
  9. **No fault was added or removed by this lane.**
  - The base's committed `after/ingame-faults.json` lists 2 faults across 7 screens. Running the same detector on the
    base's own committed captures gives 8, so that record was already stale against its own pixels. The before/after
    comparison above re-reads both sides with one detector; it does not compare against the stale file.
- Layout at 1280, 1440 and 1920 with a width check: the document never scrolls sideways; the Press tab row stays one
  row; the Executive painted hero stays 150 px with one plate (`docs/executive-design-repair-1215/measure.json`).
- Reading order and names: the Press row is a named group with pressed state on its buttons; the relationship bar is a
  named image; the Executive hero and its design lock pass unchanged (`tests/executive-design-preservation.test.js`
  and `tools/qa/executive-design/browser-lock.js`).

## Not done

- **2× softness of the plates.** A 830 px painting in a 1,660 px frame is a source-resolution limit. It needs a larger
  approved original, not a stylesheet, and this lane makes no artwork.
- **No human session.** Nobody has played the game with the kit. The review above is my reading of the captures, not a
  player's opinion.
- **No production change outside these six source files.** The playtest kit is a patch, not applied here.

## Playtest kit

`docs/playtest-kit/playtest-kit.patch` is the complete kit from `freebuff/owner-playtest-review-1214` (head
`53b5ec3b0`) as 11 added files, with `docs/playtest-kit/README.md` for how to apply it and run a session. It changes no
existing file.
