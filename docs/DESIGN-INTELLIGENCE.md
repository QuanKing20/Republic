# Desktop design intelligence

Issue [#169](https://github.com/QuanKing20/Republic/issues/169) adds an opt-in profile to the existing visual audit. Keep required CI and visual approval in force. The output is local QA material and may contain plot, character, and world information. Share aggregate counts, verified findings, and gate status in owner-facing reports.

## Run

Build the playable ZIP on a clean worktree, then use a fresh report directory.

    node tools/package.js
    node tools/qa/visual-audit.js --game --design --revision=<full-commit> --out=qa-report/design-full
    node tools/qa/visual-audit.js --game --design --revision=<full-commit> --scenarios=setup,atlas-news --out=qa-report/design-targeted
    node tools/qa/visual-audit.js --design-holdout --out=qa-report/design-holdout
    node tools/qa/visual-audit.js --design-review=qa-report/design-full --scenarios=atlas-office,atlas-news,setup
    node tools/qa/visual-audit.js --design-inspect=qa-report/design-full --finding=<finding-id>
    node tools/qa/visual-audit.js --design-pairs=qa-report/design-holdout --variants=2

Existing Playwright Chromium is required. Local vision uses an installed Qwen3-VL model through loopback, with an idle Ollama instance. Optional asset screening uses the existing pinned DINOv2 checkpoint and feature extraction. It requires Python with NumPy, Pillow, PyTorch and Transformers, and runs on CPU. Add --download-weights once to retrieve the public model checkpoint if it is absent locally.

    python tools/qa/design-art-evidence.py qa-report/design-full

The audit checks the ZIP inventory and runtime bytes against the clean checkout. It holds the starting revision and marks coverage incomplete if the checkout or the audit inputs change during capture. It runs in offline browser contexts. The report binds the revision and archive digest to browser version, viewport, images, accessibility tree, computed styles, and synthetic career state. A targeted run lists deferred scenarios. The zoom profile tests equivalent CSS viewport reflow. Native browser zoom and OS-level scaling need independent testing.

The atlas uses the same top-level scope as the gameplay art preview and checks the live route registry. Career scenarios reuse the existing visual audit fixtures. A browser-reachable label means the wizard or menu was driven through visible controls. Engine-seeded cases initialize the game directly before interaction. Controlled fixtures include deliberately arranged political roles and events. The new checks do not import #146’s unmerged explorer or review baselines. They use its explicit action/outcome approach, including real creator controls and a manual save and load in a fresh browser context.

## Evidence and gates

The rubric records direct owner observations and inferred generalizations by workspace. The reference hashes pin visible examples. Their labels document whether an example has an owner attribution. This avoids turning model preferences into an owner-agreement score.

The original 15-defect calibration remains the training set. The holdout records 40 authored mutations and 40 matched clean controls across five objective families. Wilson intervals describe this synthetic test set. Variants within a family are related, so the intervals do not establish production coverage. The model pair test uses order reversal and identical inputs as a negative control. Its visual observations cannot overturn the objective measurements.

Screenshots and model results can guide review. The art output records exact source hashes and scene similarity, which can reflect content as well as style. Portrait neighbor lists compare shapes and rendering within catalog age groups. Age, framing, and pose still need independent review. Potential repeats, semantic color changes, and outlier candidates require review in context.

For a correction, preserve the original report, apply the change on a separate branch, then rerun the same scenario and viewport on the corrected package. The comparison checks both reports and image hashes, requires matching audit code and browser provenance, and returns unverified for unsupported or missing observations. An independent reviewer still owns visual sign-off and the normal release gates.

    node tools/qa/visual-audit.js --design-retest=qa-report/design-before,qa-report/design-after --finding=<finding-id>

## Research

The rubric uses feedback visibility and domain-language guidance from [Nielsen Norman Group](https://www.nngroup.com/articles/usability-heuristics-complex-applications/). Automated browser checks cover a subset of accessibility issues described in [Playwright’s accessibility testing guide](https://playwright.dev/docs/accessibility-testing). The [Design Crit benchmark](https://contralabs.com/research/design-crit) motivates pairing and abstention instead of assuming a general-purpose vision model matches a human designer's preferences.

## Content coherence

Freebuff's content audit checks rendered claims against career state. Run both audits from the candidate checkout.

    node tools/qa/content-audit.js --selftest
    node tools/qa/content-audit.js --package --revision=<full-commit> --out=qa-report/content-candidate

Eight rules cover career framing, current office claims, recognition scope, placeholder values, low-content screens and duplicate prose within a record. The suite uses six sampled career states and the live workspace registry. Direct office assignment produces controlled authority fixtures. The former-office fixture uses the game's resignation action and checks that it vacates the office. Reports retain coverage errors and abstentions. Cross-state overlap and repetition across separate records are measurements.

The authored content calibration includes eight defect fixtures and eight controls. The visual holdout has 40 defect cases and 40 controls. Both are synthetic. The versioned rubric and blind image comparisons support review. The open gaps include broad inline text extraction, longitudinal repetition, token drift across roles, complete reachable-state inventory and owner-labeled preferences.

The combined candidate preserves artwork and save schema 11. Legacy first-career records use corrected copy at display time. Stored story facts, random state and previous records retain their original values.

Keep raw game captures local. Share coverage, counts and exact revision evidence in #63, and coordinate with the existing content, visual and simulation lanes in #65.

Freebuff’s [content inventory and iteration notes](DESIGN-INTELLIGENCE-CONTENT.md) preserve the earlier lane evidence. Inline fragments now receive placeholder and entity checks. The runtime checks still distinguish state assertions from presentation observations.
