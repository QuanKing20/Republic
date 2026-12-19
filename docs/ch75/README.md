# CH75: deterministic portrait identity and art pipeline (internal comparison, not a release)

Branch `claude/ch75-portrait-stable-1219`, base #360 `8a1966860a54d6123f6b14f7053307e36a4493be`, pilot #359 `f6836b84a14981870479972b5f8b0c7ac39c013c` (not imported). No merge, no default change, no new art, no spend.

## Run it
1. `node tools/qa/ch75/build.js --force` writes `dist/V849-PORTRAIT/` (or unzip `Republic-CH75-V849-PORTRAIT.zip`).
2. Open `LAUNCH.html` in desktop Chromium. Modes: default (all off, unchanged), `?pid75=1` (deterministic allocation), `?pid75=full` (allocation plus compact People).
3. Start a career, open People. Dashed portraits are honest gaps (no free compatible painted face).

## What changed (all additive; production `src/`, `tests/harness.js` and pins untouched)
- `tools/qa/ch75/overlay/pid75.js|css`: loaded last in the disposable candidate. Faces are allocated only at new game, quarter end, load and art import; rendering only reads. Rules and simplifications: `docs/research/portrait-identity-ch75.md`.
- `tools/qa/ch75/build.js`: patches the candidate only (script tags, one anchor in `screens.js` for the leaders' synthetic id). `--base=<dir>` layers it over an existing candidate such as `dist/ChamberV848/Game`.
- `tools/qa/ch75/queue.js` -> `docs/ch75/portrait-queue.json`: 160 new identities (800 images), measured demand and quotas.
- `tools/qa/ch75/art-import.py`: `audit` and fail-closed `validate`. `tools/qa/ch75/comfy/`: local ComfyUI handoff (unrun).
- Tests: `tests/ch75-portrait.test.js` (10), `tests/ch75-art-gate.test.js` (4).

## Measured (`verify.json`, real Chromium, OH comp career seed 7, 9 quarters, four desktop sizes, 0 page errors, 0 failed requests)
| | default | `?pid75=1` | `?pid75=full` |
|---|---|---|---|
| Home people painted / distinct faces / shared people | 148 / 67 / 127 | 72 / 72 / 0 | 72 / 72 / 0 |
| First People page (36 cards): duplicate faces / gaps | 9 / 0 | 0 / 10 | 0 / 10 |
| Complete cards visible, 1280x720 / 1440x900 / 1920x1080 / 2560x1600 | 0 / 2 / 6 / 9 | 0 / 2 / 6 / 9 | 4 / **6** / 15 / 18 |
| First card top at 1440x900 | 582 px | 582 px | 411 px |
| Tab presses to first card | 37 | 37 | 37 |
- Controls: 54 of 54 People controls visible in all three modes (tabs, search, party/relationship/sort filters, clear, every card).
- Order independence: two navigation paths (plain, and a tab/filter/sort/search detour) give identical `G.pf75` and `G.pf`; cycling seven tabs leaves the serialized game unchanged.
- World-wide: 898 people drawable in that career, 99 painted (11%). Capacity is the 100-identity library; the queue adds 160 identities.
- Shipped library audit: 500 files, 100 identities, 0 exact duplicates, 0 perceptual near-duplicates (`library-audit.json`).

## Limits, stated plainly
- No new artwork. No free generator was available here (no GPU, no ComfyUI), so the batch is a ready-to-run handoff and the two ComfyUI workflow templates have never been run.
- The CH65-CH71 build chain could not be rebuilt (53 pinned commits are unreachable from the shallow clone), so layer precedence with CH57 A/B, CH70, CH67 and CH61/65 was not exercised in a browser. The overlay adds only `html.pid75-*` rules, wraps four globals and reads `PFL` dynamically; CH57 catalog v2 was not tested. Rebuild CH71, then `node tools/qa/ch75/build.js --base=dist/ChamberV848/Game` and re-run `verify.cjs`.
- Own-view coverage is 48.65% versus 100% in the default (where 127 of 148 people share a face). Whole People pages contain dashed procedural portraits until art arrives, and the procedural style differs visibly from the painted library.
- Keyboard: Tab count unchanged (37); the Chamber seat finder belongs to CH73.
- Full `npm test`: 6 failures, all identical on untouched base `8a19668` (CH71 package ZIP, two Elections tile checks, two dev-toolkit evidence checks, career-coverage ladder case). All new CH75 tests pass.
