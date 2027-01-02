# Federalis · Graphics Recovery 10 — consolidated comparison V3

**Internal visual review package. No merge, release or spending.** Branch `freebuff/graphics-comparison-v3-1215` starts from the exact released V2 `46a26c2a475d695bd3ae1c12295c306f1a5f65be`. It composes the reviewed design groups in one offline build, keeps the V2 ZIP and earlier preview saves intact, and leaves production source and the blocked career holdout untouched.

| Input | Exact revision | Treatment in V3 |
| --- | --- | --- |
| V2 package | `46a26c2a475d695bd3ae1c12295c306f1a5f65be` | Branch base, presets, builder/switcher/gallery pattern, save namespace predecessor |
| #264 game | `145e968aa46f916a3ae4a51c2b2bff29cf031a03` | Game, assets, original renderers and original Legislature |
| #266 openings | `9c2b61e0a7c558863b8dfaa62545a84e3a303156` | Three openings with reversible wizard functions |
| #267 campaign fixes | `bb75ba218fd497dfd9bb4330200fe9c8b09316b9` | `src/career.js` and `src/office.js` lifecycle fixes |
| #268 shell | `fb858015070153dd48ec737e30707c445f654cdf` | Two shell/navigation styles controlled on render |
| #269 Press | `fe9540c76d124f816c214890d344476cb5b57707` | Print and Broadcast Press with reversible original view |
| #270 Elections base | `b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa` | Elections A/B/C base and CSS; typographic original masthead |
| #273 Elections refinement | `f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f` | Exact `src/elections.js` and `src/elections.css`; source blobs unchanged |
| #274 Legislature | `b24a51ba4a0dc5ec372cd41e6d6800541801fc90` | Exact `src/legislature.js`, `src/legislature.css`, and scoped menu/ui/index hooks |
| #277 Executive | `7b9081342c17b983a06c089bed1fee769e2ca600` | Exact `src/exgov.js` and `src/exgov.css` overlaid on the V2 game; #277's older `career.js`/`office.js` are excluded so #267 fixes stay exact |

**Excluded and pending.** #272 is marked superseded by #277. FB2's Election Night successor is excluded: #278 remained a draft at original head `1e80328fe04371890bf3d747d2b937ca2739dbe1`, and the later `freebuff/election-night-gate-closure-1215` branch had only a claim commit at review time, with no released fixed exact revision and no independent security/QA review. V3 is Executive-ready and explicitly pending night. Career holdout remains blocked and untouched; no test, threshold, seed or simulation rule is changed.

## What V3 adds

- **Six design groups** in one dialog and gallery: Opening (Original/Civic/Gazette/Chamber), Navigation (Original/Ledger/Horizontal), Elections (Original/A/B/C), Press (Original/Print/Broadcast), Legislature (Original/M1/M2/A/B), and Executive (Original/A/b).
- **Presets:** suggested dark = Chamber/Ledger/Elections C/Print/Legislature A/Executive A; Civic = A/A/A/A/A/A; Studio = B/B/B/B/B/B; Original = every group original. Executive values are lowercase `a`/`b` to match `ST.exg`; URL accepts `executive=`, `ex=`, or `exg=`.
- **Live switching:** Designs opens from the footer button or **Alt+G** and applies without reload. The Settings Executive and Legislature controls and the footer Executive switch stay synchronized; selecting a or b switches the old `ST.ex2` preview off. Original restores the shipped Executive view.
- **Load order:** `exgov.css` loads after `exdesk.css`; `exgov.js` loads after `exview.js` and before comparison `install.js`, so #277's `vX`/`banner` wrappers run on the real Executive path with no double draw. `comparison-v3.css` loads last.
- **Namespace:** preview saves and settings use `federalis.compare07.*`. Normal keys and both earlier preview namespaces (`federalis.compare06.*` and `federalis.compare05.*`) are never auto-loaded or overwritten. **Designs → Import previous preview save…** lists both earlier namespaces and copies a chosen slot, leaving the earlier copy intact. Legacy #264 saves import byte-for-byte.
- **Gallery and ZIP:** 7 scenes × 4 presets × 2 desktop sizes (1280×720 and 1440×900), plus 5 Legislature designs and 3 Executive designs at both sizes = 72 gallery images (+ 2 portrait captures). One direct extraction ZIP with `START HERE.html`, `Game/`, `Screens/`, `SOURCES.json`, `MANIFEST.json` and `READ ME.txt`; no nested archive.

## Corrections and performance work

- **1280×720 Elections action visibility.** In `comparison-v3.css` only (overlay CSS, #273 source untouched), at `max-width: 1366px` the A/B/C reading columns use a flex column and `#campaign` gets `order:-1`, putting the campaign action desk first. The browser gate checks all 15 campaign action buttons in each of Elections A/B/C: **15/15 visible above the fixed command bar at 1280×720** for every non-original preset, with no horizontal overflow. Original remains the reference.
- **Legislature render cost.** The build keeps the V2 closed-`<details>` lazy loader (`LGX.openBreakdown/openRoutine/openRecord`) and adds render-bounding for off-screen panels in `comparison-v3.css`: `content-visibility:auto; contain-intrinsic-size:auto 340px` on `.lgx .lgx-panel`. Static DOM pre-render/caching was measured/rejected because it risked stale state. On the 120-sample controlled 203-seat fixture at 1440×900: A/B full render median **5.3/5.7 ms** (p90 6.7/7.0), original **8.5 ms** (p90 11.4), M1/M2 **13.4/13.5 ms**; A/B build 0.6/0.8 ms. A/B initial nodes 1,587/1,675 vs original 1,618 and M1/M2 1,865/1,861. This reverses V2's A/B cost above original on this fixture; measurements are one Windows Chromium 159 machine and are not a native/GPU guarantee.
- **Contrast.** `contrast.cjs` audits actual glyph pixels against the background beneath them while scrolling each full screen and excluding text covered by the fixed command bar. 18 screens (Elections original/A/B/C, Executive original/a/b, Legislature A/B at 1280×720 and 1440×900) passed with **0 failures**: minimum measured ratio **5.14** (Executive A/B), Elections B 5.85, Elections A 6.63–6.79. This is an actual pixel audit, not only CSS colour arithmetic.
- **Clutter and interaction.** #273's campaign desk/fold/clean header are retained. #274's lazy Legislature panels and keyboard/focus controls are retained and exercised. #277's lazy levers, visible error fallback, real order/bill/vacancy/nomination/budget actions, and B tab arrow-key focus are verified on the V3 build.

## Verification on the built package

All browser checks ran offline from `file://` against `dist/Comparison/Game` in Chromium 159 on Windows, with Playwright and axe-core from the QA dependency folder. No page, console or network errors occurred.

- **[Browser journey and captures](browser.json):** four new careers at 1280×720, 1440×900, 1920×1080 and 2560×1600 DPR 1.25. Each chose a portrait, started as an Ohio Democratic state representative (seed 42), advanced into the 2028 primary, switched every preset with save state unchanged, raised money (slot 4→3), advanced a real quarter from the command bar (Q2→Q3, autosave under `compare07`), saved and reloaded slot 1 identically, imported the frozen #264 save with an exact serialized match, and exported/reloaded exactly. Normal keys and `compare06`/`compare05` sentinels stayed intact; previous-preview import was explicit and left its source copy intact. **29 scoped axe WCAG A/AA scans at 1280 passed with 0 violations.** Each run captured 37 screens at 1280/1440 (74 JPEGs total, including the two portrait captures).
- **[Mixed layouts](mix.json):** **105 render combinations** at 1280: 3 shells × (4 Elections + 3 Press × 4 subviews + 5 Legislature + 11 other tabs) = 96 plus 3 shells × 3 Executive modes = 9. Each Executive combination verified shape, `ST.exg`, `ST.ex2=0`, no alerts and no overflow. Save and quarter unchanged; **0 findings, 0 errors**.
- **[Gameplay interactions](engage.json):** all five Legislature designs render 203 seats and accept real Yea/Nay votes. A/B pass filter/legend, selected-bill floor count, real vote projection (95 Yea → 94 Nay), committee preference, keyboard member finder/profile, seat Enter/Escape, amendment offer (0→1, budget $120k→$118k), meeting open/close, caucus leave (8→7) and focus indicators; original/M1/M2 keep shipped controls. Elections original/A/B/C keep all shipped handlers, A/B/C use real lazy maps (52 paths only after opening), folded priorities, one header name, no duplicate portrait, and accept real Fundraise (4→3 slots, $60k→$68k) and Record ad ($68k→$57k). Executive A and B pass lazy closed levers (0 order cards built until opened), real order Sign (slot 4→3, active orders 2→3), real bill Sign/Veto (G.act 1→0), Replace vacancy (0→1), Nomination (1→0), budget step change, B tab arrow-key focus (`xgt-cabinet`), exact save/load round-trip, read-only legislator view with no executive action controls, and injected partial/whole-builder failures that show the real `.xg-err` messages and preserve the 7-row cabinet table or shipped Executive fallback. **0 errors.**
- **[Interleaved timing](timing.json):** four presets rotated on one shared frozen save at 1440×900, 52 warm samples per view. Median Elections/Press/Legislature in ms: original 4.7/2.1/5.0; Civic 3.5/2.4/3.5; Studio 3.7/2.5/4.3; Suggested dark 3.8/2.3/3.5.
- **[Legislature profile](legislature-perf.json):** schema `federalis-legislature-perf-v3`, 120 samples/design at 1440×900 on the controlled 203-seat state house with 5 live bills, 1 recorded division and 12 archived bills: original 8.5/11.4 ms (median/p90), M1 13.4/15.3, M2 13.5/15.7, A 5.3/6.7, B 5.7/7.0. Post-GC heap 4.05–4.94 MB.
- **[Executive profile](executive-perf.json):** schema `federalis-executive-perf-v3`, 42 interleaved samples/mode at 1440×900 on the Ohio governor fixture (seed 5, 13 ticks, one bill on desk): Original 3.7 ms median/p95 6.5, A 2.7/3.4, B 1.4/1.7; nodes 276/229/39; post-GC heap ≈9.19 MB. A/B use their real hero and omit the extra generic banner.
- **[Contrast audit](contrast.json):** 18 screens at 1280×720 and 1440×900, 0 failures, 0 errors, minimum ratio 5.14.
- **Focused Node tests:** `node --test tests/comparison-v3.test.js tests/comparison-v2.test.js tests/campaign-lifecycle.test.js` → **31 pass, 0 fail** (9 V3 contracts + 8 V2 contracts + 14 campaign lifecycle). V3 contracts run `preview.js` in a vm and pin exact revisions, #277 scope, load order, CSS overlays, gallery, bundle/verify and evidence coverage.
- **Visual review:** 1280 screenshots were inspected for Elections dusk/ink/studio (15 action buttons above the command bar), Executive Original/A/B, and Legislature A/B; 1440 captures were generated. This is not a manual screen-reader or native Windows acceptance.

## Skipped gates and limits

- Full ~1,700-test game suite was not rerun on this isolated packaging branch; only the focused tests above and the V3 browser gates ran. No production `src/` file is edited on the branch; the built game is assembled from pinned reviewed blobs plus the scoped packaged overlays in `build.py`.
- Career holdout stays blocked at its unchanged minimum; no threshold, seed or simulation change was made, and no gate clearance is claimed.
- FB2 Election Night is not included; #278 remains draft/unreleased with no fixed exact revision and independent review.
- The V2 ZIP at `D:/Documents/Federalis/Federalis-worktrees/graphics-comparison-v2/dist/Federalis-Comparison-V2-46a26c2.zip` was preserved unchanged: 23,350,927 bytes, SHA-256 `e1c20818efbfa91b2bc7b14378902f09794ce5b91eb7c4002d21a25aa42ea37d`. Earlier preview namespaces stay untouched; V3 uses `compare07`.
- Hosted security gates and native Windows assistive-technology testing were not run. Axe coverage is scoped at 1280 only. Contrast and timing are one Windows Chromium build, not native GPU/assistive measurements.
- GitHub's API cannot attach a binary ZIP through this tool path. The V3 ZIP is built locally at `dist/Federalis-Comparison-V3-<short>.zip` from the released commit; its exact path, size and SHA-256 are in the #63/#65 handoff and `MANIFEST.json`.

## Reproduction

Run from this worktree with the pinned commits reachable (Node and Python 3 are available; Playwright, axe-core and pngjs are in the QA dependency folder):

```sh
# Frozen legacy fixture (once; this worktree already has qa-report/legacy-264.json)
mkdir -p qa-report/frozen264 && git archive 145e968aa46f916a3ae4a51c2b2bff29cf031a03 | tar -x -C qa-report/frozen264
(cd qa-report/frozen264 && node -e 'const g=require("./tests/harness").newGame("OH","D",42);g.run("render=function(){};tick(1)");require("fs").writeFileSync("../legacy-264.json",g.run("saveText()"))')

# Build the single comparison folder (needs the pinned commits)
rm -rf dist && python tools/qa/comparison-v3/build.py

export NODE_PATH=/path/to/Your/Graphics-QA-Dependencies/node_modules
export LEGACY=qa-report/legacy-264.json
LOG=docs/comparison-1215-v3/browser.json node tools/qa/comparison-v3/check.cjs dist/Comparison
LEGACY=$LEGACY LOG=qa-report/mix-v3.json node tools/qa/comparison-v3/mix.cjs
LOG=qa-report/engage-v3.json node tools/qa/comparison-v3/engage.cjs
LEGACY=$LEGACY LOG=qa-report/measure-v3.json node tools/qa/comparison-v3/measure.cjs
LOG=qa-report/legperf-v3.json node tools/qa/comparison-v3/legislature-perf.cjs dist/Comparison/Game 120
LOG=qa-report/exec-perf-v3.json node tools/qa/comparison-v3/executive-perf.cjs dist/Comparison/Game 120
LOG=qa-report/contrast-v3.json node tools/qa/comparison-v3/contrast.cjs dist/Comparison/Game
node --test tests/comparison-v3.test.js tests/comparison-v2.test.js tests/campaign-lifecycle.test.js

# On a clean committed checkout: create the one direct ZIP and verify extraction
python tools/qa/comparison-v3/bundle.py dist/Federalis-Comparison-V3-<short>.zip
unzip dist/Federalis-Comparison-V3-<short>.zip -d qa-report/federalis-v3-preview
node tools/qa/comparison-v3/verify.cjs qa-report/federalis-v3-preview
```

`build.py` refuses to overwrite an existing `dist/Comparison`; move it aside or remove it first. `bundle.py` refuses a dirty worktree so the manifest revision is the committed release head. `verify.cjs` checks every payload hash, exact pins, pending night status, the 72 gallery image paths, 12 gallery Play links, all 5 Legislature choices, all 3 Executive choices and live preset/design switching on the extracted copy.
