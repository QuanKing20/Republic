# Desktop graphics showcase

This isolated candidate starts from portrait build #488 at `031ea104e7d4d6891da07daece9812a9ae60c662`.
It changes presentation in Office, Executive, People, Courts, Economy and Energy. All 916 existing assets and the simulation/save sources remain unchanged.

`graphics-provenance.json` pins this candidate's full runtime inventory, launcher and changed source paths. Historical provenance files remain historical evidence, not replacement pins for this branch.

## Actual browser evidence

Run `node candidate-qa/graphics-showcase/verify-graphics.cjs desktop-preview`, then with the pinned Playwright dependency available run `REPUBLIC_FRAME_LOG=1 node candidate-qa/graphics-showcase/graphics-review.cjs desktop-preview`.

The review creates an actual Ohio career, advances one quarter and imports the same serialized save into two fresh browser contexts. The `graphics=off` query disables only this new layer; the normal context enables it. Twelve native 1440×1000 frames document six before/after pairs. No screenshot compositing, replacement art or invented chart values is used.

The script additionally checks 15 tabs at three desktop configurations, image decoding, font loading, page/control geometry, People dossier selection/closing, Economy/Energy subnavigation and exact save/RNG preservation. `FRAME_METRICS` records the image hashes and dimensions; `FRAME` chunks carry original JPEG bytes through the runner logs, avoiding artifact storage charges.

Final commits containing `[qualify]` also run the existing `candidate-qa/browser-studio.cjs` acceptance suite on standard Windows and Ubuntu runners. Passing automation is necessary but does not replace independent examination of the captured screens. This is a draft review candidate, not a production promotion.
