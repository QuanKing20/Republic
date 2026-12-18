# CH57 — portrait catalog pilot and People presentation polish

Branch `freebuff/chamber-portrait-catalog-pilot-1217`, base `19db7c22c7e88b038b233197378abb31356a45cb` (#340 CH53). This is a **default-off candidate package**. Production `src/`, `index.html`, approved assets, saves, earlier packages and the V8.4 ZIP are unchanged. No production merge, release or owner catalog acceptance is claimed. Revision **CH57-R1** fixes the cross-platform catalog hash check, records the inherited Node-22 career-holdout failure and tightens People copy/spacing; see `docs/ch57-r1/README.md`.

## What changed

- **12 new painted identities** (`cast301`–`cast312`), each with five framed age stages (`a`–`e`, ages 28/42/57/72/85): 60 new WebP files (640×800, quality 86, 1,500,646 bytes total) in `tools/qa/ch57/portraits/`. Existing IDs, seeds, files and picks are untouched. The new IDs are append-only beyond the factory's `cast300`.
- **Versioned catalog v2** in `tools/qa/ch57/catalog-v2.json` (base 100 + 12 additions, with file hashes and provenance). The candidate installer copies the new files into the candidate's `assets/portraits/` only and injects `src/chamber-ch57-catalog.js` before the overlay.
- **Catalog selection:** default is the frozen 100-identity v1 pool. `?ch57cat=1` opts a **new career** into v2 (`G.catV = 2`, optional field; save version stays 11). Legacy saves without `G.catV === 2` stay on v1 even when loaded in an opt-in page. A v2 save loaded without the query selects v2 from the saved field. Recorded `G.pf` and the player's `app.pid` always win; no recast.
- **Stable People plan:** one deterministic plan per chamber over the unfiltered roster (leadership ids, then member id). Layout, search, filter, sort, cluster and selection never change who owns a painted face. A duplicate would-be owner shows initials with an owner link; the pinned/modal dossier applies the same fallback for that person and shows the painted face only for the owner.
- **People polish (R1 tightened):** A/C use a compact hero (72 px after R1; B 96 px; baseline 150 px), a single-line hero meta box, larger/brighter card, row and table text (11–15.5 px), 82 px card portraits, 48 px member rows and 40 px table thumbnails, and a compact one-line plan note that keeps painted/initials counts and meaning. R1 also shortened status, summary note, empty-dossier and no-caucus copy and reduced toolbar, summary, panel and row spacing. B keeps its real committee/caucus groups and baseline context.
- **Former & candidates** keeps the baseline layout and applies only the same unique-face fallback.

## How to view locally

1. From the worktree root, build the candidate (remove an existing `dist/ChamberV84PeopleCh57` first):
   `node tools/qa/ch57/install.cjs dist/ChamberV84/Game`
2. Open `dist/ChamberV84PeopleCh57/Game/index.html` in Chrome/Edge (double-click; no server).
3. Add `?ch57=A`, `?ch57=B` or `?ch57=C` for the layout, or press `Alt+Shift+P` to cycle off → A → B → C → off. Add `&ch57cat=1` before starting a **new** career to opt into catalog v2. Without a query the game is the untouched baseline.
4. To rebuild the catalog manifest after changing accepted identities: `node tools/qa/ch57/build-catalog.cjs <framed dir> [accepted ids]`.

Evidence commands (Playwright, axe and pngjs from the shared graphics QA dependencies; one Windows machine):

- `NODE_PATH=/d/Documents/Republic/Graphics-QA-Dependencies/node_modules node tools/qa/ch57/audit.cjs`
- `NODE_PATH=/d/Documents/Republic/Graphics-QA-Dependencies/node_modules node tools/qa/ch57/capture.cjs`
- `python tools/qa/ch57/near.py`
- `python tools/qa/ch57/portrait-sheets.py`
- `python tools/qa/ch57/contact-sheet.py`

## Identity artwork and review

All 12 identities were generated with the existing local V6 factory pipeline (SDXL base 1.0 + `ip-adapter-plus_sdxl_vit-h`, offline model cache, same V6 prompts/references/seeds, 768×960 anchors at age 42, img2img age stages). No downloads, paid APIs or new dependencies were used. The current factory file differs from the validated `Republic-Portrait-Factory.previous.py` only by neutral-catalog additions; the core prompt/aging/load code is identical.

- **Accepted:** 12 identities × 5 stages = 60 images. Author visual review of every stage sheet (`docs/ch57/sheets/pilot-01..04.jpg`) found no rejected identity and no missing stage. `docs/ch57/portrait-manifest.json` records 60 images, 0 automatic framing flags, `framing_mode: "conservative-no-crop-resize"`.
- **Framing limitation:** the validated factory review used OpenCV 4.12 `CascadeClassifier`; the active venv now resolves `opencv-python-headless` 5.1, which removed that class. The pilot used the factory's conservative no-crop branch (768×960 → 640×800 4:5 resize) and reviewed every frame by eye. Automatic face-crop checks were not run; a future run should restore a pinned OpenCV 4.12 review environment.
- **Author review notes / uncertainties:** `cast305` and `cast311` are profile views (the rest are mostly front/three-quarter) and gain a headwrap at age 85; `cast307` age 28 is slightly softer than its anchor; `cast304` age 85 is noticeably gaunt; `cast310` has a muted green painted backdrop rather than taupe. `cast302` rendered with a moustache/goatee and is tagged `fh=1`. `cast309` requested silver-gray and `cast312` requested auburn, but both rendered dark/warm brown at the anchor and are tagged `hc=1` (brown); the base catalog still has no `hc=4` silver-gray identity. `cast303` is tagged `sk=[0,1]`.
- **Timing / VRAM / storage (single process):** base anchors 27–79 s after the first load (first run 133.5 s including warm-up); age stages 18–31 s each in normal runs, with first-stage or contention warm-ups of 134–248 s observed on some runs; peak torch allocated memory 6,070 MB; raw PNGs 53,886,794 bytes total; framed WebP 1,500,646 bytes total. Running two GPU jobs at once roughly quadrupled per-stage time; generation was run as one job. `docs/ch57/timing.jsonl` has the per-image records.
- **Provenance / license:** generated locally from the existing offline model cache; model and adapter are the same as the existing library (`docs/research/portrait-ai.md`, `docs/research/portrait-identity.md`). No new license review or owner acceptance is claimed; the existing OpenRAIL-M/use-restriction review remains with the owner.

## Coverage, duplicates and stability

### 12-seed full unfiltered roster panel

Seeds: six CH53 seeds (OH42, OH417, PA42, TX42, CA42, NE42) plus six pre-registered holdouts (FL77 D, NY131 R, WA223 D, GA307 R, MI401 D, AZ503 R), Q0 State House, catalog v2 opt-in.

| Seed | Chamber members | Painted owners | Initials fallback | New IDs used |
| --- | ---: | ---: | ---: | --- |
| OH42 | 98 | 61 | 37 | cast301, 303, 306, 308, 309, 311 |
| OH417 | 98 | 61 | 37 | cast302, 303, 306, 307, 311 |
| PA42 | 202 | 82 | 120 | cast301, 306, 308, 309, 310, 311 |
| TX42 | 149 | 78 | 71 | cast301, 303, 306, 308, 311 |
| CA42 | 79 | 52 | 27 | cast301, 303, 308, 309, 311 |
| NE42 | 48 | 35 | 13 | cast301 |
| FL77 | 119 | 72 | 47 | cast301, 302, 303, 306, 307, 308 |
| NY131 | 149 | 73 | 76 | cast301, 303, 306, 307, 308 |
| WA223 | 97 | 55 | 42 | cast301, 306, 307 |
| GA307 | 179 | 82 | 97 | cast301, 302, 303, 306, 307, 311 |
| MI401 | 109 | 67 | 42 | cast303, 306, 307, 308, 309, 311 |
| AZ503 | 59 | 44 | 15 | cast301 |
| **Total** | **1,386** | **762** | **624** | **9 of 12 new IDs used** |

- **Stable plan:** all 12 seeds kept the same painted owners and fallback map across A/B/C, a committee cluster, search, party filter and sort. 48 dossier checks (24 fallback selections and 24 owner selections across A/C) all passed: fallback shows initials and hides the painted image; the owner shows the painted face.
- **Exact repeats:** 0 identity repeats and 0 image repeats in the rendered full rosters; prepass painted/fallback counts equal rendered DOM counts. The 12-seed panel is larger than the 100-identity base pool, so initials fallback remains necessary even with v2 (624 of 1,386 members).
- **New IDs not used in these 12 seeds:** `cast304`, `cast305`, `cast312` (they are in the v2 pool and available to other looks/seeds; no claim that every new identity appears in every panel).

### Near-duplicate research check

Same method as CH53 `near.py`: RGB, face-focused central 60% width / top 75% height crop, 32×40, MAE and normalized correlation over all 112 identities. This is a research aid, not a face recognizer.

- Exact duplicate file hashes: **none**.
- Top 60 pairs remain the original 100's pairs (MAE 17.68–24.16); **0** top-60 pairs involve a new identity.
- Nearest original for each new identity (MAE): cast301 26.22, cast302 25.58, cast303 25.97, cast304 34.20, cast305 25.27, cast306 29.93, cast307 24.80, cast308 28.82, cast309 34.65, cast310 27.26, cast311 27.85, cast312 30.28. Minimum new-to-original MAE is 24.80 (`cast307` vs `cast135`), above the original top-60 cutoff 24.16.
- Full report: `docs/ch57/near-report.json`; top pairs: `docs/ch57/near-pairs.json`; contact sheet: `docs/ch57/near-pairs.jpg`.

### Catalog save/load receipts

- **Legacy v1 freeze:** a save created without opt-in has catalog v1, pool 100, no added IDs. Loaded in a page with `?ch57cat=1`, it still selects v1 (pool 100), keeps `G.pf`, `app.pid`, 25 sampled faces and the chamber plan identical; `G.catV` is not set to 2.
- **v2 opt-in new career:** `?ch57cat=1` new career selects pool 112, `G.catV = 2`, save text contains `"catV":2`. After 8 real quarters (`tick(1)`), the player age moved 36 → 38, `app.pid` stayed `unique05`, the player's face file stayed `unique05b`, and all 27 recorded `G.pf` entries were kept. Loading that save in a fresh page **without** the query selects v2 (pool 112), keeps `G.pf`, `app.pid`, sampled faces and the chamber plan identical.
- **Default-off equality:** base V8.4 vs candidate without a query is pixel-identical at 1440×900 for sparse OH42 and rich net22 (0 differing pixels; PNG SHA-256 equal in `audit.json`). No overlay DOM or `data-ch57` is present.
- **Catalog hash portability (R1):** `assets/portraits/index.js` has the same git blob at base and head (`b5e5644b...`). Windows CRLF checkouts hashed bytes to `845beb23...`; committed LF bytes hash to `c723279d...`. Catalog v2 now pins the checkout-independent canonical LF SHA-256 (`c723279d...`), the git blob id, and keeps the historical CRLF pin as `baseIndexSha256LegacyCrlf`. Tampered-index, LF/CRLF and git-blob checks are in the test.
- **State preservation:** in the rich authentic net22 save, opening dossiers, switching A→B→C and selecting a caucus leaves `JSON.stringify(G)`, `G.pf` and `localStorage` unchanged. Save version stays 11.

## People presentation evidence

- **CH53 baseline reproduction:** 6-seed baseline still gives 216 visible, 28 exact image repeats, 49 identity repeats (#334). CH53 overlay A/B/C: 674 people per variant, 347 painted unique, 327 initials, 0 repeats, prepass = rendered, near co-occurrence 125 pairs (min MAE 17.68).
- **32 matched captures** (1280×720, 1440×900, 1920×1080, 2560×1600 × sparse Q0 / rich net22 × baseline/A/B/C) + **9 extras** (empty states, Former & candidates, B modal dossier) in `docs/ch57/screenshots/`; manifest `docs/ch57/captures.json`. All 32 + 9: 0 page errors, 0 document overflow, 0 main overflow, 0 clipped controls. Contact sheets: `contact-sparse.jpg`, `contact-rich.jpg`, `contact-1440.jpg`, `contact-extras.jpg`.
- **Interaction/keyboard/axe:** `Alt+Shift+P` cycles off → A → B → C → off; in-place search keeps focus (`Barlow` → 3, restored), party filter (37 Democrats) and Clear filters work; pinned dossier opens inline in A/C and releases baseline `inert`; B keeps the modal dossier; chamber tabs and Former fallback work. axe: 0 violations in `.ch57-ws` for A/B/C and in default-off People scope (wcag2a/aa, 21a/aa, 22aa). Screen-reader AT was not run.
- **Former rich:** 51 cards, 43 painted unique images, 8 initials, no overlay layout replacement.

## Evidence files

- `docs/ch57-r1/` — R1 portability note, same-size before/after 1440×900 captures and contact sheets, age-sheet copies, `coverage.json`, and `holdout.json` with exact base/candidate Node 22 vs Node 26 evidence.
- `docs/ch57/audit.json` — full audit (baseline, overlay, CH57 12-seed panel, catalog, axe, keyboard, interactions, pixel equality, save preservation).
- `docs/ch57/captures.json` — 32 + 9 capture manifest with hashes and metrics.
- `docs/ch57/portrait-manifest.json`, `docs/ch57/timing.jsonl`, `docs/ch57/sheets/` — artwork review sheets and generation records.
- `docs/ch57/catalog-v2.json` — versioned catalog manifest (copy of `tools/qa/ch57/catalog-v2.json`).
- `docs/ch57/catalog-original-1..4.jpg`, `catalog-new-1..4.jpg`, `catalog-new-anchors.jpg`, `catalog-all-1..5.jpg`, `near-pairs.jpg` — contact sheets including the original 100 and the 12 additions.
- `docs/ch57/near-report.json`, `docs/ch57/near-pairs.json` — duplicate research check.
- `docs/research/ch57-portrait-catalog.md` — research/implementation note.
- `tools/qa/ch57/` — overlay, installer, catalog builder, audit, capture, near/sheet scripts, identities spec, 60 portrait files.
- `tests/chamber-ch57-portrait-catalog.test.js` — regression receipt.

## Limitations

- Author-collected headless Playwright Chromium on one Windows machine; fixture states and deterministic seeds. No hosted CI, Firefox/Safari, screen-reader AT, independent critic/human visual approval or owner catalog acceptance.
- Framing used conservative no-crop resize because the active OpenCV 5.1 lacks `CascadeClassifier`; automatic face-crop checks were not run. All frames were reviewed by eye.
- Near-duplicate analysis is a face-crop MAE/correlation research aid, not a trained face recognizer and not proof of dissimilarity.
- Catalog tags are prompt-derived with visual corrections noted above; the original 100 tags remain provisional.
- The candidate is default-off and separate: no production/default switch, no merge, no ZIP rebuild, no production asset changes. The candidate build `dist/ChamberV84PeopleCh57/Game` is gitignored and rebuilt by `tools/qa/ch57/install.cjs`.
- R1 inherited holdout: `tests/career-holdout.test.js:43` fails identically on exact #340 base and candidate with Node 22.23.5 (holding 1/5) and passes identically with Node 26.14.0 (holding 4/5). No simulation change was made; see `docs/ch57-r1/README.md` and `holdout.json`.
