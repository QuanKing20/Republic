# Federalis · CHAMBER 29 — V8.1 PLAYABILITY INTEGRATION

**Internal incremental review package. No production merge, owner acceptance, production security clearance, release approval or spending.** Branch `freebuff/chamber-v8-playability-1217` starts from exact V8 final checkpoint `156f6d1efd98c27453448afc173e7e9ff5dcf71f` (#314, package manifest `3de1d4840793c3c0375c2f729e833a5b6eb2f183`, ZIP SHA-256 `86523598d02513f4dd701e6314dbab1aff9b5dbe9f6778339faa5f54fad9e488`). It preserves the frozen V7 and V8 packages and tooling and adds one separate V8.1 internal package.

## CH27 review and integration

Qualified source reviewed: draft PR #312 head `fe31296817858cc228562f36752520ec03d3d9d2` (base `e18805c086e50fcbec8b33a98bfa426f17d65900`, no release marker, no hosted runs found). Only the three scoped presentation corrections were integrated, as CSS-only additions at the end of `src/lg-floor.css`; pinned V7/V8 sources, national-screen files and all earlier packages are unchanged.

1. **Elections — campaign strategy tiles.** Text now sits above its action inside each tile; the narrow text column no longer collapses beside a long button.
2. **Legislature — slim agenda band.** The agenda header becomes one compact row and the chamber floor starts higher. **Independent correction:** CH27 hid the guidance paragraph with `display:none` and stated it was repeated in the guide. Independent review searched `src/help.js`, `src/encyc.js` and `src/screens.js`: the exact warning sentence exists only on the Legislature agenda card. The guide has related cautions but no exact duplicate. V8.1 therefore keeps the paragraph **visible** in a compact two-line position inside the band, and the new test asserts its exact text, display, visibility and readable size.
3. **Press — wire and fold.** Wire items sit in two separated columns (one column at narrow widths) and the shorter masthead/edition banner brings the lead headline above the fold.
4. **Target size.** Name links acting as buttons reach at least 24 px (`WCAG 2.2 2.5.8`) without moving their text.

`tools/qa/comparison-v8_1/` is the V8.1 packaging/verification copy; it pins CH27 (`fe312968`), records the independent guidance correction in `SOURCES.json`/`MANIFEST.json`, and shares the same nine pinned V7/V8 source hashes. The V8 package, its V8 tooling and its ZIP were not modified.

## Verification (local Windows, Node v26.14.0, Playwright Chromium / installed Chrome 159.0.8154.6)

| Check | Result |
| --- | --- |
| Focused V7/V8/natview/CH27-CH29 tests (`chamber-playability-1217`, `chamber-v7`, `chamber-v8`, `natview`, `natview-hardening`, `natview-v8-a11y`, `natview-v8-compat`) | **44 pass, 0 fail** |
| Extended security, save, autosave, Executive opt-in, shell, accessibility, UI parity and guide tests (13 files) | **116 pass, 0 fail** |
| `node tools/audit-m16.js` | no errors, defects or overflow |
| `node tools/ci/shard.js verify --of=4` | 235 files, each in exactly one shard |
| Browser suite `docs/chamber-v81/browser.json` | 4 desktop sizes (1280×720, 1440×900, 1920×1080, 2560×1600 DPR 1.25), 84 screenshots, 71 axe scans, **0 violations, 0 errors**; save roundtrip, legacy #264 import, carry decision, quarter advance, themes, shells, lanes, national A/B, Settings/Designs sync |
| Contrast `docs/chamber-v81/contrast.json` | **88 screens, 0 failures, 0 errors** |
| 200% zoom emulation `docs/chamber-v81/zoom.json` | **60 screens, 0 failures, 0 errors** |
| Actual browser zoom `docs/chamber-v81/real-zoom.json` | **36/36 rows pass** (4 desktop sizes × 125%, 150%, 200% × Elections, Legislature, Press), 0 clipped controls, 0 sideways overflow, 0 rendering mutations, **12/12 axe scans at 200% with 0 violations**; uses Chromium's own page zoom (`chrome.tabs.setZoom` through a local helper extension), headed Chromium channel |
| Negative control `docs/chamber-v81/negative-control.json` | V8 base vs V8.1 at 1440×900: see below |

### Negative control (independent, 1440×900 original screens)

| Measure | V8 base | V8.1 |
| --- | --- | --- |
| Elections text width / max description lines / button below text | 71.6–182.9 px / 9 lines / false | 301.4 px / 2 lines / true for all four tiles |
| Legislature agenda height / header height / floor top | 235.2 / 127.2 / 549.2 px | 168.5 / 64.5 / 482.6 px |
| Legislature guidance paragraph | visible | **visible** (exact text, `display:block`, 553×34 px at 1440) |
| Press wire layout / columns / lead headline bottom | flex / 1 / 856.1 px | grid / 2 / 750.5 px |

Review captures: `docs/chamber-v81/review/` (20 JPEGs), `docs/chamber-v81/real-zoom/` (`Elections-1440-z200.jpg`, `Legislature-1440-z200.jpg`, `News-1440-z200.jpg`), and the fresh package gallery in `dist/ChamberV81/Screens/` (162 images). Inspected: `Screens/1440-original-legislature.jpg`, `Screens/1440-original-elections.jpg`, `Screens/1440-original-press.jpg`, `real-zoom/Legislature-1440-z200.jpg`.

## P1/P2 performance samples (author-collected, not independent)

Same Windows machine, same installed Chrome. Frozen V7 (`e1c3474e`) and V8 (`156f6d1e`) package directories were read directly; V8.1 is this branch. These are comparative samples, not a hardware guarantee.

### P1 — panel render and frame p95 (1440×900, 20 rounds, warm)

`tools/qa/gui/desktop-perf.js` → `docs/chamber-v81/perf-desktop.json` (order of builds: V7 package, V8 package, V8.1 package).

| Tab | V7 render p95 | V8 render p95 | V8.1 render p95 | V7 frame p95 | V8 frame p95 | V8.1 frame p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Legislature | 6.2 ms | 6.0 ms | 5.8 ms | 37.9 ms | 34.2 ms | 34.0 ms |
| People | 4.1 ms | 3.0 ms | 3.2 ms | 45.0 ms | 35.8 ms | 36.3 ms |
| Elections | 2.9 ms | 2.5 ms | 3.0 ms | 49.8 ms | 34.8 ms | 34.3 ms |
| State | 3.5 ms | 3.1 ms | 2.9 ms | 49.7 ms | 49.5 ms | 49.4 ms |

All warm panel renders are far below the rubric P1 grade-3 target (p95 ≤ 33 ms); frame p95 (render + layout + two animation frames) stays below 50 ms, inside the p95 ≤ 200 ms interaction-to-visible target. `frameMs` is frame-sampled and includes two `requestAnimationFrame` waits, so it is not a pure input-event latency measurement.

### P2 — 120-quarter endurance (OH / D / seed 42)

`tools/perf-browser.js 120 OH D 42` → `docs/chamber-v81/perf-browser-{V7,V8,V81}.json`. Run against the source worktrees (`../chamber-v7`, `../chamber-v8-final`, this branch) because the packaged preview replaces `localStorage` with its isolated `federalis.compare12` namespace; same gameplay/source tree as each frozen package.

| Build | Quarter p50 | Quarter p95 | Tick p95 | Autosave p50 | Render p50 | Save size at Q100 | JS heap at Q100 (GC) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| V7 | 100.1 ms | 123.8 ms | 33.3 ms | 78.8 ms | 6.5 ms | 4,482 KB | 37.3 MB |
| V8 | 102.4 ms | 126.3 ms | 34.1 ms | 78.8 ms | 6.5 ms | 4,482 KB | 37.4 MB |
| V8.1 | 103.6 ms | 125.6 ms | 32.9 ms | 80.8 ms | 6.7 ms | 4,482 KB | 37.4 MB |

Six exact autosave snapshot checkpoints passed per build; no page errors. V8 p95 quarter time is +2.0% vs V7; V8.1 is +1.5% vs V7 and −0.6% vs V8, so there is no >10% regression. Autosave serialization dominates quarter time, not simulation or render. Limitations: 120 quarters (30 years), one seed/machine, JS heap sampled at Q25/Q50/Q75/Q100 (not RSS; peak browser RSS was not captured), and the harness excludes the packaged preview namespace.

## Hosted checks and disclosure

- Hosted exact-head checks for this branch are recorded in the draft PR and on #63/#65 evidence comments. Known inherited baseline failure: frozen `tests/career-holdout.test.js:43` on Node 22 (`passive and noisy play is not ejected from every office (1 of 5 hold one)`); no gate, seed or assertion was weakened.
- PR #312 had no hosted runs found; CH27 author reported 8/8 focused pass and 6/8 negative-control failures. V8.1 independently reproduces the base defects and the correction.
- No physical Linux host locally; Linux behavior is covered by source-integrity tests and hosted Ubuntu CI. No screen-reader or Windows high-contrast run was made; Chromium axe and keyboard/zoom checks are the recorded accessibility evidence.

## Single-extraction V8.1 ZIP

- **Windows path:** `D:\Documents\Federalis\Federalis-worktrees\chamber-v8-playability\dist\Federalis-Chamber-V8.1-1217.zip`
- **Size:** 38,294,341 bytes
- **SHA-256:** `8a6de568960a9e61e3089149a7765000876d2e3963144cc7885f796f289a48f1`
- **Manifest revision:** `5cdabbf682794bb077e31c98f8c1d4a3f43baf57` (V8.1 code/evidence commit; later branch commits change docs/tooling only, not the payload)
- **Contents:** 784 entries/payload files, 783 recorded hashes, 162 screenshots, one `START HERE.html`, one `MANIFEST.json`, one `SOURCES.json`, one `Game/` folder. No nested ZIP.
- **Fresh extraction verification:** `qa-report/ch29-extract` passed 783 hashes, 14 Designs fields, Opening C lock, V7/V6/V5 preservation, CH19/CH22 national screens, CH27 playability and visible legislative guidance in the extracted package, shell/Executive hierarchy/People/Courts/Stories/Laws/Drafting + refinement interactions (exit 0).
- **Representative screenshots:** `dist/ChamberV81/Screens/1440-original-legislature.jpg`, `1440-original-elections.jpg`, `1440-original-press.jpg`; `docs/chamber-v81/real-zoom/{Elections,Legislature,News}-1440-z200.jpg`; `docs/chamber-v81/review/national-A-{economy,justice,history,nation}.jpg`; ZIP copies under `Screens/1440-original-*.jpg`, `Screens/1440-national-*.jpg` and `Screens/1440-leg-original.jpg`.

The frozen V7 ZIP (`../chamber-v7/dist/Federalis-Chamber-V7-1216.zip`, SHA-256 `d3054220...`), V8 ZIP (`../chamber-v8-final/dist/Federalis-Chamber-V8-Final-1217.zip`, SHA-256 `86523598...`) and all earlier packages remain untouched.
