# Federalis • Graphics Recovery 08 — consolidated comparison V2

**Internal visual review package. No merge, release or spending.** This branch is an isolated comparison build, not a new source line. It starts from the exact #271 release `492597cce11ba748ed824009bbaba12601126968`, composes the exact released redesigns from #273 and #274, and preserves the existing game, campaign fixes, saves, portraits, artwork and original presentation.

| Input | Exact revision | Treatment in the package |
| --- | --- | --- |
| #271 comparison | `492597cce11ba748ed824009bbaba12601126968` | Branch base, comparison builder, switcher and packaging pattern |
| #264 game | `145e968aa46f916a3ae4a51c2b2bff29cf031a03` | Game, assets, original renderers and original Legislature |
| #266 openings | `9c2b61e0a7c558863b8dfaa62545a84e3a303156` | Three openings with reversible wizard functions |
| #267 campaign fixes | `bb75ba218fd497dfd9bb4330200fe9c8b09316b9` | `src/career.js` and `src/office.js` lifecycle fixes |
| #268 shell | `fb858015070153dd48ec737e30707c445f654cdf` | Two shell/navigation styles controlled on render |
| #269 Press | `fe9540c76d124f816c214890d344476cb5b57707` | Print and Broadcast Press with reversible original view |
| #270 Elections base | `b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa` | Elections A/B/C base and CSS; typographic original masthead |
| #273 Elections refinement | `f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f` | Exact `src/elections.js` and `src/elections.css` |
| #274 Legislature | `b24a51ba4a0dc5ec372cd41e6d6800541801fc90` | Exact `src/legislature.js`, `src/legislature.css`, and scoped menu/ui/index hooks |

**Pending and excluded.** #272 Executive alternatives are excluded: only draft head `0f873ceee2dbef4580e3a1486b497d3618a64c60` existed, with no released exact revision and no independent review. FB2 election-night presentation remains a separate lane. Career holdout remains blocked; nothing in this branch tunes the simulation, thresholds, election scoring or tests.

## What V2 adds

- Five design groups in one dialog and gallery: **Opening** (Original/Civic/Gazette/Chamber), **Navigation** (Original/Ledger/Horizontal), **Elections** (Original/A/B/C), **Press** (Original/Print/Broadcast), and **Legislature** (Original/M1/M2/A/B).
- Presets: **Play suggested dark** = Chamber opening, Ledger, Elections C, Print, Legislature A. **Civic** = Civic/Ledger/Elections A/Print/A. **Studio** = Gazette/Horizontal/Elections B/Broadcast/B. **Original** restores the reference presentation with the campaign lifecycle fixes.
- Designs opens with the footer button or **Alt+G** and applies in place without reloading. The Settings Legislature control stays in sync.
- Preview saves and settings use a new isolated namespace, `federalis.compare06.*`. Normal saves and the earlier `federalis.compare05.*` namespace are never overwritten. Earlier preview slots are copied only by explicit choice: **Designs → Import previous preview save…**.
- The gallery has 6 scenes × 4 presets × 2 desktop sizes (1280×720 and 1440×900) plus 5 separate Legislature designs at both sizes. Chamber screenshots use a controlled, real-game Pennsylvania chamber with live bills and a recorded division; the other scenes use one Ohio career in its 2028 primary.
- One direct ZIP with one extraction root: `START HERE.html`, `Game/`, `Screens/`, `SOURCES.json`, `MANIFEST.json` and `READ ME.txt`, with no nested archive. The manifest records the exact released revision, source pins and SHA-256 of every payload file.

## Integration fixes and optimization

- **Elections masthead hook reconciled.** #274's `src/menu.js` predates the #270/#273 original Elections masthead change, so overlaying it alone restored the old `campaign-hq` banner. The builder now applies the scoped #273 `electionsBannerH()` case on top of #274's menu changes. Original Elections therefore drops the mismatched campaign art, while #274's Legislature wiring is kept.
- **Legislature closed-panel cost.** In the packaged `src/legislature.js` only, the closed bodies of `.lgx-routine`, `.lgx-breakdown` and `.lgx-record-all` build their real content on the native `toggle` event through `LGX.openRoutine`, `LGX.openBreakdown` and `LGX.openRecord`. The visible design, controls, data and state are unchanged. Before this delay, closed routine/breakdown/record panels preloaded about 319 nodes and 12.7k characters into every A/B render; now the closed bodies hold 2 nodes. A/B initial view nodes are 1,587/1,675 against 1,865/1,861 for M1/M2 and 1,618 for original. A/B render cost remains about 4 ms above original because the added panels still need layout and paint; JavaScript HTML build is 0.8/1.1 ms and detached parse/layout 2.5/2.4 ms. This is a reduction, not elimination of the added visual cost.

## Verification on the built package

All checks ran offline from `file://` against `dist/Comparison/Game` in Chromium 159 on Windows, with Playwright and axe-core from the QA dependency folder. No page, console or network errors occurred.

- **[Browser journey and captures](browser.json):** four new careers at 1280×720, 1440×900, 1920×1080 and 2560×1600 DPR 1.25. Each chose a portrait, started as an Ohio Democratic state representative (seed 42), advanced into the 2028 primary, switched every preset while checking unchanged save state, raised money (slot 4→3), advanced a real quarter from the command bar (Q2→Q3, autosave under `compare06`), saved and reloaded slot 1 identically, imported the frozen #264 save with exact serialized match, and verified export reloads exactly. Sentinel keys in the normal namespace stayed intact; the earlier preview slot import was explicit and left its `compare05` copy intact. **24 scoped axe WCAG A/AA scans at 1280 passed with 0 violations.** Layout checks found no measured main-viewport or rail overflow; no `fund()` or quarter action failed.
- **[Mixed layouts](mix.json):** 102 render combinations at 1280 across three shells, four Elections choices, three Press choices with four subviews, all five Legislature designs, and every other tab. Save unchanged, quarter unchanged, 0 findings, 0 errors.
- **[Gameplay interactions](engage.json):** all five Legislature designs render 203 seats and accept real vote Yea/Nay changes. A and B pass filter/legend, selected-bill floor count, real vote projection (95 Yea → 94 Nay on the same bill), committee preference, keyboard member finder/profile, seat Enter/Escape, campaign open, amendment offer (0→1, office budget $120k→$118k), meeting open/close, caucus leave (8→7 members) and visible keyboard indicators. Original, M1 and M2 keep their shipped controls; M1/M2 member finder opens profile 54. Elections original, A, B and C all keep the shipped handlers; A/B/C render the new layout, keep the real map lazy (52 paths only after opening), fold suggested priorities, show one candidate name in the header with no extra portrait, use no campaign-hq scene art, and accept real Fundraise (4→3 slots, $60k→$68k) and Record ad actions ($68k→$57k). Original drops campaign-hq art.
- **[Interleaved timing](timing.json):** four presets rotated on one shared frozen save at 1440×900, 52 warm samples per view. Median Elections/Press/Legislature in ms: original 4.8/2.0/5.6; Civic 3.7/2.3/7.7; Studio 4.0/2.4/8.4; Suggested dark 3.7/2.3/7.7. These are single-machine Chromium observations, not GPU/native timings or a frame-pacing guarantee.
- **[Legislature profile](legislature-perf.json):** 60 samples per design at 1440×900 on a controlled 203-seat state house with 5 live bills, 1 recorded division and 12 archived bills. Full render median/p90 ms: original 8.7/10.7, M1 13.8/15.1, M2 14.3/17.5, A 12.5/17.8, B 12.9/16.7. Post-GC JS heap was 4.0–4.7 MB in this fixture. Repeat on target Windows hardware before any adoption decision.
- **Focused Node tests:** `node --test tests/campaign-lifecycle.test.js tests/comparison-v2.test.js` → **22 pass, 0 fail** (14 campaign lifecycle + 8 comparison contracts). The comparison tests run `preview.js` in a vm and check the pins, build hooks, gallery, bundle and verifier contracts without fetching or needing `dist/`.
- **Visual review:** source screenshots were inspected at 1280 and 1440 for the opening, Office, Elections A/B/C and original masthead, Press, Poll Watch, original/M1/M2/A/B Legislature, clean room header and overflow. The browser checks also confirm no measured horizontal overflow. This is not a manual screen-reader or native Windows acceptance.

## Skipped gates and limits

- The full ~1,700-test game suite was not rerun on this isolated packaging branch; only the focused tests above were run. The branch does not edit game source under `src/`; the built game is assembled from the pinned reviewed commits plus the scoped packaged overlays.
- Career holdout stays blocked at its unchanged minimum; no threshold, seed or simulation change was made, and no gate clearance is claimed.
- #272 Executive alternatives are pending and absent. Election night (FB2) is not included.
- Hosted security gates and native Windows assistive-technology testing were not run. Axe coverage is scoped at 1280 only. Measurements are one Windows machine and one Chromium build.
- GitHub's API does not attach a binary ZIP to this reply/tool path. The ZIP is built locally at `dist/Federalis-Comparison-V2-<short>.zip` in this worktree from the released HEAD; its SHA-256 and exact path are posted in the #63/#65 handoff. The reproducible builder below creates the same layout and manifest.

## Reproduction

Run from this worktree (Node 26 and Python 3 are available; Playwright and axe-core are in a QA dependency folder). The frozen legacy #264 fixture was made in a separate detached worktree:

```sh
# Legacy fixture from frozen #264 (once, in a separate checkout)
git worktree add --detach /tmp/federalis-frozen 145e968aa46f916a3ae4a51c2b2bff29cf031a03
(cd /tmp/federalis-frozen && node -e 'const g=require("./tests/harness").newGame("OH","D",42);g.run("render=function(){};tick(1)");require("fs").writeFileSync(process.env.LEGACY,g.run("saveText()"))')

# Build the single comparison folder (needs the pinned commits listed above)
rm -rf dist && python tools/qa/comparison/build.py

# Browser and Node checks (use the local Playwright/axe-core NODE_PATH)
export NODE_PATH=/path/to/Your/Graphics-QA-Dependencies/node_modules
export LEGACY=qa-report/legacy-264.json
node tools/qa/comparison/check.cjs
node tools/qa/comparison/mix.cjs
node tools/qa/comparison/measure.cjs
node tools/qa/comparison/engage.cjs
node tools/qa/comparison/legislature-perf.cjs
node --test tests/campaign-lifecycle.test.js tests/comparison-v2.test.js

# On a clean committed checkout: create the one direct ZIP and verify extraction
python tools/qa/comparison/bundle.py dist/Federalis-Comparison-V2-<short>.zip
unzip dist/Federalis-Comparison-V2-<short>.zip -d qa-report/federalis-preview
node tools/qa/comparison/verify.cjs qa-report/federalis-preview
```

`build.py` refuses to overwrite an existing `dist/Comparison`; move it aside or remove it first. `bundle.py` refuses a dirty worktree so `MANIFEST.json` revision always equals the committed head. Logs can be written with `LOG=qa-report/<name>.json`. `verify.cjs` checks every payload hash, the pins, the 58 gallery image paths (plus the two portrait captures), the 9 gallery Play links, all 5 Legislature choices, live preset switching and the Designs dialog on the extracted copy.
