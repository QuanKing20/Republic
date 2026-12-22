# Independent review of the ten-portrait candidate delta

Reviewer: `/root/portrait_research`  
Date: 2026-12-22  
Frozen baseline: `1273a42582c2ce146fef4530e7f6c9be4e93ab25`

## Current result

The local preservation and evidence-binding checks pass for all ten declared portrait replacements. This is not a release or whole-artwork acceptance. Exact machine-readable bindings are in `independent-delta-audit.json` and `candidate-preservation-independent-10.json`.

| Check | Observed result |
| --- | --- |
| Inventory paths | All 1,807 preserved |
| Complete runtime paths | All 1,813 preserved |
| Changed art payloads | Exactly 10 manifest-listed portraits |
| Other inventoried payloads | 1,797 byte-identical |
| Runtime metadata changes | Inventory digests and only the current launcher inventory pin |
| Original archives | Every declared original matches baseline bytes |
| Candidate provenance | Source PNG/WebP hashes and dimensions match manifest |
| Native review evidence | All ten exported candidate hashes match their independent reviewer records |
| Comparison bindings | 140 images: 10 original repaired stages, 10 candidate stages, 120 unchanged sibling references |
| Comparison regression tests | 4 passed, 0 failed |

The unchanged runtime includes allocation/catalog/age mapping/gameplay files and historical launcher pins. The byte verifier does not decode every pixel or make artistic judgments. Five newly reviewed exports and their raw PNGs are detailed in `repair-independent-review-batch2.json`; the earlier two exports are in `native-hold-triage-001-020.json`; the remaining three final WebP native reviews are in `native-review-cast261-263-267.json`. The last three source PNGs have provenance hashes but were not visually reviewed by this agent.

## Corrections made or reported

The comparison generator previously emitted one section per repair. A future second repair of the same family could therefore place an already-repaired sibling in its Before row. The generator now groups by family, binds every changed stage to its archived original in Before and its candidate in After, and leaves only unchanged siblings sourced from runtime.

Four regression tests cover the current chronological rows, two repairs of the same family, duplicate/unknown/wrong-age declarations, and acceptance wording. The current-output test also requires saved `compare.html` to exactly equal the manifest/generator result, preventing stale comparison evidence. The comparison explicitly states that its fixed presentation size is separate from an actual-game view or automatic artistic approval.

The coordinator corrected the README's previous whole-change statement: it now separates the ten-repair active candidate from the frozen audit artifact, which makes no artwork/runtime changes.

## Qualification workflow review

The exact qualification commands were statically reviewed. They use a separate detached baseline worktree at the pinned commit, frozen-source and candidate-preservation checks before gameplay, a pinned Playwright version, Linux/Windows jobs, repeat preservation checks after gameplay, and always-upload failure artifacts. No deployment or merge is part of this workflow. This review does not claim that hosted jobs have run or passed.

The browser runner binds scenarios to actual chronological maps, including `cast261g` at 45–54. Its save coverage is ten baseline-produced save fixtures and selected state-field comparisons plus age-boundary reloads; do not describe that as universal certification of every historical save. Captured screenshots retain unreviewed artistic status until a reviewer actually examines them.

## Remaining boundaries

The full ten-candidate browser run completed with 180 age-boundary/reload cases, 90 cross-arm state comparisons, 60 dossier geometry checks, ten baseline-save fixtures and 140 screenshots, with no recorded page/HTTP errors. This reviewer independently rechecked all 140 screenshot hashes/source bindings, all ten save-fixture hashes, the runner/manifest/inventory bindings and the result counts. Post-run preservation also passes in `candidate-preservation-independent-after-game.json`. These technical checks do not grant the screenshots visual acceptance. This audit covers the runtime delta and reviewed tooling; remote GitHub head/workflow binding remains the coordinator's gate. No runtime, image, or GitHub edits were made by this reviewer.
