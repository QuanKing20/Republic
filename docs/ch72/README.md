# CH72: portrait identity and coverage pilot

Base: CH70 `19a50c7c9c4f1849e65e666b36108f87f7e4c0a3`. Branch `claude/project-thread-euk1k3` (assigned). Draft PR, no merge, default unchanged.

## Turn it on
Settings > Display > **Distinct portraits (preview)**, or add `?pid=1` to the page address (`index.html?pid=1`). Off by default. Needs "Painted portraits" on. Research and rules: `docs/research/portrait-identity-ch72.md`.

## What changed
`src/pident.js` (new), small hooks in `pface.js` (pick, quarter assignment), `ui.js` (`render()` records and redraws once), `look.js` (gap marker), `screens.js` (leader id fix), `menu.js` (setting), `ui3.css` (compact directory cards under `body.pid-on`: 72x90 portrait instead of 110, same name, role, background and relationship cue), `tests/pident.test.js` (6 tests), `tests/harness.js`, `index.html`.

## Measured (headless Chromium, `tools/qa/ch72/audit.cjs`, three careers: A OH Democrat seed 7 safe seat 8 quarters; B TX Republican seed 11 competitive 6 quarters; C CA Democrat seed 23 up 10 quarters)
People tab (37 people, 36 colleagues + you):
| career | default distinct faces / people | duplicate groups | pilot distinct / people | duplicate groups |
|---|---|---|---|---|
| A | 28/37 | 9 | 37/37 | 0 |
| B | 27/37 | 7 | 37/37 | 0 |
| C | 29/37 | 7 | 37/37 | 0 |

Whole roster the game can show (own state chambers, own federal delegation, leaders, governor, President, justices; every person asked for a portrait):
| career | default painted/people | distinct faces | duplicate groups | pilot painted/people | distinct | duplicate groups |
|---|---|---|---|---|---|---|
| A | 170/170 | 79 | 46 | 92/170 | 92 | 0 |
| B | 242/242 | 84 | 62 | 91/242 | 91 | 0 |
| C | 195/195 | 85 | 48 | 91/195 | 91 | 0 |

Meaning: the default shows a painted face for everyone but reuses faces across different people (up to 9 per face). The pilot never reuses; people beyond the 100-identity supply are drawn with the procedural painter and flagged (dashed frame), so painted coverage of the full roster is 54% (A), 38% (B), 47% (C) with 0 duplicates. On the screens a player actually opens (People, Chamber, Elections, Office, Executive, Courts) painted coverage was 73 of 73 person-views in A and B and 67 of 70 person-views in C (3 gaps, Executive). Gaps are real, not hidden.
Library: 500 files, 100 identities, 0 exact duplicates, 0 near-duplicates (`library-audit.json`).
Dossier: the portrait of the opened person equals the card portrait (6/6 per career). Screens: People, Chamber, Elections, dossier at 1280x720, 1440x900, 1920x1080, 2560x1600, default and pilot, labelled with stable person ids (`#id`, "drawn" = procedural): `screens/` (32 images; `shots.json`: 0 page errors, 0 horizontal overflow, 0 broken images). Raw data: `audit-*.json`, `summary-*.json`.
Tests: `tests/pident.test.js` (off parity, uniqueness, player reserved, permanence through order, repeat drawing, save/load and next quarter, gap behaviour, purity: only `G.pf` changes and `R` is unchanged, synthetic id). `pface`, `portrait-*`, `a11y` tests pass.

## Asset inventory and what is missing
Present: 100 identities x 5 stages (about 28, 42, 57, 72, 85). Female (`g:0`) 52, male (`g:2`) 48. By group (presentation | skin tones: count): f 0-1 9, f 1-2 4, f 2-3 6, f 2-4 15, f 4-5 9, f 6-7 9, m 0-1 10, m 1-2 4, m 2-3 2, m 2-4 10, m 4-5 12, m 6-7 10.
Needed to give a roster of about 250 unique painted faces: roughly 150 more identities, weighted to the thin groups (male 2-3 and 1-2, female 1-2 and 2-3, plus red, blond and grey-haired people, beards, glasses, and a wider age spread within each stage). Batch requirements: same painted style as `cast*`, 5 stages per identity of one recognizable person, 575x719 to 640x800 or one fixed size, original characters, no real people, no paid API. Do not infer ethnicity from names (the game matches skin tone and presentation only).

## Stable ID allocation, import and QA (for new art)
1. Name new identities `cNNN` in the next free number, files `<id>a.webp` to `<id>e.webp` (a=28 ... e=85). Never rename or replace an existing id: the pilot records ids in saves.
2. Append `{"i","g","sk","hc","fh","gl","b":[0,1,2,3,4],"n":5}` entries to `assets/portraits/index.js`. Appending is safe: recorded faces never change.
3. `python3 tools/qa/ch72/library-audit.py` (files vs catalog, exact and near duplicates), then `node --test tests/pident.test.js tests/pface.test.js`, `node tools/qa/ch72/audit.cjs pilot out.json` and `node tools/qa/ch72/summarize.cjs out.json`, then `node tools/qa/ch72/shots.cjs docs/ch72/screens`.

## Limits and open items
- 100 identities: full-roster uniqueness is impossible until art is added (numbers above).
- No reclaiming of faces from retired or dead people; over a long career the supply runs out sooner. Decision needed once more art exists.
- First-drawn first-served: two players with the same seed who open different screens get different faces for the same NPCs. Same game, same person, same face always.
- Only People tab cards were redesigned (compact). Other screens keep their portrait sizes; no dossier redesign. One machine, fixture careers, not a human playtest; no keyboard or zoom run in this pilot (controls unchanged).
- Mirrored portraits (`pfm`) are not used for recorded faces.
