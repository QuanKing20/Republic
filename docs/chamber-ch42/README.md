# CH42 — Character creator and information quality (comparison-only, no default switch)

Base: #321 head `5b492b051a0186652116c2f6241fb549647ca990` (CH40 on V8.1). Branch `claude/chamber-creator-and-information-1217`. Author-only evidence, **not** independently verified, no owner choice or grade assumed, no merge. Refs #63 #65 #311 #321.

Run it: `python3 tools/qa/comparison-v8_1/build.py && python3 tools/qa/comparison-ch40/build.py && python3 tools/qa/comparison-ch42/build.py`, open `dist/ChamberCH42/Game/index.html`.
Switches (default off = exact V8.1): `?ch42=A|B|off` creator, `?ch42i=R` Office/People/Stories candidate, Alt+Shift+C cycles the creator. Overlay only (`tools/qa/comparison-ch42/`); no `src/` change, no `G`/`NG` writes, no `rnd()`, no new or generated art, same painted portraits and the same steps and handlers.

## What was wrong in the V8.1 creator (measured on `creator/off-*`)
1. Portrait step, nothing chosen: the right panel is a ~450 px dashed empty frame over a dim chamber photo; 29% of the width says only "Select a face".
2. Identity: the form fills about half the width and the lower 40% is blank; the aging strip lives in the far panel.
3. Portrait gallery: capped to `--high × 1.05`, so tiles are small and a band of empty space sits under the pager at every size.
4. Review: the dossier frame is offset from its own text (text overruns the box).
5. Preview facts appear only after a portrait exists, and say nothing about what is still undecided.
(An earlier selector mismatch is fixed: the creator is `.op-C .op-stage`, `#stp`, `#pv`, `.op-person`, `.op-unset`.)

## Two creator designs (`creator/A-*`, `creator/B-*`)
- **A "Casting desk"**: two columns kept. The empty frame becomes a compact "Candidate file": a 96 px portrait slot (dashed when empty, framed when chosen) beside name and party, over a six-line checklist (Portrait, Name and age, Politics, Before politics, Platform, Starting point). Each row shows its value or "Not chosen yet / Not entered yet"; the current step is ringed, completed steps are filled. Every fact the V8.1 preview showed is still there. Gallery gets the freed width; the aging strip moves beside the name form.
- **B "Studio strip"**: the preview collapses into a one-line candidate bar under the step tabs (60 px portrait, name, party, age, outlook, profession, home, start, platform), and the form gets the full width. The gallery fills the width (two rows of large tiles). Identity form and aging strip sit side by side. At heights ≤ 800 the portrait step drops its intro sentence so the pager stays visible at 1280×720.
- Both: Review dossier no longer overlaps (two-column text, auto height). Trade-offs: A keeps a tall right rail and a smaller gallery; B shows less of the selected face at once (60 px) but wastes no space; B's empty bar says "Browse every portrait…" inline.

## Office, People, Stories candidate "R" (`info/R-*` vs `info/off-*`)
Builds on CH40 A and returns what CH40 A hid: Office press echo (closed `<details>` "Press echo · N headlines"), the district sentence, People relationship distribution bar, legend and counts, the trust note, each person's background (one line, ellipsis), and all three outlets' names, reach and leaning in the Stories rail (empty ones stay named). Compactness is by layout and disclosure only. Stories hero: V8.1 uses the Archives plate; CH40 swapped in `news-room`, a broadcast set with market charts (unrelated to political situations, rejected here). Tested existing scenes by contact sheet; R uses a neutral art-free header because a list of situations has no single subject, while each open case keeps its own existing thematic context picture (`storySceneH`, untouched). Alternatives for the owner: V8.1 `archives` (acceptable, case-file meaning) or `legislative-office` (repeats the Office hero).

## Checks (`audit-*.json`; creator 138 rows, function 18, information 72)
- axe (wcag2a/2aa/22aa) on the creator stage (138 rows) and `main.view` (72 rows): 0 violations in all 210 rows (final run, after the A scroll-region fix). Sideways overflow: none. Page errors: 0.
- Keyboard: Tab order on step 1 for off/A/B at all four sizes: 13–14 stops, every stop has a visible ring, none off-screen. The A preview panel became a focusable scroll region at 200% zoom (fixed with `tabindex=0` when it scrolls).
- Function (real clicks, every size): Next disabled before a portrait; one portrait selected (`aria-pressed`), preview image shown, Next enabled; name and age (52) retained going to Review; Back ×5 returns to the gallery with the portrait still selected and the name/age intact; route button jumps to Review; end state `{pid,name,age,pos,pri,state,start,bg}` identical across off, A and B at 1440×900.
- Information retention (R vs V8.1, citizen and office holder, 6 settings, Office/People/Stories): every V8.1 text line is still in the DOM; 0 lines missing in all 36 R rows; at most 3 lines per Office screen (the press headline and its date) are visible only after opening the press fold.
- Contrast: measured ratios of the new text over its solid panel: 9.99–17.0 (:1). axe reports `color-contrast` as "incomplete" on image-backed regions (cannot be computed); those are **not verified**.

## Limitations (not possible here or not done)
- No real browser page zoom (Playwright cannot drive Chromium's zoom; 200% is emulated with 640×360 and 720×450 at DPR 2). No Windows, DPR 1.25, screen reader or high-contrast run.
- Keyboard checks are Tab order and rings only; no verification that reading order matches visual order beyond A/B keeping the original DOM order.
- Contrast not computed over images; creator covers the C Chamber presentation only (A Civic and B Gazette unchanged). One seed, Ohio, Democrat. People shows the first page only. No independent reviewer, no task trials, so U1/U2 (#311) are not graded and nothing is claimed about preference. The opening "Designs" panel and the real save/start path were not changed.
- Evidence folder is ~22 MB of JPEGs (quality 78).
