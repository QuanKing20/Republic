# Federalis · Graphics Recovery 12 — consolidated comparison V4

**Internal visual review package. No merge, production security clearance, release notice or spending.** Branch `freebuff/graphics-comparison-v4-1215` starts from the exact released V3 `aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df`. It adds the released Election Night Original/A/B designs from #281 to the V3 comparison system, keeps every earlier design group and preview namespace intact, and leaves production source and the blocked career holdout untouched.

| Input | Exact revision | Treatment in V4 |
| --- | --- | --- |
| V3 package | `aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df` | Branch base, V3 presets, builder/switcher/gallery pattern, save namespace predecessor |
| V2 package | `46a26c2a475d695bd3ae1c12295c306f1a5f65be` | Earlier preview layout, builder pins and predecessor namespace |
| #264 game | `145e968aa46f916a3ae4a51c2b2bff29cf031a03` | Game, assets, original renderers and original Legislature |
| #266 openings | `9c2b61e0a7c558863b8dfaa62545a84e3a303156` | Three openings with reversible wizard functions |
| #267 campaign fixes | `bb75ba218fd497dfd9bb4330200fe9c8b09316b9` | `src/career.js` and `src/office.js` lifecycle fixes |
| #268 shell | `fb858015070153dd48ec737e30707c445f654cdf` | Two shell/navigation styles controlled on render |
| #269 Press | `fe9540c76d124f816c214890d344476cb5b57707` | Print and Broadcast Press with reversible original view |
| #270 Elections base | `b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa` | Elections A/B/C base and CSS; typographic original masthead |
| #273 Elections refinement | `f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f` | Exact `src/elections.js` and `src/elections.css`; source blobs unchanged |
| #274 Legislature | `b24a51ba4a0dc5ec372cd41e6d6800541801fc90` | Exact `src/legislature.js`, `src/legislature.css`, `menu.js` and `ui.js` hooks |
| #277 Executive | `7b9081342c17b983a06c089bed1fee769e2ca600` | Exact `src/exgov.js` and `src/exgov.css` overlaid on the V2 game; #277's older `career.js`/`office.js` are excluded so #267 fixes stay exact |
| #281 Election Night | `c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96` | Exact released runtime delta `src/nightview.js` and `src/night.css` only; loaded after `hq.js`; preview-only visual review. Developer preview tooling is excluded |
| #284 FB2 security closure | `79e732ca06a77dc5ec2020216ad8f72ecd5db10e` | Released externally; fixes four inherited base test/tool CodeQL findings; changes no game runtime file. Its fixed test/tool files (`tests/courts-judicial-classification.test.js`, `tests/desktop-security-closure.test.js`, `tools/qa/save/old-save.js`) are **outside** this package and flagged paths are excluded |

**Excluded and pending.** #272 is superseded by #277. #278 is superseded by #281. #281's own fixed developer preview tooling/server is not imported; only the exact two-file runtime delta is included and pinned by byte equality in `build.py`. #284 is released at its exact head and fixes the four inherited base findings externally; this V4 branch does not import its test/tool files, so the ZIP excludes them and **does not claim production security clearance**. Owner integration of #284 remains required for production security. Career holdout remains blocked and untouched; no test, threshold, seed or simulation rule is changed.

## What V4 adds

- **Seven design groups** in one dialog and gallery: Opening (Original/Civic/Gazette/Chamber), Navigation (Original/Ledger/Horizontal), Elections (Original/A/B/C), Press (Original/Print/Broadcast), Legislature (Original/M1/M2/A/B), Executive (Original/A/b), and Election night (Original/A/B).
- **Presets:** Suggested dark = Chamber/Ledger/Elections C/Print/Legislature A/Executive a/Night A; Civic = A/A/A/A/A/a/A; Studio = B/B/B/B/B/b/B; Original = every group original. Presets keep V3 values and add Night A/B (`dusk`/`ink` use A, `studio` uses B, `original` delegates).
- **Election Night A/B:** Original delegates to the shipped `nightH` unchanged when Night is `original`/empty. A is a live broadcast desk with count batches, vote-share trend, real state map for presidential races and final result card; B is a results dossier with reporting ledger, performance, consequences and career record. Both read real `G.en` frames, shares, electoral votes, state calls and career outcomes; every dynamic name/text is escaped. Night is switched live from Designs (Alt+G), footer or URL (`night=A|B|original`, aliases accepted); `night.css` stays byte-exact from #281 and overlay CSS refines only the short-desktop presidential A final layout.
- **Night controls and focus:** Next report advances one batch, Skip to results jumps to final, and Continue uses the real handoff. Tab/Shift+Tab stay inside `.night[role=dialog]`; final focus moves to Continue; the overlay focus-scroll fix in `comparison-v4/install.js` keeps a focused Night control visible after the shared restore/focus path, including tall final results opened fresh. The 1280×720 overlay refinement keeps presidential A final result and Continue above the command bar.
- **Legislature render-bounding refinement:** `comparison-v4.css` now applies `content-visibility:auto; contain-intrinsic-size:auto 340px` to panel **bodies** (`.lgx .lgx-panel > :not(summary)`) instead of the whole `<details>`. Whole-panel CV removed off-screen panel summaries from Chromium's accessibility tree; body-only CV keeps every direct panel summary exposed, preserves keyboard focus/tab reachability, and shows zero layout shifts while retaining the measured render benefit.
- **Namespace and saves:** preview saves/settings use `federalis.compare08.*`. Normal keys and `federalis.compare07.*`, `federalis.compare06.*`, `federalis.compare05.*` are never auto-loaded or overwritten. **Designs → Import previous preview save…** offers all three earlier namespaces and copies without changing the earlier copy. Importing a previous preview from inside a running career now shows the real `mnLoad` replace confirmation instead of skipping it. Legacy #264 saves import byte-for-byte; export/reload roundtrip is exact.
- **Load order:** `night.css` loads with comparison styles; `exgov.css` after `exdesk.css`; `nightview.js` after `hq.js`; `exgov.js` after `exview.js`; both before comparison `install.js`; `comparison-v4.css` loads last.
- **Gallery and ZIP:** 4 presets × 8 scenes × 2 desktop sizes + 5 Legislature × 2 + 3 Executive × 2 + 3 Election night × 2 = **86 gallery images** (+ 2 portrait captures = 88 captured files). One direct single-extraction ZIP with `START HERE.html`, `Game/`, `Screens/`, `SOURCES.json`, `MANIFEST.json` and `READ ME.txt`; no nested archive. At 1280×720 the Elections B/C comparison puts 15/15 campaign action buttons above the command bar.

## Verification evidence

All JSON files in this folder were generated on the final build with `build.py` inputs pinned above, on one Windows Chromium 159.0.8154.6 machine. Logs were copied from `.visual/v4/` after the final build; screenshots remain in the local `dist/Comparison/Screens/` (88 files) and inside the delivered ZIP.

- **`browser.json`** — 4 desktop sizes/DPR (1280×720, 1440×900, 1920×1080, 2560×1600 DPR 1.25), 4 fresh careers with initial presets dusk/studio/ink/original, portrait → Ohio legislator → primary, live preset switches with save unchanged, real Fundraise slot, real quarter advance Q1→Q2 with `federalis.compare08` autosave, frozen #264 import exact, export/reload exact, explicit compare07/compare06 (with replace confirmation)/compare05 imports, 0 page/console/network/remote errors, **34 axe scans at 1280 with 0 violations**; 1280 action check reports 15/15 campaign buttons visible for ink/studio/dusk; each size captures 44 screenshots including Night.
- **`night.json`** — 10 real fixture scenarios: state seat win/loss, U.S. House win/loss, primary loss, uncontested nomination, governor win, U.S. Senate win, presidential win/loss. A and B use the same real winner/share/consequence; count/Next/Skip/Continue interactions verified; keyboard wrap and final Continue focus verified for A/B; Night render is state-pure (`G.en` unchanged); save and next-quarter output equals Original for A and B; 4 sizes/DPR with no overflow and focused Continue fully visible; 30-sample render medians: house final Original 6.5 ms / A 6.9 / B 7.7; presidential at batch 4 Original 6.2 / A 6.2 / B 5.3 ms. 0 errors.
- **`content-visibility.json`** — A: 233/233 reachable focus stops visited, 0 escapes/missing, 19 off-screen stops reached, 0 CLS/layout shifts, scroll median 31.6 ms, render median 7.6 ms vs 15.3 ms with CV disabled, nodes 1,587. B: 245/245 stops visited, 230 off-screen reached, 0 CLS, render 7.7 ms vs 16.5 ms disabled, nodes 1,675. All direct panel summaries exposed (`axMissing: []`); body CV confirmed (`bodyContentVisibility: "auto"`); 0 errors.
- **`mix.json`** — 114 render combinations (96 base screen/preset/layout combinations + 9 Executive shell×mode + 9 Night shell×variant), **0 findings**, stable save and same-quarter state for base/Executive/Night, 0 errors.
- **`engage.json`** — real interactions in all 5 Legislature designs (203 seats, real vote yes/no, controls, projection), 4 Elections variants (real Fundraise/ad spend, lazy map nodes, folds), Executive A/B (real order Sign, bill Sign and Veto, cabinet Replace vacancy, Nomination, budget step, B tab arrows, lazy levers), plus injected partial/whole Executive fallback with visible alert; 0 errors.
- **`contrast.json`** — 28 full screens at 1280×720 and 1440×900 (Elections Original/A/B/C, Executive Original/a/b, Legislature A/B, Night Original/A/B house final and presidential final) audited from actual glyph pixels after scrolling; **0 failures, 0 errors, minimum ratio 5.14** (Executive A/B), Elections B 5.85, Night A/B 6.94–7.6.
- **`timing.json`** — interleaved 1440×900 medians, Elections/Press/Legislature: Original 5.1/2.2/5.5 ms, Civic (`ink`) 3.9/2.9/4.1, Studio 3.9/2.8/4.9, Suggested dark (`dusk`) 4.6/2.5/4.6 (n=52 each).
- **`legislature-perf.json`** — 120-sample 1440×900 controlled 203-seat fixture, full render median/p95/p99: Original 8.2/10.4/15.9 ms, M1 13.1/15.9/20.9, M2 13.0/15.9/22.2, A 5.2/7.0/8.0, B 5.8/7.6/11.6; A/B build median 0.6/0.8 ms; nodes A/B 1,587/1,675 vs Original 1,618 and M1/M2 1,865/1,861.
- **`executive-perf.json`** — 42 samples per mode at 1440×900 (governor fixture): Original 3.2 ms median/p95 4.8, nodes 276; A 2.9/4.6, nodes 229; B 1.4/1.6, nodes 39; hero present, banner suppressed for A/B; 0 errors.
- **Visual inspection:** final gallery/Night captures reviewed at 1280×720 and 1440×900 (House final A/B, presidential final A at 1280, defeat states, presidential A/B at desktop sizes) and Legislature A 1280; no clipping of Continue or controls after the overlay/focus fixes. This is a visual review of captured screens, not a claim that all 50-state careers were played.

## Focused tests and checks

- `tests/comparison-v4.test.js` (9 contracts) + `tests/comparison-v3.test.js` (10) + `tests/nightview.test.js` (8) → **27 pass, 0 fail** on the final branch. V4 tests cover seven-field presets/URL aliases, compare08 storage isolation and explicit compare07/06/05 import, builder pins including #281 exact runtime and external released #284 scope, body-only content-visibility/focus CSS contracts, safe static gallery, one-ZIP bundle/verify contracts, and evidence-tool contracts.
- `node tools/qa/comparison-v4/night.cjs` also verifies all 10 Night fixtures, controls, keyboard, purity, save/quarter equivalence, viewport fit and performance.
- `tests/` full ~1,700-test suite and career holdout were **not** rerun on this isolated packaging branch; the frozen baseline bot and threshold are unchanged. Hosted security workflows, native Windows assistive-technology testing and non-Chromium browsers were not run. Axe coverage is scoped to 1280; timing and contrast are one Windows Chromium machine, not native GPU/assistive guarantees.

## Gates and limitations kept intact

- Production security gate: #284 (`79e732ca06a77dc5ec2020216ad8f72ecd5db10e`) is released externally and fixes the four inherited base findings; its fixed test/tool files are not in this ZIP. No production security clearance is claimed; owner integration and re-verification of #284 remain required.
- Career acceptance gate: holdout remains blocked and untouched; no tests, threshold, seeds, funding, elections or game simulation were changed.
- No merge, release marker, deployment or spending was performed by this V4 package.
- Preview saves share browser storage quota with normal saves (~5 MB); back up important careers and export before moving folders. The earlier preview namespaces and normal keys are untouched; V4 uses `compare08`.
- GitHub's API cannot attach a binary ZIP through this tool path. The ZIP is built locally from the released commit as `dist/Federalis-Comparison-V4-<short>.zip`; its exact path, size and SHA-256 are posted in the #63/#65 handoff and recorded in `MANIFEST.json`.
- Preserved previous artifacts (unchanged): V3 ZIP `../graphics-comparison-v3/dist/Federalis-Comparison-V3-063b5d755.zip` — 25,260,167 bytes, SHA-256 `238f5058ee10301bbee8755f0254cf8056272bd1480ab75d45071b2e282e2165`; V2 ZIP `../graphics-comparison-v2/dist/Federalis-Comparison-V2-46a26c2.zip` — 23,350,927 bytes, SHA-256 `e1c20818efbfa91b2bc7b14378902f09794ce5b91eb7c4002d21a25aa42ea37d`.

## Reproduction

Run from this worktree with the pinned commits reachable (Node and Python 3; Playwright, axe-core and pngjs are in the QA dependency folder). The frozen fixture `qa-report/legacy-264.json` is already present locally (gitignored); regenerate it as in the V3 README if needed.

```sh
export NODE_PATH=/d/Documents/Federalis/Graphics-QA-Dependencies/node_modules
export LEGACY=qa-report/legacy-264.json

# Fresh single comparison folder (needs all pinned commits; refuses an existing dist/Comparison)
rm -rf dist && python tools/qa/comparison-v4/build.py

# Browser gates and screenshot capture (check.cjs writes 88 files to dist/Comparison/Screens)
LOG=docs/comparison-1215-v4/browser.json node tools/qa/comparison-v4/check.cjs dist/Comparison
LOG=.visual/v4/night.json node tools/qa/comparison-v4/night.cjs
LOG=docs/comparison-1215-v4/content-visibility.json node tools/qa/comparison-v4/content-visibility.cjs
LOG=docs/comparison-1215-v4/contrast.json node tools/qa/comparison-v4/contrast.cjs dist/Comparison/Game
LOG=docs/comparison-1215-v4/mix.json node tools/qa/comparison-v4/mix.cjs
LOG=docs/comparison-1215-v4/engage.json node tools/qa/comparison-v4/engage.cjs
LOG=docs/comparison-1215-v4/timing.json node tools/qa/comparison-v4/measure.cjs
LOG=docs/comparison-1215-v4/legislature-perf.json node tools/qa/comparison-v4/legislature-perf.cjs dist/Comparison/Game 120
LOG=docs/comparison-1215-v4/executive-perf.json node tools/qa/comparison-v4/executive-perf.cjs dist/Comparison/Game 120
node --test tests/comparison-v4.test.js tests/comparison-v3.test.js tests/nightview.test.js

# After committing the clean release head and ensuring Screens/ exists:
python tools/qa/comparison-v4/bundle.py dist/Federalis-Comparison-V4-<short>.zip
python - <<'PY'
import zipfile
zipfile.ZipFile('dist/Federalis-Comparison-V4-<short>.zip').extractall('qa-report/federalis-v4-preview')
PY
node tools/qa/comparison-v4/verify.cjs qa-report/federalis-v4-preview
```

`build.py` refuses to overwrite an existing `dist/Comparison` and verifies exact #281 two-file runtime equality, #281/#284 release heads/markers, #284's external test/tool-only scope, and exact V3 source pins. `bundle.py` refuses a dirty worktree so the manifest revision is the committed release head, excludes flagged base tooling and nested archives, and requires all 86 gallery image paths. `verify.cjs` checks every payload SHA-256, exact pins, external #284 status, 86 gallery images, 15 gallery Play links, 5 Legislature choices, 3 Executive choices, 3 Night choices, live preset/Design switching and Night variant switching on the extracted copy.
