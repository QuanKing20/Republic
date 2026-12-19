# Technology advancement research — Dec 19, 2026

Research / evidence only, separate from CH92 portrait remediation and CH90 legal UI career coverage. Exact CH91 #378 base head 9fcd3bddc865e03ead2d189c9816f921de080373, archive SHA256 f00cde7906c24d0929bd3f50ddd6188b319dd38fd6274fabab4e94842f57a4be; independently verified hash and all 757 manifest members. No runtime edits, source art changes, paid API, production merge or owner data.

## Existing capabilities, not proposed as novel

- tools/qa/visual/{core,collect,vision}.js: numeric accessibility/geometry checks, calibrated negative controls, targeted vision judgments. tools/qa/gui/visual-style-gate.js: local Ollama calibrated style gates.
- tools/fuzz.js: seeded random legal-ish VM interactions (some ranks forced for executive branch coverage); tools/dev/replay-minimize.js: delta debugging; tools/dev/mutations.js: targeted integrity mutation tests. CH81 and CH90 specifically exercise real controls.
- tools/portraits_ai/gen.py: SD1.5 + LCM, four-step text to image and img2img. Existing art factory catalog audit handles 25x12 identities/5 stages; verify actual availability and owner approval before generating more. Older Blender/MakeHuman approach was explicitly rejected in docs/research/portrait-pipeline.md.
- docs/research/storage-cross-tab-conflicts.md: existing proposed revision-CAS in one IndexedDB transaction; do not duplicate. CH88's separate current preview stale confirmation guard is not atomic by itself.
- CH91 extract includes 45 CSS files (~880 kB total) and 99 JS files (~2.26 MB total), including opt-in comparison assets; this count is not a measured runtime bottleneck and not a reason to rewrite.
- CH92 #377 proves the actual owner-reported mixed painted/procedural portrait defect; strict coverage fails. New catalog v2 improves Ohio coverage but remains short. This pilot tests exact CH91 only, not CH92.

## Measured diagnostic: portrait supply vs allocator

Disposable fresh fixtures, actual game's compatibility predicate, roster and assignments. Six cases: OH 7/19/43, TX 7, CA 19, NH 43. No real career or persistent owner data. Held player and painted non-chamber prominent faces fixed; maximum-cardinality matching (augmenting paths) with a matching/vertex-cover cardinality certificate. Also calculate an optimistic player-only-reserved bound and world-roster bound. No changes to G/R in inspection; no face assignments written, no artwork changed. Three matching control cases, zero browser page errors, zero incompatible existing chamber mappings observed.

| State / seed | NPC rows | Painted now | Best preserving prominent + player | Missing even at best | Optimistic player-only |
|--|--:|--:|--:|--:|--:|
| OH 7 |98|75|75|23|94|
| OH 19|98|75|75|23|95|
| OH 43|98|71|74|24|97|
| TX 7|149|75|75|74|99|
| CA 19|79|70|70|9|79|
| NH 43|399|75|75|324|99|

Across all six, observed 441, fixed-prominent maximum 444. This is an upper bound under existing compatibility, not a promised art quality score and not a proposal to reassign established saves. Player-only maximum is an unrealistic bound that would steal portraits from important officials. With existing catalog of 100 identities, 99 available after player reserve; world roster (current pid75Roster definition) ranges 735–1039 across fixtures. Full-world capacity remains at most 99 NPCs. One optimal unmatched-profile histogram is diagnostic, not the unique minimum artwork recipe. A new identity can be used once per career; the same catalog supports multiple independent careers. Art supply, not a new matching engine, is the urgent bottleneck.

Reproduce: extract exact original archive, use existing Playwright and Chromium, execute:
    node tools/qa/tech-pilot/portrait-capacity.cjs "$ENTRY" receipt.json Republic-CH91-Office-Save-Safety-Comparison.zip
The script validates the archive and extracted manifest. Full pairs/receipt preserved locally; compact evidence retains profile histogram, cardinality certificate sizes, fixture metadata and exact hash. Re-run to reproduce pairs; no production gate changed.

## Proposed technology roadmap (no additional spending)

1. **Demand-driven art production**. Audit existing 300-identity source catalog (actual approved availability unknown). Freeze owner's approved style references; make coverage forecast across all states, offices, time and aging stages. Model exact compatibility and priority, choose next art batch by marginal coverage improvement across panel rather than blindly generate art. Benchmark existing SD1.5 LCM against Z-Image-Turbo, FLUX.2 klein 4B using ComfyUI local API; game ships only static art. Small 12-fictional-identity acceptance panel first, five stages per identity; measure seconds/image, peak VRAM/RAM, valid/approved identities, identity continuity, style/crop, perceptual similarity, byte hashes, true loaded coverage and no fallback. Keep DINO/vision as calibrated flags, not approval. Inspect license for every weight/node/asset; use Apache 2.0 model variants where practical. FLUX.2 klein 4B official ~13GB VRAM, laptop 8GB: offload/quantize feasibility is unverified; no hardware upgrade, paid endpoints or model distribution. If 12 fail on art quality, do not scale. Preserve recorded faces and prior art.
2. **Coverage-guided playtesting**. Existing seeded driver and replay minimization are foundations. Use behavior-grid / quality-diversity search with cells e.g. office held, campaign stage, legal outcomes, committee/coalition dynamics, defeat/recovery, save boundary. Track novelty, reuse legal prefixes/checkpoints, compare against fixed-policy baseline with same browser-minutes budget. Separate training/search seeds and held-out acceptance panel. VM tests may explore fixtures but cannot count as genuine UI office progression. Use fast-check model commands and shrinking selectively for save/archive sequences; scheduler race tests are adapter probes, not real-browser cross-tab proof. Targets: 2x distinct reachable cells per minute vs fixed driver (proposal), reproducible minimal traces, equal-seed replay, no hidden forced promotions. CH90 completed independently before extending driver. No ML GPU or paid calls needed.
3. **Cohesive desktop component contracts**. Build on existing comparison gallery and deterministic QA, not a framework migration. One approved Chamber-led design language (tokens for contrast, typography, spacing, portrait sizes, data displays; CSS cascade layers tested in isolated pilot; container queries for panel width). Exercise complex states in component gallery (Storybook concept or existing local runner), real screenshots against exact approved references, not arbitrary baseline acceptance. Fixed matrix of 15 screens x 4 desktop sizes x meaningful office/content states; fail missing evidence or invalid empty receipt, fail actual decoded mixed portraits, blocked actions and layout defects. Interactive local gallery and pinned review. Use existing Playwright, axe, CSS; Storybook optional and no paid visual service. Test visual state with all assets, no gameplay mutations. Targets: zero critical failures, 100% required case inventory, stable screenshot output and owner approval.
4. **Causal simulation / data calibration lab**. Use existing deterministic rules and trace facilities. Pin open ACS/BEA/BLS state data at a scenario date incl units, vintage, errors; keep offline and synthetic political characters. Compare simulated distributions against plausible baseline intervals, never equate historical correlation to policy causation. Add development-only paired-seed counterfactual harness (same initial snapshot, controlled alternate lawful decisions, independently keyed RNG, check no hidden future leakage). A player-facing budget/law scenario range is possible later using a separate forecast seed/process; must not reveal exact live future. Calibrate campaigns, jobs/revenue, housing, tradeoffs and policy lag. Holdout states/seeds; no intentional change to existing deterministic saves. Report uncertainty; avoid hardcoding real outcomes. Target: demonstrable causal invariants and sensible distinct consequences, not a single win rate.
5. **Reliability/performance architecture**. Existing IndexedDB revision CAS research should be qualified on exact successor, not reinvented; atomic commit state+metadata, explicit export and legacy migration rehearsals, real mixed-tab conflict, abort/quota/power interruption cases (no real owner data). Web Worker experimental background simulation and asset preparation only after CPU/main-thread profiling, with exact seed/replay/save parity. Desktop 1280–2560; report p50/p95 frame and input latency, quarter latency, RAM, cold asset load and package size. Pilot threshold at least 20% p95 improvement on measured bottleneck, no parity regressions. Don't adopt WebGPU/Unity/Godot/Rust/WASM/LLM runtime merely for novelty; measured bottleneck and compatibility gate required. 

## Primary research sources

- https://docs.bfl.ai/flux_2/flux2_overview — klein 4B Apache 2.0 and ~13GB VRAM.
- https://huggingface.co/Tongyi-MAI/Z-Image-Turbo — Apache 2.0 model, 6B family; feasibility untested here.
- https://huggingface.co/black-forest-labs/FLUX.1-schnell — Apache 2.0, 12B, 1–4 steps; do not assume fits 8GB.
- https://github.com/Comfy-Org/ComfyUI/blob/master/script_examples/basic_api_example.py — local API workflow format.
- https://github.com/facebookresearch/dinov3/blob/main/LICENSE.md — Meta-specific license, not blanket Apache; vet use and redistribution.
- https://developers.google.com/optimization/assignment — assignment formulation, min cost flow; pilot dependency-free maximum cardinality.
- https://fast-check.dev/docs/guides/model-based-testing/ and https://fast-check.dev/docs/guides/race-conditions/ — commands, replay, scheduler.
- https://arxiv.org/abs/1907.04053 — quality diversity in procedural game content; proposed adaptation, not verified Republic performance.
- https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Introduction and https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_size_and_style_queries — cascade and adaptive panels.
- https://storybook.js.org/docs/writing-stories/play-function and https://playwright.dev/docs/test-snapshots — component interaction and visual baselines.
- https://www.census.gov/data/developers/data-sets/acs-5year.html, https://www.bea.gov/data/gdp/gdp-state, https://www.bls.gov/lau/lausad.htm — public economic/demographic calibration anchors.
- https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction, https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API, https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver — transaction and measured concurrency.
 
Only the read-only portrait-capacity pilot was executed this turn; all other roadmap items need bounded experiments, test receipts and independent acceptance before adoption. No extra expenditure approved.
