# CH71: combined CH70 successor candidate + package reliability (internal)

Base: #357 CH68 `37e070bf14bc53ca61661eef3a16fde43b0700d5`. Pinned CH70: #358 `19a50c7c9c4f1849e65e666b36108f87f7e4c0a3`. Branch `freebuff/ch71-combined-ch70-1218`.
**INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE.** No production merge, no default change, no release approval, no owner acceptance.

## Build and isolation
- CH67 standalone: `dist/ChamberV846` (unchanged from CH68).
- CH70 standalone: `dist/ChamberV846-CH70` (CH71 correction: PR #358 wrote `dist/ChamberV846`, which collides with isolated CH67; CSS/JS now LF-normalized on every platform).
- CH68 candidate: `dist/ChamberV847` (unchanged).
- CH71 candidate: `dist/ChamberV848`.
- CH71 overlays pinned CH70 `chamber-ch70.css/js` byte-for-byte (LF-normalized against pin) after CH63 and CH67 CSS/JS, before CH61-R1 and CH65-R1. Production `src/`, `index.html`, assets and earlier receipts are untouched.

Build: `node tools/package.js`; `python3 tools/qa/comparison-v8_4/build.py`; `_v8_4_1`; `_v8_4_2`; `node tools/qa/ch65/build.js --force`; `node tools/qa/ch68/build.js --force`; `node tools/qa/ch71/build.js --force`; `python3 tools/qa/ch71/package.py`.

## Modes (26, default all-off)
All 21 CH68 modes preserved, plus four CH70 alternatives (`?ch70c=A|B`, `?ch70h=A|B`) and one provisional full-play mode: `Game/index.html?ch70c=B&ch70h=A&ch67l=A&ch67s=B` (Chamber B + History A + Laws A + Stories B). Nothing is selected automatically; all alternatives stay available. Keys: Alt+Shift+Y Chamber off/A/B, Alt+Shift+U History off/A/B, plus existing CH58/57/59/52/63/67 keys.

## Package reliability: pin preflight
`tools/qa/ch71/pin-preflight.js` checks 8 pinned commits and all 117 pinned blobs read by the CH65→CH68→CH71 build chain (`pins-blobs.json`, recorded from a clean GIT_TRACE build) with `GIT_NO_LAZY_FETCH=1` (no hidden 300s lazy fetch). With `--fetch` it acquires missing commits through bounded non-interactive fetch (2 attempts × 90s) and missing blobs by object id in explicit batch fetch, with a bounded per-object fallback, then verifies the recorded blob id and LF-normalized SHA-256 for the overlay blobs. Exit classification: `PIN-PREFLIGHT INFRA` (network/timeout, code 2) vs `PIN-PREFLIGHT SOURCE` (pin/path/hash mismatch, code 3). It never weakens a pin and never prints credentials. Workflow `.github/workflows/ch71-combined-ch70.yml` runs the preflight before builds with `GIT_NO_LAZY_FETCH=1`. The hosted CH68 run `50399019867` job `155496324554` failed because `comparison-v8_4/build.py` lazily fetched pinned CH34 blob `cd0bce41f575679b5d64921d6681357894346e43` and timed out after 300014 ms; that is now a bounded preflight step.

## Evidence
- `docs/ch71/verify.json`: CH71 integration verification (pending final rerun summary) — 15 tabs default + provisional full play dense/sparse, citizen 15 tabs, default/off parity vs CH68 V847, state/RNG purity, four desktop sizes, keyboard/zoom, new game/quarter/save/load, launcher click.
- `docs/ch71/ch70-verify.json`: CH70 72-row layout/action-parity/purity matrix run against V847 (original) vs V848 (combined) — failures 0, rows 72.
- `docs/ch71/ch67-verify.json`: CH67 law status and decision purity run against V848 — failures 0, errors 0, transitions 48, bad 0.
- `QA/screenshots/save-integrity/gov.json` + `governor-office.png`: regenerated genuinely by `node tools/qa/save/gov-integrity.js` on this tree after CH66 changed `src/sim.js` (0 rejects; sim.js blob now `df523f45c8a0d48fce62fdcb5783d1ed547c87c5`, previously historical `db8477969eee74b98b8a75a15688785060f7c92a`). Prior receipt preserved at `docs/ch71/historical/save-integrity-gov-pre-ch71.json` and `governor-office-pre-ch71.png`.
- `docs/ch71/shots/`: screenshots (75 integration captures + 16 four-size full-play captures + launcher).
- ZIP: `dist/Federalis-CH71-Combined-CH70-1218.zip` — 18,815,862 bytes, SHA-256 `f215b48279fda16c6f511c7856b43ecb7d31691794c8b3ab57df4f00865bb882` (hosted CI artifact adopted; local `1d434159…` differed only in the same 7 inherited manifest/sums files), 728 entries, 725 files verified on fresh extraction, 0 nested ZIP; index SHA-256 `fc0c817036d52f76bad40ff4136f3bfd2755835d1a905cc299b2a3489c4361f2`; launcher SHA-256 `fc2090258fe881d6e29eb8e554b39f73e926b37052fcf7e0cb396a297cfd7eb1`.

## Known limits
- CH70 Chamber A loses live controls at 1280×720 versus original/B; B keeps more controls at small windows. All alternatives preserved.
- Chamber seat finder is still ~105–135 Tab stops (production behavior; CH71 measured 135 Tab presses to `#lgx-member` in full play).
- Zoom check is a body-zoom approximation, not native browser zoom.
- Not mobile/Firefox/Safari/human screen-reader tested. Inherited CH65 visual limitations remain.
- `career-coverage` hosted failure and `career-holdout` base failure are CH69 scope; not touched or waived here.

## Hosted receipts (exact head 9bb74739fdd58d363bbc1b77c32321ab38b899ea)
- CH71 workflow run `50413010038` (job `package`): **success**. Pin preflight passed and explicitly acquired **22 missing pinned blobs** on a fresh partial checkout (8 commits, 117 blobs present), then built CH65→CH68→CH71, packaged, uploaded artifact `federalis-ch71-combined-ch70`, and ran the focused 13-file suite: **125 tests, 125 pass, 0 fail, 0 skipped**.
- Save-integrity test passed hosted: genuine regenerated `QA/screenshots/save-integrity/gov.json` for CH66-changed `src/sim.js`.
- Hosted/local ZIP comparison: 728 entries; 7 differing files are inherited `CH58.json`, `CH59.json`, `CH63*.json`, `CH65-MANIFEST.json`/`CH65-INHERITED.json` and `PACKAGE-SHA256SUMS.txt` (platform-generated upstream manifests); all game files match. Hosted artifact adopted as authoritative.
- CH70 receipt on combined build: 0 failures, 72 rows, 6 action-parity rows, 3 purity passes, 18/18 off parity, 8 keyboard rows. At 1280×720 Chamber live controls in view: sparse original 1/2, A 2/2, B 2/2; legislator original 5/6, **A 3/6 (loses 2 controls)**, B 6/6; executive original 5/5, A 5/5, B 4/5. B keeps all legislator controls at small width; A trades controls for the plan there. CH71 keyboard: 135 Tab presses to `#lgx-member`, 30 to History chips; 0 unnamed controls, 0 missing focus rings.
