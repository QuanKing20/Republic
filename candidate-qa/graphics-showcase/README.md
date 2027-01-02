# Desktop graphics showcase

This isolated candidate started from portrait build #488 at `031ea104e7d4d6891da07daece9812a9ae60c662` and integrates its next four-identity batch at `6e871cd8dbd857b7923d8dda1092ea380efa86ee`.
It changes presentation in Office, Executive, People, Courts, Economy and Energy. All 928 current assets and the simulation/save sources remain unchanged against that updated parent; the four new identities preserve all earlier 198 entries.

`graphics-provenance.json` pins this candidate's full runtime inventory, launcher and changed source paths. Historical provenance files remain historical evidence, not replacement pins for this branch.

The new `graphics=off` option is carried through the launcher's existing presentation-only query allowlist alongside `look` and `leg`. Its storage, worker, arithmetic, host and path rules are unchanged. The browser review checks the effective mode before loading a fixture or taking any screenshots.

To rederive this candidate after an authorized graphics change, use `node candidate-qa/graphics-showcase/build-graphics.cjs /path/to/exact-baseline/desktop-preview desktop-preview candidate-qa/graphics-showcase/graphics-provenance.json`. The script requires the exact batch-four baseline inventory, rejects edits outside the five new graphics files and index, and preserves all original runtime files/assets before deriving the candidate inventory and launcher pins.

## Actual browser evidence

Run `node candidate-qa/graphics-showcase/verify-graphics.cjs desktop-preview`, then with the pinned Playwright dependency available run `FEDERALIS_FRAME_LOG=1 node candidate-qa/graphics-showcase/graphics-review.cjs desktop-preview`.

The review creates an actual Ohio career, advances one quarter and imports the same serialized save into two fresh browser contexts. The `graphics=off` query disables only this new layer; the normal context enables it. Twelve native 1440×1000 frames document six before/after pairs. No screenshot compositing, replacement art or invented chart values is used.

The script additionally checks 15 tabs at three desktop configurations, image decoding, font loading, page/control geometry, People dossier selection/closing, Economy/Energy subnavigation and exact save/RNG preservation. `FRAME_METRICS` records the image hashes and dimensions; `FRAME` chunks carry original JPEG bytes through the runner logs, avoiding artifact storage charges.

Final commits containing `[qualify]` also run the existing `candidate-qa/browser-studio.cjs` acceptance suite on standard Windows and Ubuntu runners. Passing automation is necessary but does not replace independent examination of the captured screens. This is a draft review candidate, not a production promotion.
