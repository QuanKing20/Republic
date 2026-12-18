# CH61 — Consolidated desktop visual comparison and player-journey audit

**INTERNAL COMPARISON — NOT AN APPROVED RELEASE.** Branch `freebuff/chamber-integrated-visual-review-1218`; exact base #345 `a78f29c4c2ed89e3c5971a58f9f09607d7660eee` (V8.4.1 #337 `4be6ae7b` + CH58). No production merge, no release marker, no paid resources, no new portraits or GPU work.

**Authorship disclosure:** Freebuff 1 authored CH57/CH57-R1 (People layouts and the 12-identity portrait catalog v2). This review does not certify its own artwork. Independent art review and owner catalog acceptance remain open. CH51/CH58 and CH56 are other authors' work and were reviewed here as integrated layers.

## What was built

A single separate, reproducible, default-off desktop comparison package under `tools/qa/ch61/`, built over a **copy** of the verified V8.4.2 build (`dist/ChamberV842`):

| Layer | Source pin | Content |
| --- | --- | --- |
| V8.4.1 base (#337) | `4be6ae7b6ee295b6a850dc3d3d3dc9652393edfa` | Verified V8.4.1 package and CH51 accessibility overlay |
| CH58 (#345) | `a78f29c4c2ed89e3c5971a58f9f09607d7660eee` | Cross-screen finish overlay (`?ch58=on`) |
| CH57-R1 (#344) | `c2f810becc3d8142402f7413c86572185c69d190` | People A/B/C, versioned catalog v2 (12×5 = 60 frames), frozen v1 |
| CH56 (#342) | `1c0d01e1789a5eb2562f35c735d6646f57ecf005` | Elections A/B/C and Office A/B/C overlay views |

`node tools/qa/ch61/build.js` copies `dist/ChamberV842` to `dist/ChamberV84Consolidated`, verifies every frozen overlay copy against the exact git blob of its source pin, rejects conflicts/missing anchors/overwrites, and writes `CH61-MANIFEST.json`. Production `index.html`, `src/`, `assets/portraits/index.js` v1 and every earlier package/branch are unchanged. `CH61-MANIFEST.json` (committed copy: `docs/ch61/manifest.json`) records source/overlay hashes, frozen production hashes, the conflict decision and every control.

### Explicit conflict found and resolved (not silent)

CH56's Elections comparison views compete with the inherited V8.4.1 CH19/CH26 Elections preview: the default `look=dusk` preset renders Elections `C` through `electionsPreviewActive()` and bypasses the normal `V[tab]` dispatch where CH56 hooks in.

- **Decision:** while a CH56 Elections variant is explicitly chosen (`ST.elx > 0`), `electionsPreviewActive()` yields so the CH56 variant renders. At `ST.elx = 0` (default), the inherited V8.4.1 Elections choice is untouched. No automatic best-of.
- **Storage adaptation:** CH56 originally used a separate `rpsSetCh56` key over production `rpsSet`; in this package `ST.elx`/`ST.ofx` live in V8.4.1's existing comparison namespace (`republic.compare12.rpsSet`). Production `rpsSet` is never touched. Verified by audit: Settings selects exist, selecting `elx=1` sets `ST.elx`, and only `republic.compare12.rpsSet` is written.
- CH57 and CH58 overlays are byte-identical to their source pins and remain default off. No new portraits, no edits to CH57 art.

### Controls (all explicit, all default off)

- Settings → **Elections screen (comparison build)**: Original / A · Race board / B · Standings sheet / C · Terrain desk; also `?elx=1|2|3` and the in-page Original/A/B/C switch.
- Settings → **Office screen (comparison build)**: Original / A · Triage / B · Day sheet / C · Authority board; also `?ofx=1|2|3` and the in-page Original/A/B/C switch.
- People: `?ch57=A|B|C` (or `?ch53=`), Alt+Shift+P cycles off → A → B → C → off.
- Catalog v2: `?ch57cat=1` opts a **new** career into v2 (112 identities); legacy saves keep v1 (100 identities) and recorded faces.
- CH58: `?ch58=on` or Alt+Shift+F.

## Fixed panel and evidence

Author-collected Playwright Chromium on one Windows machine, offline file:// package. **164 screenshots** in `docs/ch61/shots/`:

- Default-off: all 15 tabs at 1280×720, 1440×900, 1920×1080, 2560×1600 (dense governor fixture) plus all 15 at 1440×900 for sparse legislator and citizen (no office) states.
- Variants: People A/B/C at four sizes dense + 1440 sparse/citizen; Elections CH56 A/B/C at four sizes dense + 1440 sparse/citizen; Office CH56 A/B/C at four sizes dense + 1440 sparse/citizen; catalog v2 A/B sparse; Elections look=original reference.
- CH58 on: Press/Executive/Drafting at four sizes; creator off/on at 1440 and **emulated** 200% (720×450 @2× and 640×360 @2×), clearly labeled as emulation, not real browser zoom.
- 5 labeled contact sheets: `contact-tabs-1440.jpg`, `contact-variants-1440.jpg`, `contact-sizes.jpg`, `contact-states-sparse-citizen.jpg`, `contact-ch58-creator.jpg`.
- `inventory.json`: every tab and visible control at 1440×900 for dense, sparse and citizen states (15/15 each), plus 10 variant screens (dom geometry, headings, control labels, handlers, section classes).

### Results (author-collected)

| Check | Result |
| --- | --- |
| Default-off parity vs exact V8.4.2 (screens only; Settings has two new comparison rows) | 30/30 pairs pixel-equal (0 differing pixels), text-equal and `[G,R,DR]`-equal at 1440×900 dense + sparse; 0 page errors |
| Captures | 164; 0 page errors; 0 clipped controls; 0 main/document horizontal overflow |
| Real journeys | Wizard → review → Begin via real clicks PASS; real clicks on all 15 rail tabs PASS; keyboard Alt+Shift+P/F and People in-place search/filter/dossier click PASS; Elections A/B/C and Office A/B/C switch clicks with unchanged `[G,R,DR]` and Original return PASS; Save → Export file → change → Import via real file input + replace confirmation restores exact state PASS |
| Catalog / legacy freeze | Legacy save loads with v1 pool 100 and no `g.catV=2`; new career with `?ch57cat=1` gets v2 pool 112 and `G.catV=2` PASS |
| Axe (WCAG A/AA tags, scoped to `main.view`) | Default tabs: one inherited `map` (`Nation`) `label-content-name-mismatch` ×2. Variants: CH56 Elections B `color-contrast` ×1; CH56 Office A `color-contrast` ×6. No CH57 or CH58 axe violations in the scanned states. |
| CH58 measured fixes in consolidated package | Creator step buttons touching: off 5 → on 0; `Profession` wraps at emulated 200%: off yes → on no; Drafting Analyze row clear of footer with `?ch58=on`; Executive case list split; Press ordinals one line (visual sheet) |
| Actual Chromium page zoom (chrome.tabs.setZoom helper) | 8/8 rows pass at 150% and 200% for People A, Elections A, Office A and Press CH58: dpr matches, 0 horizontal overflow, 0 clipped controls, 0 errors (`zoom.json`) |
| Package | One extraction ZIP `dist/Republic-Chamber-Consolidated-Internal-1218.zip`: 16,520,764 bytes, SHA-256 `c6234e05dd6bca30f81c1a35537289e682b5cc35176368ca81a3ec4155409d4a`, 705 entries, 702 files verified by fresh extraction with 0 bad hashes; labeled internal comparison, checksum in `docs/ch61/package.json` |

## Prioritized concrete defects (with evidence)

1. **P1 — CH56 comparison switch has no visible selected state under the V8.4.1 dusk/foundation theme.** In every Elections and Office variant, all four in-page buttons (A, B, C, Original) render as gold pills; the active variant is not distinguishable visually even though `aria-pressed` is correct. Evidence: `contact-variants-1440.jpg`, `shots/ch56elx-1-dense-ballot-1440x900.jpg`, `shots/ch56ofx-1-dense-office-1440x900.jpg`. Real clicks work. Suggested fix: scope `.rk-switch/.dk-switch` button selectors against the shared button theme in the consolidated layer (or omit the inherited button styling) and make `.on`/`aria-pressed=true` visually distinct.
2. **P1 — CH56 Office A/C and Elections B contrast failures under the integrated theme.** Axe reports 6 `color-contrast` nodes on Office A (`ch56O1`) and 1 on Elections B (`ch56E2`). Visible: Office A queue cards (e.g. "A nomination or order is yours to make") show pale text on cream/gold backgrounds; Office C "Hire a staffer" card has the same washed-out treatment. Evidence: `shots/ch56ofx-1-dense-office-1440x900.jpg`, `shots/ch56ofx-3-dense-office-1440x900.jpg`, `shots/ch56elx-2-dense-ballot-1440x900.jpg`, `audit.json` axe sections.
3. **P1 — CH57 People B hero subtitle is clipped/occluded by the directory panel.** The fixed 96 px hero cuts "Everyone who matters to your career." at the tab/filter strip at 1440×900 in dense, sparse and citizen states. Evidence: `shots/ch57-B-dense-people-1440x900.jpg`, `shots/ch57-B-citizen-people-1440x900.jpg`, `shots/ch57-B-sparse-people-1440x900.jpg`. Suggested fix: size the B hero to its content (or move the subtitle) without restoring the old oversized hero.
4. **P1 — Owner criticism confirmed: analytical tabs share one interchangeable report skeleton.** In dense default-off state, Justice, Energy and History all start with the same `section.economic-report.institutional-report` template: painted hero band → segmented tabs → 6-cell metric strip → two-column narrative/chart body; only copy/data differ. Courts shares the same `economic-report` wrapper (with bench strip), Economy uses `section.economic-report` with one card. Contrast with distinct approved Chamber screens: Office (`office-head` + office-front), People (`people-directory`), Elections (`el-panel` ×9), Legislature (`lgx-panel` ×8), Draft (`draft-workspace`), Press (`mp-*`). Evidence: `contact-tabs-1440.jpg`, `inventory.json` (`topChildren`, `sectionClasses`, `headings`), screenshots `off-dense-gavel/shield/coin/bolt/history-1440x900.jpg`. This is CH59's scope, not fixed here.
5. **P2 — CH57 People A remains very tall.** Dense roster scrollHeight 8797 px (99 cards; ~4–5 cards per 1440×900 view), B 7904 px, while C's directory table is 2266 px and default off is 4066 px. Evidence: `captures.json`, `contact-variants-1440.jpg`. A/B/C are preserved as owner choices; A trades scanning for card detail.
6. **P2 — Unresolved initials coverage remains ~45%.** In the dense 1440×900 panel, CH57 shows 54 painted / 45 initials of 99 (45.5% initials); sparse 60 painted / 38 initials of 98 (38.8% initials). CH57-R1's 12-seed panel reports 762 painted / 624 initials (45.0% initials). Initials are intentional fallbacks with no duplicate photos; they are reported unresolved, not hidden or filled with repeated faces. Evidence: `captures.json` people metrics, CH57-R1 coverage.
7. **P2 — Inherited #337 shell/Designs limitations remain open.** The shell `.dec` accessible-name mismatch and Designs preset contrast 1.37:1 from #337 were not touched by CH61. The scan found one additional inherited tab-level axe issue on Nation map labels (`label-content-name-mismatch` ×2) in this state; no new CH57/CH58 violations were found in scanned views.
8. **P3 — CH57 catalog v2 note bar adds a full-width strip above the directory.** When `?ch57cat=1` is used, the green catalog note bar add vertical height before the tabs; it is truthful and explicit but reduces first-screen density. Evidence: `shots/ch57cat2-A-sparse-people-1440x900.jpg`.

## Not done / limitations

- No production merge, no release approval, no owner acceptance.
- Author-collected only (Freebuff 1); one Windows machine, one browser (Chromium). Not a human usability or assistive-technology session; Firefox/Safari not tested.
- 200% creator checks in the main capture panel are **device-scale emulation**, labeled as such. A separate actual Chromium page-zoom check (`docs/ch61/zoom.json`) passed 8/8 rows at 150%/200% for People A, Elections A, Office A and Press CH58 on one machine; it did not test every screen.
- Fixture states (one seed per state, Ohio dense/sparse/citizen) — not all 50 states or long careers.
- CH57 art is not certified by its author; 12 identities remain author-reviewed only, and the 45% initials gap is unresolved.
- Axe scans were scoped to `main.view` at 1440×900; other sizes/modals were not exhaustively scanned.
- Full hosted CI was not awaited; no production files changed on this branch.

## Reproduce

```bash
git checkout freebuff/chamber-integrated-visual-review-1218
python tools/qa/comparison-v8_4_1/build.py
python tools/qa/comparison-v8_4_2/build.py
node tools/qa/ch61/build.js
NODE_PATH=<node_modules with playwright, pngjs, axe-core> node tools/qa/ch61/inventory.cjs
NODE_PATH=<node_modules with playwright, pngjs, axe-core> node tools/qa/ch61/audit.cjs
NODE_PATH=<node_modules with playwright> node tools/qa/ch61/sheets.cjs
NODE_PATH=<node_modules with playwright> node tools/qa/ch61/zoom.cjs   # actual Chromium page zoom attempt
python tools/qa/ch61/package.py
node --test tests/chamber-ch61-consolidated.test.js
```

Open the package: extract `dist/Republic-Chamber-Consolidated-Internal-1218.zip`, then open `Game/index.html` (default = exact V8.4.1/CH58-off presentation). Use Settings or the query switches above to compare variants.
