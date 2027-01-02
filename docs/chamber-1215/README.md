# Federalis · CHAMBER 03 — Chamber Integration Foundation V5

**Internal visual review package. No merge, owner acceptance, production security clearance, release notice or spending.** Branch `freebuff/chamber-integration-foundation-1215` starts from released V4 #286 `d8ba303724e1a4ecb9200b8ad5a18474b6da8274`. It fixes the stale save-integrity evidence, integrates #284 and #285, builds the shared Chamber comparison foundation while preserving Opening C, and transfers both released Chamber lanes (#287 and #289) as selectable review treatments. The frozen career holdout, the career gate/bot, normal saves and earlier preview namespaces are untouched.

## Outcome

- **Save-integrity evidence refreshed.** `QA/screenshots/save-integrity/gov.json` was regenerated from the current code: 39 cases, maxDiff 0, browser OK; `governor-office.png` is the new capture. The root cause of the old failing `tests/chamber-foundation.test.js` assertion was the missing `.paper:not(.press-edition)` selector in the foundation CSS contract; the test now checks the real selector and explicitly asserts the Press original and A/B exclusions instead of accepting a weaker match.
- **#284 FB2 desktop security closure** is integrated byte-for-byte as its three-file test/tool delta (`tests/courts-judicial-classification.test.js`, `tests/desktop-security-closure.test.js`, `tools/qa/save/old-save.js`). No runtime file changes.
- **#285 Claude carry-decision fix** is integrated as the one-line `src/screens.js` exemption plus its QA parity tools/tests. The real Office desk click resolves the carry decision (`docs/chamber-1215/carry-decision.json`); other wrong-chamber decisions remain hidden.
- **Opening C is reference-locked** to exact #266 `9c2b61e0a7c558863b8dfaa62545a84e3a303156`: `opening.css` and `assets/scenes/legislative-chamber.webp` are copied byte-exact; `opening.js` keeps the exact #266 source plus only the same reversible preview dispatcher used by V4 (Designs button, `Preview.opening` select, inactive click guard; built preview hash recorded in `SOURCES.json`, source pin verified before patching). `tools/qa/comparison-v5/opening-c-lock.json` (copy in `docs/chamber-1215/opening-c-lock.json`) pins the exact #266 files/tokens. The browser gate compares `.op-C` computed background, ink, heading colour and family with the theme set to foundation, chamber-a, chamber-b and original: identical in every case.
- **Chamber 01 (#287)** is transferred through the theme adapter boundary as **Chamber layer → Foundation, Chamber 01 A · Institutional (`chamber-a`), Chamber 01 B · Command desk (`chamber-b`)**. `src/chamber01.css` is byte-exact from #287 release `529e9109adaa7ffd057e1694889d9330bdd1f69c` (SHA-256 `86934cf4bb025cb690865cb400ccba365fc854c3d6606b5f6ad33037208092ba`). The standalone pill, keyboard shortcut and `federalis.chamber01.mode` storage are **not** loaded; Designs owns switching and preview storage stays `federalis.compare09`. Both Office alternatives remain selectable; owner choice A vs B is not inferred.
- **Chamber 02 (#289)** is transferred as **Elections D · Chamber Console**, **Elections E · Chamber Folio**, **Press C · Chamber Gallery**, **Press D · Chamber Folio**, plus real Poll Watch views C and D. The released overlay (`tools/qa/chamber-art-coherence/chamber-art.css` and `.js`, PR #289 release `839fbfa1567f5dee7275219ed57f3c6d14489b67`, implementation `7557c7bae12695ec9364ff7989bb241debcf1dc8`) is pinned and copied with the deterministic `--ca-*` → shared `--ch-*` token-prefix reconciliation recorded in `tools/qa/comparison-v5/lane-handoffs.json`. Scope stays `.ca-el` / `.ca-press`. `campaign-hq.webp` stays excluded from Elections per owner direction. Owner choice is not inferred.
- **Integration compatibility fix found during the #287 review.** The older preview shell can add `html.proto proto-a` (or `proto-b`); `proto.css` declares `background`/`border` with `!important` on `.c`, `.doc` and `.office-head`, which overrode Chamber 01's byte-exact light ledger and left grey card boxes (first caught by the pixel contrast audit on Office B at 1440×900, 4 failures). `install.js` now suppresses `proto`/`proto-a`/`proto-b` while `chamber-a`/`chamber-b` is active so Chamber 01 renders as its standalone shell; Original restores the selected preview shell. `chamber-adapter.js` restore now re-adds only `ch-/chv-` classes from its snapshot so unrelated shell classes toggled during a render are not resurrected. Chamber 01 CSS itself stays byte-exact. After the fix contrast reports 0 failures and Office A/B read 7.0:1 minimum.
- **Shared foundation:** scoped `html[data-ch-theme="foundation"]` tokens/components derived from Opening C, with `.ca-el`/`.ca-press` subtrees excluded from foundation overrides so transferred Chamber 02 treatments keep their own look. Original removes every foundation attribute/class and restores the prior DOM. The gallery has separate Chamber 01 (2 treatments) and Chamber 02 (6 entries) grids; the pending-lane notice now names the integrated PRs and the pending owner choices.

## Input pins

| Input | Exact revision | Treatment in V5 |
| --- | --- | --- |
| V4 base (#286) | `d8ba303724e1a4ecb9200b8ad5a18474b6da8274` | Branch base, presets/groups, gallery/builder pattern |
| Opening C (#266) | `9c2b61e0a7c558863b8dfaa62545a84e3a303156` | Reference-locked: byte-exact `opening.css` and `legislative-chamber.webp`; exact #266 `opening.js` source plus only the reversible preview dispatcher (built hash `06799f3b…` recorded in `SOURCES.json`, source pin `c4eb1a9d…` verified before patching) |
| #284 security closure | `79e732ca06a77dc5ec2020216ad8f72ecd5db10e` | Three test/tool files integrated on branch; outside ZIP payload |
| #285 carry fix | `f0adfc9834b11cdc342d61ab4e2223da0193254e` | One-line `src/screens.js`; QA parity tools/tests |
| Chamber 01 (#287) | `529e9109adaa7ffd057e1694889d9330bdd1f69c` | Byte-exact `chamber.css` → `src/chamber01.css`; two theme adapters |
| Chamber 02 (#289) | `839fbfa1567f5dee7275219ed57f3c6d14489b67` | Overlay CSS/JS pinned, token prefix reconciled, four preview views + two Poll views |

## Evidence

- **`browser.json`** — Playwright Chromium `159.0.8154.6`, 4 runs `[1280×720 DPR1, 1440×900 DPR1, 1920×1080 DPR1, 2560×1600 DPR1.25]`, 60 captures per run (120 image files, including the 118 required gallery images and two extra evidence captures), 50 axe scans, **0 axe violations**, **0 page/console/request errors**. Every run checks presets, live Designs switching, theme reversibility, Opening C under foundation/chamber-a/chamber-b, Chamber 01 Office A/B mount/unmount with save equality, Chamber 02 Elections D/E, Press C/D, Poll C/D shape and save purity, real carry-decision click result, legacy #264 save import, and normal/earlier namespace sentinels.
- **`contrast.json`** — actual-pixel glyph/background audit at 1280×720 and 1440×900: **52 screens, 0 failures, 0 errors**, minimum 5.56 (Elections B 1280). Includes Elections D/E, Press C/D, Poll C/D, Office foundation/chamber-a/chamber-b, and all earlier designs.
- **`opening-c-lock.json`** — copy of the byte lock contract pinning exact #266 files/tokens.
- **`carry-decision.json`** — observed before/action/after record of the real #285 carry decision in the preview Office desk.
- **Focused tests** — `node --test tests/chamber-foundation.test.js tests/chamber-follows-office.test.js tests/courts-judicial-classification.test.js tests/desktop-security-closure.test.js tests/save-gov-integrity.test.js tests/ui-action-parity.test.js`: **34 pass, 0 fail**.
- **Visual review** — reviewed 1440×900 Chamber 01 A/B Office captures and 1280×720 Elections D/E, Press C/D and Poll C/D captures: Chamber 01 A shows the immersive hero with Office-specific art and the B ledger; Chamber 02 D/E are portrait-led and typographic respectively; Press C and Poll C carry the explicitly labeled illustrative news-room plate; Press D and Poll D are typographic; no clipped or overlapping primary controls.

**Single-extraction ZIP:** `dist/Federalis-Chamber-Foundation-1215.zip` — **31,500,938 bytes**, SHA-256 `09393b0c926ff5ff1a6d39668e21f4ea7cf04f99a236e6bff639368458dc7881`, manifest revision `a30da0c654fb332e9a03e1e5e001f1f330068288` (clean build head). Extracted to `qa-report/chamber-v5-extract` and checked with `node tools/qa/comparison-v5/verify.cjs qa-report/chamber-v5-extract`: **735 hashes, 118 images, 4 presets + foundation, Opening C lock, integrated Chamber 01/02 lanes, theme reversibility, carry click, live switches OK** (exit 0). Hosted CI has not been awaited or polled; no merge, owner acceptance, production security clearance or spending is claimed.

## Reproduction

Run from this worktree with pinned commits reachable, Node and Python 3, and the local QA dependency folder (Playwright, axe-core, pngjs). The legacy save fixture is local at `qa-report/legacy-264.json`.

```sh
export NODE_PATH=/d/Documents/Federalis/Graphics-QA-Dependencies/node_modules
export LEGACY=qa-report/legacy-264.json

rm -rf dist/ChamberFoundation && python tools/qa/comparison-v5/build.py
LOG=docs/chamber-1215/browser.json node tools/qa/comparison-v5/check.cjs dist/ChamberFoundation
LOG=docs/chamber-1215/contrast.json node tools/qa/comparison-v5/contrast.cjs dist/ChamberFoundation/Game
node --test tests/chamber-foundation.test.js tests/chamber-follows-office.test.js tests/courts-judicial-classification.test.js tests/desktop-security-closure.test.js tests/save-gov-integrity.test.js tests/ui-action-parity.test.js

# After committing the clean build head:
python tools/qa/comparison-v5/bundle.py dist/Federalis-Chamber-Foundation-1215.zip
python -c "import zipfile; zipfile.ZipFile('dist/Federalis-Chamber-Foundation-1215.zip').extractall('qa-report/chamber-v5-extract')"
node tools/qa/comparison-v5/verify.cjs qa-report/chamber-v5-extract
```

`build.py` verifies the Opening C lock, the #284/#285 deltas, the #287/#289 release heads, the exact Chamber 01 CSS and the deterministic Chamber 02 token reconciliation, and refuses an existing `dist/ChamberFoundation`. `bundle.py` refuses a dirty worktree, requires all 118 gallery images, excludes host tooling/tests and nested archives, and writes exactly one single-extraction ZIP. `verify.cjs` checks every payload SHA-256, all pins, 118 images, gallery counts/links, Opening C identity, integrated lane markers, live theme/lane switches, real carry click, Poll interactions and all three platform gates on the extracted copy.

## Boundaries

- No owner choice between Office A/B, Elections D/E, Press C/D or earlier groups is made or implied; both alternatives stay in the preview.
- No production merge, production security clearance, release approval or spending. The frozen career holdout and career gate/bot are untouched.
- Host tooling and test files are outside the single-extraction ZIP. Earlier V4/V3/V2 artifacts and all earlier preview save namespaces are untouched. Browser storage quota is shared; back up important careers.
