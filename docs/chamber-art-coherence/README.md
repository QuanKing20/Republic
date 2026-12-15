# Republic · FB2 CHAMBER 02 — scene/art coherence

**Internal visual review only. No production merge, no spending, no owner acceptance inferred beyond Opening C.** Branch `freebuff/chamber-art-coherence-1215` starts from exact #283 `aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df`. The work is an additive, scoped overlay inside the comparison build; production `src/`, the shared shell/theme, existing Elections A/B/C, Press Print/Broadcast, campaign rules, maps and save shape are unchanged.

## Reference

Pinned Chamber C source: #266 `9c2b61e0a7c558863b8dfaa62545a84e3a303156`, `tools/qa/opening/opening.css`, selector `.op-C`.

| Token | Value |
| --- | --- |
| paper | `#10151c` |
| panel | `#1b2128` |
| ink | `#fff4d9` |
| soft | `#d3cabb` |
| line | `#59554e` |
| accent | `#f4cd85` |
| inverse | `#261a10` |

Display serif: Georgia. UI sans: Segoe UI. Overlay tokens use the `--ca-*` prefix and are scoped to `.ca-el` and `.ca-press` only.

## Audit — assets and screenshots

Full machine inventory: [`inventory.json`](inventory.json). Every scene manifest hash matches its file on disk.

- `assets/scenes/index.js`: **14** WebP scene plates, **1,866,930** bytes total. Four office plates and ten optional/context plates. `assets/scenes/candidate-provenance.json` covers **10** plates at base `ce9d53086e0ee837d2b1738933c48d1947916acc`, reviewed locally with `qwen3-vl:8b-instruct`; its gate is `local browser and asset integrity passed; final visual approval pending`. Review scores are not owner approval.
- `assets/portraits/`: **500** WebP portraits, **11,937,068** bytes. `assets/portraits_wip/` has 1 file. Portraits are character art and are used only through the existing `portrait()` helper; no portrait was added as a scene treatment.
- `qa/screenshots/` (same directory as `QA/screenshots` on the Windows case-insensitive filesystem): **958** files, **447,460,633** bytes, 38 top-level groups. **130** files match Elections/Press/News/Poll names; the first 80 are listed with byte sizes in `inventory.json`. Examples: `qa/screenshots/15-elections.png`, `qa/screenshots/16-elections.png`, `qa/screenshots/12-press-ledger.png`, `qa/screenshots/13-press-dispatch.png`, `qa/screenshots/art-desktop-polish/after/elections.png`, `qa/screenshots/art-desktop-polish/after/press.png`.
- Existing comparison evidence remains in `docs/comparison-1215-v3/` (72 gallery images at 1280/1440, plus preset/design records).

### Relevant scene plates (exact references)

| Key | File | Dimensions | Bytes | SHA-256 | Local provenance score/gate |
| --- | --- | --- | --- | --- | --- |
| `campaign-hq` | `assets/scenes/campaign-hq.webp` | 1024×576 | 156,992 | `264da114e9d84be77e15072b3cf2a0d65274264d8ac41574107dce6d8c87e492` | 5 / 5 local VL score, issues `[]`; gate pending; **excluded from Elections** after pixel review |
| `news-room` | `assets/scenes/news-room.webp` | 1024×576 | 114,256 | `d819e2c3ae2224f51ee4c2fbe5f078651cbbc0f445634375616ad410468670bf` | 5 / 5, issues `[]`; gate pending |
| `legislative-chamber` | `assets/scenes/legislative-chamber.webp` | 1024×576 | 212,574 | `545d5b6527a67f9e730b90638e2f6b204892b28a515dcacc54592ddf93313fe0` | Opening C keeps this plate; not changed |
| `national-atlas` | `assets/scenes/national-atlas.webp` | 1024×576 | 193,240 | `a020f06538678f8b6ec6c1cafeec9a2185065a0db5bcb440a58e20029bfcd776` | Not a map; see gap below |

All 14 plates, dimensions, bytes, SHA-256 and provenance entries are in `inventory.json`.

### Context → artwork map and gaps

| Political context | Existing art use and exact source reference | Finding | Recommendation (not an approval) |
| --- | --- | --- | --- |
| Elections | Baseline and A/B/C draw no decorative scene art; `src/elections.css` begins with the cleaned baseline where campaign-hq was removed from the elections masthead. Original `src/menu.js` still maps `Elections` to generic `sceneH("hq", ...)`. `campaign-hq.webp` is the only semantically named Elections plate, but its pixels show a bright generic training room with blank corkboards and a party-colour board, no campaign-specific cues, and no fit with the dark C reference; the owner previously rejected it as mismatched (#65, CHAMBER 03 note). | Art was deliberately removed from the reviewed Elections options. No existing Elections plate has demonstrated fit. | Keep both new Elections treatments plate-free: D **Chamber Console** is portrait-led and E **Chamber Folio** is typographic. Do **not** restore `campaign-hq.webp`. Source or commission a reviewed Elections-specific plate before any Elections art treatment; no approval is inferred. Do not alter A/B/C. |
| Press (front page) | `src/scenes.js` maps `press` → `news-room`; `src/storyui.js` maps story kinds `int` → `news-room`, others to campaign/economic/archives. | `news-room.webp` is a broadcast/polling studio, not a print newsroom. It is the closest existing semantic press plate. | Use `news-room.webp` as a labeled newsroom/press-studio plate in **Gallery**; keep **Folio** without a plate. Do not imply a specific election result. |
| Press / Poll Watch | `src/pollwatch.js` `pollWatchH()` renders a full read-only report; no poll-specific plate exists in `assets/scenes/`. | Closest plate is `news-room.webp`, but it is not a polling-data illustration. | Reuse `news-room.webp` with the explicit caption “Newsroom research desk” in Gallery; use no plate in Folio. Record the missing poll-specific art as a gap. |
| National map | `src/elections.js` `elMapFoldH()` loads the real inline SVG map lazily; `national-atlas.webp` is an office/globe scene, not a map. | A scene plate would misrepresent map data. | Keep the real SVG/atlas map and lazy load; do not use `national-atlas.webp` as a map. |
| Other existing contexts | `src/menu.js`/`src/scenes.js`: `chamber` → `legislative-chamber`, `draft` → `drafting-room`, `laws` → `law-library`, `nation` → `national-atlas`, `people` → `archives`; `src/econui.js` maps economic/power/justice/archive reports; `src/legview.js` uses `legislative-chamber`. | Semantically grounded except the Press/Poll and map mismatches above. | Leave these contexts unchanged in this assignment. |

No external art download, GPU job, new asset, or invented approval was used.

## Two Chamber treatments

Both live only in `tools/qa/chamber-art-coherence/chamber-art.js` and `.css`, copied into the disposable comparison build. The overlay wraps the pinned `electionsPreviewActive`, `electionsView` and `vN` and delegates all other modes to the pinned renderers.

| Group | New choice | Treatment | Art |
| --- | --- | --- | --- |
| Elections | **D · Chamber Console** | Portrait-led Chamber console: C hero tokens with a CSS-only warm glow (no scene plate), candidate portrait, race status, deployment console (`elActionsH("C")`), race brief/aside, existing real actions/polling/opponents/filing/record/context. | **None.** `campaign-hq.webp` is excluded; no existing Elections plate has demonstrated fit. |
| Elections | **E · Chamber Folio** | Typographic editorial command desk: ruled masthead, five-column facts strip, numbered top-ruled panels, two-column action ledger (`elActionsH("A")`), no scene plate. | None (existing portrait helper only where the pinned UI already uses it). |
| Press / Poll Watch | **C · Chamber Gallery** | `news-room.webp` masthead plate, front-page lead/editorial/story index, Poll Watch overview/archive/detailed analysis with real `G.news`/`G.pw`/`pollWatchH()` data. | `news-room.webp`, labeled newsroom/research desk. |
| Press / Poll Watch | **D · Chamber Folio** | Typographic three-column front page and flat ruled poll report; detailed analysis preserves the original report content with Chamber tokens. | None. |

Existing Elections Original/A/B/C and Press Original/Print/Broadcast remain untouched. New choices are selectable in Designs (`Elections` → D Console / E Folio; `Press` → C Gallery / D Folio) and by URL query, e.g. `?look=original&elections=D`, `?press=C&poll=1`. The comparison package namespace stays `republic.compare07.*`.

**Token-contract note:** CHAMBER 01 (#287) published a `body.chm` / `--ch-*` contract after this branch was cut from exact #283. This isolated overlay keeps `--ca-*` tokens with the same pinned C values and `.ca-el` / `.ca-press` scope; it does not edit #287 or the shared shell. FB1 should reconcile token names when transferring these treatments into a combined comparison. Evidence currently uses `Elections D = Chamber Console` and `Press/Poll C = Chamber Gallery`.

## Verification

Command: `node tools/qa/chamber-art-coherence/audit.cjs` and `NODE_PATH=<QA node_modules> node tools/qa/chamber-art-coherence/verify.cjs` against the built `dist/Comparison/Game`. Evidence: [`evidence.json`](evidence.json); screenshots: [`screens/`](screens/) (24 four-size shots plus four 1440 archive/detail shots).

- **Four sizes:** 1280×720 (DPR 1), 1440×900 (DPR 1), 1920×1080 (DPR 1), 2560×1600 (DPR 1.25). Six screens per size (Elections D/E, Press C/D, Poll Watch C/D); zero horizontal overflow anywhere (document, main, nav and Chamber root all 0 px).
- **Actual pixel contrast:** each screen scrolled in full, glyph pixels compared with the background beneath them, fixed command bar excluded. **0 failures** across 24 screen audits. Minimum ratios: 6.97 at 1280/1440/1920; 5.76 at 2560 (Press D).
- **Axe:** scoped WCAG A/AA scan at 1280 on Elections D/E and Press/Poll C/D: **0 violations** in all six.
- **1280 decision visibility:** campaign actions visible above the fixed command bar: **15/15** for Existing A, B, C and new **D, E**.
- **Preservation:** Elections Original/A/B/C render without `.ca-el` (A/B/C keep 15 action buttons); Press Original/A/B render without `.ca-press` (A/B keep `.mp`). Focused tests `tests/comparison-v3.test.js` and `tests/campaign-lifecycle.test.js`: **23/23 pass** (includes #267 lifecycle fixes). `node tools/qa/scene-art-integrity.js` passes and no asset file changed.
- **Interaction and save purity:** opening the lazy map/brief folds, switching section/filter/story/outlet/metric/records/detail/view and returning leaves `saveText()` and RNG state `R` identical for Elections D/E and Press/Poll C/D. Real `Raise money` action reduces `G.cap` 4→3 and changes the save. The real map loads 52 SVG paths; polling display matches `elPollData()` (`55.6%`); ballot undecided matches live poll data (20%); poll archive rows and four detailed-analysis cards match the real data.
- **Performance (one Windows Chromium machine; not native/GPU):** Elections render median 5.4–8.8 ms across sizes (403/379 nodes, about 4.4–4.5 MB heap after GC); Press/Poll render median 2.4–5.2 ms (152–183 nodes). Scroll test: median 16.7 ms in every run; 23 of 24 screen-size runs complete 54–55 frames with p95 ≤16.8 ms and zero long frames. The 2560×1600 Elections D run recorded 51 frames, p95 33.4 ms and 2 long frames in this single measurement (still above 30 fps).
- **Existing gallery verification:** old V3 browser compatibility check (`ONLY=1280,1440`, legacy #264 fixture) passed with no errors and generated the prior 72 gallery screenshots alongside the 12 Chamber gallery images.

## Package and reproduction

The comparison package now has gallery sections for the six Chamber shots at 1280/1440, plus the existing presets/Legislature/Executive galleries; the ZIP manifest and extracted-copy verification cover the new files. ZIP is built from a clean committed checkout with `python tools/qa/comparison-v3/bundle.py dist/Republic-Comparison-V3-<short>.zip`, then extracted and checked with `node tools/qa/comparison-v3/verify.cjs <extracted folder>`. Exact path, size and SHA-256 are posted in the #63/#65 handoff.

```sh
rm -rf dist/Comparison && python tools/qa/comparison-v3/build.py
node tools/qa/chamber-art-coherence/audit.cjs
NODE_PATH=<QA node_modules> node tools/qa/chamber-art-coherence/verify.cjs
NODE_PATH=<QA node_modules> LEGACY=qa-report/legacy-264.json LOG=qa-report/browser-chamber-compat.json ONLY=1280,1440 node tools/qa/comparison-v3/check.cjs dist/Comparison
node --test tests/comparison-v3.test.js tests/campaign-lifecycle.test.js
python tools/qa/comparison-v3/bundle.py dist/Republic-Comparison-V3-<short>.zip
unzip dist/Republic-Comparison-V3-<short>.zip -d qa-report/chamber-preview
node tools/qa/comparison-v3/verify.cjs qa-report/chamber-preview
```

Limits: no native Windows assistive-technology test, no hosted-independent review yet, no mobile/engine work, no owner approval beyond Opening C, and Foundry #282 / Election Night remain pending and are not accepted here.
