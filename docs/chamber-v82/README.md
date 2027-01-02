# Federalis · CHAMBER 37 — V8.2 COHERENCE INTEGRATION

**Internal incremental review package. No production merge, owner acceptance, production security clearance, release approval or spending.** Branch `freebuff/chamber-v82-coherence-1217` starts from exact #318 head `3bdc07f2b96939666c4f3e64745ba74b1f03846b` (V8.1 package manifest `5cdabbf682794bb077e31c98f8c1d4a3f43baf57`, ZIP SHA-256 `8a6de568960a9e61e3089149a7765000876d2e3963144cc7885f796f289a48f1`). It preserves the frozen V7, V8 and V8.1 packages, tooling and ZIPs and adds one separate V8.2 comparison package.

## CH34 review and integration (PR #320)

Reviewed exactly: draft PR #320 head `7329462a4ae9f49b53a0fddbab5cd71c6bc6f83a` (base V8 final `156f6d1e`; four files; no release marker; no hosted checks reported). Only the qualified comparison overlay was integrated into a separate tooling copy `tools/qa/comparison-v8_2/`; no production `src/` file, `natview.*`, V8/V8.1 tooling, or prior package/ZIP was changed.

1. **Office balance and excerpts.** Under the foundation theme only, "In the papers" shows whole sentences up to ~230 characters, otherwise the full text clamped by CSS to four lines, replacing the 150-character mid-word cut. The overlay also fixes the original abbreviation filter regex. Trailing rail sections move under the shorter main column only when the height gap shrinks; DOM reorder, restored on resize, pure render.
2. **National A/B painted header (optional choice).** Uses only approved existing scene plates (`national-atlas`, `economic-office`, `power-grid`, `archives`) plus the default procedural Justice backdrop. It applies only under the foundation theme on the existing optional National A/B screens. Every preset and the default national choice stay **original (off)**; the original national renderer is unchanged.
3. **Unique Legislature warning preserved.** V8.1's visible guidance paragraph (`Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.`) is untouched and stays visible in the original look where the career agenda renders. No #320 file changes `src/lg-floor.css`, `src/screens.js`, `src/help.js` or `src/encyc.js`.
4. **Independent correction (CH37).** CH34 set the Energy grid painted band and pictogram offset to 78px. At 2560×1600 desktop auto-zoom (body zoom 1.333) subpixel rounding made the title overlap the smokestack pictogram top by ~1.6px (`titleBottom 228.8` vs `picTop 227.2` in the comparison harness). V8.2 uses an 86px band/offset and asserts title clearance at all four sizes. The corrected CSS hash is pinned in `build.py` and the test suite; the JS remains byte-exact to #320.

`tools/qa/comparison-v8_2/build.py` pins #320's exact commit and four-file scope and refuses production runtime changes; the package schema is `federalis-graphics-comparison-v8_2`, root `dist/ChamberV82/`.

## Verification (local Windows, Node v26.14.0, Playwright Chromium 159.0.8154.6)

| Check | Result |
| --- | --- |
| Focused `chamber-v82-coherence`, `chamber-playability-1217`, `chamber-v7`, `chamber-v8`, `natview`, `natview-hardening`, `natview-v8-a11y`, `natview-v8-compat` (8 files) | **49 pass, 0 fail** |
| `node tools/audit-m16.js` | clean (no defects or overflow) |
| `node tools/ci/shard.js verify --of=4` | 236 files, each in exactly one shard |
| Browser suite `docs/chamber-v82/browser.json` | 4 desktop sizes (1280×720, 1440×900, 1920×1080, 2560×1600 DPR 1.25), 84 shots, 71 axe scans, **0 violations, 0 errors**; save roundtrip, legacy #264 import, carry decision, quarter advance, themes, shells, lanes, national A/B (painted only under foundation while original stays unpainted), Settings/Designs sync |
| Matched comparison `docs/chamber-v82/compare.json` | 72 screenshots across 4 sizes for V8.1 vs V8.2 (Office top/lower, default national, national A five screens, national B); **0 failures, 0 new axe violations** |
| Contrast `docs/chamber-v82/contrast.json` | **88 screens, 0 failures, 0 errors** |
| 200% zoom emulation `docs/chamber-v82/zoom.json` | **60 screens, 0 failures, 0 errors** |
| Actual browser zoom `docs/chamber-v82/real-zoom.json` | **60/60 rows pass** (4 sizes × 125/150/200% × original Elections/Legislature/News and foundation Office/State-Nation A), 0 clipped controls, 0 sideways overflow, 0 render mutations, **20/20 axe scans at 200% with 0 violations**; uses Chromium page zoom (`chrome.tabs.setZoom` through a local helper extension), headed Chromium |
| Fresh extraction verification | see ZIP section |

### Matched comparison facts (author-collected, fixture state)

| Measure | V8.1 | V8.2 |
| --- | --- | --- |
| Office column gap (1280 / 1440 / 1920 / 2560) | 497.8 / 386.7 / 275.8 / 414.0 px | 61.3 / 153.6 / 212.2 / 231.5 px |
| Office rail sections moved under main | 0 | 1 at every size |
| Paper excerpt characters | 151 / 151 (cut with `…`) | 165 / 136 (whole text / sentences) |
| National A painted header (foundation) | none | nation/economy/energy/history plates, procedural Justice; B painted; original default unpainted in both |
| Legislature unique guidance | exact text visible | exact text visible |

Inherited axe findings present identically in V8.1 and V8.2 at larger sizes (not new CH37 faults): at 1920×1080 and 2560×1600, `color-contrast` on the Office carry pledge button (`button[onclick="inboxAct(40,'pledge')"]`); at 2560×1600, `label-content-name-mismatch` on the national A Ohio map group (`g[aria-label="Ohio: 3.6%, 28th highest"]`). Both are recorded in `compare.json`; the 1280 browser suite and all 200% zoom axe scans report 0 violations.

## P1/P2 performance identity and raw results (author-collected, not independent)

**Identity fix.** CH29's `perf-desktop.json` listed the same V8 revision `156f6d1e` for its second (V8) and third (V8.1) builds because `git rev-parse` ran inside package copies without their own `.git`. The new harness `tools/qa/ch37/perf-desktop.js` reads each package's `SOURCES.json` and records schema/name, SOURCES hash, CH27/CH34 pins, overlay presence and SHA-256 of key source/overlay/package files; it fails if two builds share an identity. P1 rows (`docs/chamber-v82/perf-desktop.json`):

| Build | Package schema | SOURCES hash (12) | CH27 / CH34 pin | Overlay | Identity hash (12) |
| --- | --- | --- | --- | --- | --- |
| V7 | `federalis-graphics-comparison-v7` | `349ffb4b8349` | — / — | false | `e6276eb0b6d7` |
| V8 | `federalis-graphics-comparison-v8` | `dc67222152a8` | — / — | false | `a73fa680d308` |
| V8.1 | `federalis-graphics-comparison-v8_1` | `d61228f47cd4` | `fe312968` / — | false | `c9c09f32827b` |
| V8.2 | `federalis-graphics-comparison-v8_2` | `c4803108c71e` | `fe312968` / `7329462a` | true | `5f1812f70a29` |

P1 render/frame p95 (1440×900, Chromium 159.0.8154.6, 20 rounds; order Legislature/People/Elections/State):

| Build | Render p95 (ms) | Frame p95 (ms) | Action click→visible p50 / p95 (ms) |
| --- | --- | --- | --- |
| V7 | 5.9 / 3.0 / 3.0 / 3.3 | 35.1 / 37.1 / 34.2 / 49.6 | 33.1 / 34.5 |
| V8 | 5.8 / 3.7 / 2.7 / 3.3 | 34.2 / 35.3 / 34.9 / 50.5 | 33.3 / 34.8 |
| V8.1 | 5.7 / 3.3 / 2.7 / 2.9 | 34.5 / 35.5 / 34.5 / 50.0 | 33.3 / 34.2 |
| V8.2 | 5.8 / 3.5 / 2.9 / 3.6 | 34.8 / 38.1 / 33.9 / 50.7 | 33.3 / 34.5 |

Action latency is the real Office "Open press" button click dispatch-to-second-animation-frame (12 rounds; 1 warmup) and all rounds switched to the News screen. Independent first-run samples under concurrent load were discarded; numbers above are from a quiet rerun.

**P2 long-turn raw results** (`tools/perf-browser.js 120 OH D 42`, worktree roots; `docs/chamber-v82/perf-browser-{V7,V8,V81,V82}.json`, identity `perf-browser-identity.json`):

| Build | Quarter p50 / p95 (ms) | Tick / Save / Render p50 (ms) | Q100 JS heap | Save size | Exact checkpoints |
| --- | ---: | ---: | ---: | ---: | ---: |
| V7 | 104.9 / 132.1 | 18.1 / 82.6 / 6.6 | 37.3 MB | 4,482 KB | 6 |
| V8 | 104.0 / 148.4 | 18.1 / 83.4 / 6.8 | 37.4 MB | 4,482 KB | 6 |
| V8.1 | 101.6 / 130.2 | 16.3 / 78.1 / 6.7 | 37.4 MB | 4,482 KB | 6 |
| V8.2 | 97.5 / 120.3 | 15.0 / 75.7 / 6.5 | 37.4 MB | 4,482 KB | 6 |

V8.2 production source is unchanged from V8.1 (only the comparison overlay, docs, tests and tooling differ), so P2 differences are run-to-run variation. No page errors; 120 verified autosaves per build. Limitations: one Windows machine, one seed/120 quarters, author-collected; memory is Chromium JS heap after forced GC at Q25/Q50/Q75/Q100, not OS RSS and not peak RSS; P2 harness runs source worktrees, not the packaged preview namespace; no independent reviewer reran these numbers.

## Hosted checks and disclosure

- PR #320 is a draft with no release marker and no hosted checks reported; its author reported 4 focused tests pass and the same three inherited base failures. V8.2 independently reproduces the base Office/excerpt/header state and the corrections.
- Hosted exact-head checks for this branch are recorded in the draft PR and on #63/#65 evidence comments. Known inherited baseline failure: frozen `tests/career-holdout.test.js:43` on Node 22 (`passive and noisy play is not ejected from every office (1 of 5 hold one)`); no gate, seed or assertion was weakened.
- No physical Linux host locally; Linux behavior is covered by source-integrity tests and hosted Ubuntu CI. No screen-reader or Windows high-contrast run was made; Chromium axe, contrast and keyboard/zoom checks are the recorded accessibility evidence.

## Single-extraction V8.2 ZIP

- **Windows path:** `D:\Documents\Federalis\Federalis-worktrees\chamber-v82-coherence\dist\Federalis-Chamber-V8.2-1217.zip`
- **Size:** 38,302,489 bytes
- **SHA-256:** `01cca02b7d2d5168bbc35dd6f873497d7688bf37484b1c8c5dbdc1f37b34c385`
- **Manifest revision:** `416f86039bf3705cf3de39832d55b943bdce55dc` (V8.2 code/evidence commit; the final branch commit changes docs only, not the payload)
- **Contents and fresh extraction verification:** 786 payload files (785 SHA-256 entries in `MANIFEST.json` plus the manifest itself), `SOURCES.json`, `START HERE.html`, `READ ME.txt`, `Game/`, `Screens/`. Extracting the ZIP to an empty directory and running `node tools/qa/comparison-v8_2/verify.cjs <extract>` exited 0: all 785 hashes, every pin including `ch34base`/`ch34`, V8.2 gallery images and links, 14 fields, Opening C lock, V7/V6/V5 preservation, CH19/CH22 national screens, CH27 playability and visible legislative guidance, CH34/V8.2 overlay wiring, Office balance/excerpts, painted National A headers, default national original, Energy title clearance and 0 page errors. Extraction was run on commit `416f8603`; the following commit changes this README only.

The frozen V7 ZIP (`../chamber-v7/dist/Federalis-Chamber-V7-1216.zip`, SHA-256 `d305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e`), V8 ZIP (`../chamber-v8-final/dist/Federalis-Chamber-V8-Final-1217.zip`, SHA-256 `86523598d02513f4dd701e6314dbab1aff9b5dbe9f6778339faa5f54fad9e488`) and V8.1 ZIP (`../chamber-v8-playability/dist/Federalis-Chamber-V8.1-1217.zip`, SHA-256 `8a6de568960a9e61e3089149a7765000876d2e3963144cc7885f796f289a48f1`) remain untouched.

## Evidence files

`docs/chamber-v82/`: `browser.json`, `compare.json`, `compare/` (72 matched shots), `contrast.json`, `zoom.json`, `real-zoom.json`, `real-zoom/` (5 shots at 1440 200%), `review/` (20 captures), `perf-desktop.json`, `perf-browser-{V7,V8,V81,V82}.json`, `perf-browser-identity.json`, `README.md`. Tooling: `tools/qa/comparison-v8_2/` (build/bundle/check/verify/contrast/zoom/review/preview and transferred lanes), `tools/qa/ch37/` (compare, real-zoom, perf-desktop). New test: `tests/chamber-v82-coherence.test.js` (5 contracts).
