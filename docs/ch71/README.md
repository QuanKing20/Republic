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
`tools/qa/ch71/pin-preflight.js` checks pinned commits and required blobs with `GIT_NO_LAZY_FETCH=1` (no hidden 300s lazy fetch). With `--fetch` it acquires a missing pinned commit/blob through a bounded, non-interactive `git fetch --no-tags --no-write-fetch-head --no-filter --depth=1 origin <pin>` (2 attempts × 90s), then verifies git blob id and LF-normalized SHA-256. Exit classification: `PIN-PREFLIGHT INFRA` (network/timeout, code 2) vs `PIN-PREFLIGHT SOURCE` (pin/path/hash mismatch, code 3). It never weakens a pin and never prints credentials. Workflow `.github/workflows/ch71-combined-ch70.yml` runs the preflight before builds with `GIT_NO_LAZY_FETCH=1`. The hosted CH68 run `50399019867` job `155496324554` failed because `comparison-v8_4/build.py` lazily fetched pinned CH34 blob `cd0bce41f575679b5d64921d6681357894346e43` and timed out after 300014 ms; that is now a bounded preflight step.

## Evidence
- `docs/ch71/verify.json`: CH71 integration verification (pending final rerun summary) — 15 tabs default + provisional full play dense/sparse, citizen 15 tabs, default/off parity vs CH68 V847, state/RNG purity, four desktop sizes, keyboard/zoom, new game/quarter/save/load, launcher click.
- `docs/ch71/ch70-verify.json`: CH70 72-row layout/action-parity/purity matrix run against V847 (original) vs V848 (combined).
- `docs/ch71/ch67-verify.json`: CH67 law status and decision purity run against V848.
- `QA/screenshots/save-integrity/gov.json` + `governor-office.png`: regenerated genuinely by `node tools/qa/save/gov-integrity.js` on this tree after CH66 changed `src/sim.js` (0 rejects; sim.js blob now `df523f45c8a0d48fce62fdcb5783d1ed547c87c5`, previously historical `db8477969eee74b98b8a75a15688785060f7c92a`). Prior receipt preserved at `docs/ch71/historical/save-integrity-gov-pre-ch71.json` and `governor-office-pre-ch71.png`.
- `docs/ch71/shots/`: screenshots (75 integration captures + 16 four-size full-play captures + launcher).
- ZIP: `dist/Republic-CH71-Combined-CH70-1218.zip` — 18,815,862 bytes, SHA-256 `1d434159ccdda96e2a0629802db2c48fee11ae9ff415d19e4cbf72f2667edd08`, 728 entries, 725 files verified on fresh extraction, 0 nested ZIP; index SHA-256 `fc0c817036d52f76bad40ff4136f3bfd2755835d1a905cc299b2a3489c4361f2`; launcher SHA-256 `fc2090258fe881d6e29eb8e554b39f73e926b37052fcf7e0cb396a297cfd7eb1`. Hosted artifact hash, if different only in inherited upstream manifest/sums files, is recorded on the draft PR.

## Known limits
- CH70 Chamber A loses live controls at 1280×720 versus original/B; B keeps more controls at small windows. All alternatives preserved.
- Chamber seat finder is still ~105–135 Tab stops (production behavior; CH71 measured 135 Tab presses to `#lgx-member` in full play).
- Zoom check is a body-zoom approximation, not native browser zoom.
- Not mobile/Firefox/Safari/human screen-reader tested. Inherited CH65 visual limitations remain.
- `career-coverage` hosted failure and `career-holdout` base failure are CH69 scope; not touched or waived here.
