# Federalis · CHAMBER 25 — FINAL V8 PLAYABLE INTEGRATION

**Internal review package. No production merge, owner acceptance, production security clearance, release approval or spending.** Branch `freebuff/chamber-v8-final-1217` starts from exact V8 checkpoint `e18805c086e50fcbec8b33a98bfa426f17d65900` (#305). It integrates the qualified CH22 national-screen refinement from draft PR #309 (`055c5c4ba0ca571cbecc894db7a48113a9994a49`) over the V8 CH19 integration, keeps every V7/V6/V5 design and package, and produces one single-extraction playable V8 ZIP.

## Integrated refinement

- **CH22 (PR #309 draft, no release marker).** Transferred only the scoped files: `src/natview.js`, `src/natview.css`, `tests/natview-hardening.test.js`, `tools/qa/chamber-16/a11y.cjs`, `tools/qa/chamber-19/interact.cjs` and `qa/chamber-22/`. Changes: Economy wide layout and bar value labels with headroom; Justice "Of every 100 offenses" attrition table; History roving tabindex, arrow/Home/End/Enter navigation and Earlier/Later buttons; Nation tile-map cap, shorter ranked strip and narrower lists.
- **V8 fixes preserved over CH22.** The two V8 accessibility label fixes in `src/natview.js` (metric rows and B tile map, WCAG 2.5.3) and the `.nv-b` scope fix in `src/natview.css` remain applied. The CH22 QA tools were adapted to the V8 accessible tile names (`aria-label*="Texas"` / `"Iowa"`); no assertion was weakened.
- **Source integrity.** `tools/qa/source-integrity.json` records current LF SHA-256, Git blob and CRLF hashes, the exact CH22 base hashes, and the preserved CH19 hashes. `tests/chamber-v8.test.js` and `tools/qa/comparison-v8/build.py` verify that reversing the V8 fixes yields the exact CH22 blobs. The nine pinned files keep `-text` attributes; LF and complete CRLF checkouts are accepted, while mixed endings, lone CR, invalid UTF-8, changed content and wrong blob pins are rejected.
- **Preserved.** Opening C lock, all V7/V6/V5 designs, previous preview namespaces (`compare11` through `compare05`), `federalis.compare12` isolation, saves (`SAVE_VER` 11), portraits, gameplay and the V7/V6/V5 ZIPs. #295/#299 experimental rulesets remain excluded.

## Verification (local Windows, Node v26.14.0, Chromium via Playwright)

| Check | Result |
| --- | --- |
| Focused V7/V8/natview tests (`chamber-v7`, `chamber-v8`, `natview`, `natview-hardening`, `natview-v8-a11y`, `natview-v8-compat`) | **35 pass, 0 fail** |
| Security, save, autosave and Executive opt-in tests | **41 pass, 0 fail** |
| Desktop design tests | **9 pass, 0 fail** |
| Browser suite `docs/chamber-v8/browser.json` | 4 desktop sizes (1280×720, 1440×900, 1920×1080, 2560×1600 DPR 1.25), 84 screenshots, 71 axe scans, **0 violations, 0 errors**; compare12 isolation, legacy #264 import, explicit compare11–compare05 imports, save roundtrip, quarter advance, carry decision, themes, shells, lanes, national A/B, Settings/Designs sync |
| Contrast `docs/chamber-v8/contrast.json` | **88 screens, 0 failures, 0 errors**; national A/B and Night A/B included |
| 200% zoom `docs/chamber-v8/zoom.json` | **60 screens, 0 failures, 0 errors**; national A/B all five tabs, original screens and Designs dialog at four desktop sizes |
| CH22 interactions `docs/chamber-v8/ch22-interact.json` | **13/13 pass** |
| CH22 keyboard and 200% zoom `docs/chamber-v8/ch22-a11y.json` | **17/17 pass** |
| `node tools/audit-m16.js` | no errors, defects or overflow |
| `node tools/ci/shard.js verify --of=4` | 234 files, each in exactly one shard |
| Visual review `docs/chamber-v8/review/` | 20 captures at 1440×900, including six national A/B captures |

## Hosted failures and disclosure

- **PR #305 on `e18805c08` (run 50004236590):** Regression shards 1/4, 2/4 and 3/4 passed; shard 4/4 failed only on the frozen `tests/career-holdout.test.js:43` Node 22 failure (`passive and noisy play is not ejected from every office (1 of 5 hold one)`). The aggregate `test` gate is red only from that holdout. Windows, quick, desktop-package, real-interface, visual-atlas, inventory, preview, lock, Studio/page/storage/server and in-game fault report passed. The three historical stale-evidence failures were resolved by re-running the original evidence runners on the V8 sources; no gate was weakened.
- **PR #309 on `055c5c4b`:** Hosted shards 2/4 and 4/4 failed on the same frozen career holdout and three stale evidence tests on its base; the PR comment records those as base failures. Its natview tests passed. PR #309 remains a draft with no release marker; this integration pins its exact commit and discloses that status.
- **No physical Linux host locally.** Linux behavior is covered by the source-integrity tests and hosted Ubuntu CI; no production clearance is claimed.

## Single-extraction ZIP

- **Windows path:** `D:\Documents\Federalis\Federalis-worktrees\chamber-v8-final\dist\Federalis-Chamber-V8-Final-1217.zip`
- **Size:** 38,243,420 bytes
- **SHA-256:** `86523598d02513f4dd701e6314dbab1aff9b5dbe9f6778339faa5f54fad9e488`
- **Manifest revision:** `3de1d4840793c3c0375c2f729e833a5b6eb2f183`
- **Contents:** 784 payload files, 783 recorded hashes, 162 screenshots, one `START HERE.html`, one `MANIFEST.json`, one `SOURCES.json`, and one `Game/` folder. No nested ZIP.
- **Extracted verification:** fresh extraction passed 783 hashes, 14 Designs fields, Opening C lock, V7/V6/V5 preservation, CH19/CH22 national screens, shell/Executive hierarchy, People/Courts/Stories/Laws/Drafting and refinement interactions (exit 0).
- **Representative screenshots:** `docs/chamber-v8/review/national-A-economy.jpg`, `national-A-justice.jpg`, `national-A-history.jpg`, `national-A-nation.jpg`, `national-B-nation.jpg`; CH22 before/after captures in `qa/chamber-22/after/` (`Economy-1440.jpg`, `History-1440.jpg`, `Justice-1440.jpg`, `State-1440.jpg`); ZIP copies under `Screens/1440-national-A-*.jpg` and `Screens/1440-national-B-nation.jpg`. The Economy, Justice and History review captures were inspected.

## Reproduction

```
rm -rf dist/ChamberV8 && python tools/qa/comparison-v8/build.py
NODE_PATH=/d/Documents/Federalis/Graphics-QA-Dependencies/node_modules LEGACY=D:/Documents/Federalis/Federalis-worktrees/chamber-integration-foundation/qa-report/legacy-264.json LOG=docs/chamber-v8/browser.json node tools/qa/comparison-v8/check.cjs
LOG=docs/chamber-v8/contrast.json node tools/qa/comparison-v8/contrast.cjs
LOG=docs/chamber-v8/zoom.json node tools/qa/comparison-v8/zoom.cjs
node tools/qa/comparison-v8/review.cjs
python tools/qa/comparison-v8/bundle.py dist/Federalis-Chamber-V8-Final-1217.zip
node tools/qa/comparison-v8/verify.cjs <extracted-folder>
```
