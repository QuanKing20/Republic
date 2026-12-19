# TECH-ART portrait factory audit, fixed queue and offline validation

Assignment recovery: `#65` comment `7871695659` (Dec 19, 2026). This branch is
`freebuff/tech-art-factory-1219`, started from exact #380 `2f91efb16024f9f498b66dee074de2499410af63`
(PR #380 head `chatgpt/technology-advancement-pilot-1219`).

**Recovery status:** no earlier `freebuff/tech-art-factory-1219` branch,
`tools/portraits_ai/tech-art/**` or `docs/tech-art/**` work existed locally or
on GitHub when recovered. The assignment was therefore not previously started
or published here; it is started now from scratch. The prerequisite CH84 #379
repair was already hosted-green at `d27f69a67a3326e8f6946fa597ed15c4b2eb8db1`
(quick/inventory/regressions/windows/package/test success on PR #379); this
work does not repeat or modify CH84, TECH-QD, CH92 styling or CH93 gates.

Scope: `tools/portraits_ai/tech-art/**` and `docs/tech-art/**` only. No game
runtime, existing assets, saves or production branches changed. No cloud
billing, paid API, model download, install, production merge or source-image
mutation. All 300 local source identities and the 100-identity provisional
library asset set are preserved.

## 1. Existing local 300-identity / five-stage inventory

Receipt: `docs/tech-art/inventory.json` (SHA-256
`80751e9bfdd06b8de17378b913f8d2a44e4fec1a107da3fdd0bb19f33e489b0e`).
Tool: `tools/portraits_ai/tech-art/inventory_sources.py`.

**Availability vs approved coverage (distinct):**

| Measure | Identities | Stage images | State |
|---|---:|---:|---|
| Local pinned source catalog (batches 1-25) | 300 | 1,500 (5 each: 28/42/57/72/85) | available, unreviewed |
| Automated-preview-eligible subset (existing audit rule) | 100 | 500 | provisional preview only, not approval |
| Game provisional library `assets/portraits/index.js` | 100 | 500 | byte-identical to source; header says provisional / descriptor-only |
| Documented human/owner accepted | **0** | **0** | no acceptance register; manifests say "Do not merge" |

- Source roots: `D:/Documents/Republic/Portrait-Lab-Factory` (batches 01-08)
  and `D:/Documents/Republic/Portrait-Lab-Factory-V6` (batches 09-25).
  Files live under `batch-NN/framed/<id>-<age>.webp` (not `portraits/` as the
  older `audit_factory_catalog.py` assumed; this inventory locates both).
- Decode: **1,500 / 1,500** decoded with Pillow, all `WEBP`, mode `RGB`;
  1,481 are 640x800 and 19 are smaller 4:5 files (528x660 to 635x794); **0**
  decode failures and **0** aspect-ratio failures. Source bytes: 37,668,314.
- Hashes: **1,500 unique SHA-256 payloads**, **0** duplicate groups.
- Metadata/catalog: 25 manifests of 12 identities / 60 image rows each;
  300 anchors (age 42 or original age), 25 batches; model
  `stabilityai/stable-diffusion-xl-base-1.0`, adapter
  `ip-adapter-plus_sdxl_vit-h.safetensors`; factory versions present from
  batch 09 (`6`, review revision `6.1`).
- Automated flags/crops: **548 stage flags** on 198 identities (309 tight
  face/headroom, 198 two-face, 22 zero-face, 11 three-face, 1 four-face,
  7 invalid/small detection), **104 valid crop records**; 4 identities lack
  descriptor metadata. Existing eligibility rule excludes 198 flagged,
  1 uncertain-metadata, 1 known visual hold (`cast289`) -> 100 eligible.
- Provisional library: `assets/portraits/index.js` has 100 entries / 500
  images; all 100 IDs match the automated eligible set; all 500 files are
  byte-identical to source stages. Its header states: "Provisional catalog from
  pinned factory candidates; metadata reflects prompt descriptors, not visual
  verification." `docs/ch61/README.md` says owner catalog acceptance remains
  open; `docs/research/portrait-identity.md` says review material is unapproved
  as shipping assets.
- Extra local source outside the pinned 25 batches: `Portrait-Lab-Neutral-V1/batch-31`
  has 12 identities / 60 WebP (`neutral001`..`neutral012`), also unreviewed;
  preserved, excluded from the 300 count and not qualified.
- Licence/provenance: status **unverified**. Manifests contain no licence
  file; `docs/research/portrait-identity.md` says SDXL base and IP-Adapter
  licences must be read from model cards before any asset ships; generated
  synthetic faces, real-person resemblance and final curation are unverified.
  No candidate in this evidence set is marked accepted.

## 2. Local ComfyUI endpoint and GPU preflight (benchmark blocker)

Receipt: `docs/tech-art/environment-preflight.json` (SHA-256
`9603abb475ed6858191d7ca95c1301ae66936a87c0f46e09fd10ba3eeeeab107`).
Tool: `tools/portraits_ai/tech-art/preflight.py` (read-only).

- Endpoint `http://127.0.0.1:8188`: `/system_stats`, `/queue` and `/object_info`
  all fail with TCP connection refused (`WinError 10061`); ports 8188 and 8189
  both fail `Test-NetConnection`. A stale Python process exists: PID 31024,
  command line `.\python_embeded\python.exe -s ComfyUI\main.py --windows-standalone-build`,
  working set only 2,039,808 bytes (started Dec 13, 2026). It was **not**
  killed or restarted.
- GPU: NVIDIA GeForce RTX 5070 Laptop GPU, driver 617.42, **8,151 MiB total
  VRAM**, 5,822 MiB free / 2,070 MiB used at probe, 63 C, 5% utilization.
  System memory: 15.43 GiB total, 4.57 GiB available. Disk: 914 GiB free on D:.
- Existing local weights: SDXL base 6,938,078,334 bytes; FLUX.2 klein 4B and
  base 4B 7,751,105,712 bytes each; Qwen text encoders 3.6G/7.5G; FLUX2 VAE
  321M; IP-Adapter 809M. HF cache has SD1.5 UNET 3.3G and LCM-LoRA 129M
  symlinks verified present.
- Python: system Python has no torch/diffusers/Pillow; the existing embedded
  ComfyUI Python (3.13.14) has torch 2.14.1+cu130 with CUDA true, Pillow,
  transformers, cv2, numpy, requests, comfy, but **diffusers = false**.
- **Inference possible now: false.** Exact blockers:
  1. `comfy_endpoint_unreachable` -- local server not accepting connections;
  2. `baseline_runtime_unavailable` -- SD1.5/LCM weights exist but diffusers is
     absent in both Python environments and the endpoint is dead; no install/
     download permitted;
  3. `flux2_klein_4b_vram_incompatible_unverified` -- existing research records
     ~13 GB VRAM requirement vs 8.15 GB laptop total (5.82 GB free); not loaded
     to avoid OOM/lockup; compatibility/quantization unverified;
  4. `z_image_turbo_not_present` -- no local weights, not downloaded.
- Consequently **no speed, peak VRAM/RAM or identity-quality benchmark was
  measured**. No model was loaded, no cloud endpoint/paid API used, no weights
  downloaded or installed, no process changed. Measurement fields are `null`
  rather than fabricated.

## 3. Fixed 12 fictional identities x 5 aging stages (offline queue)

Receipt: `docs/tech-art/queue-plan.json` (SHA-256
`951d86cf6d3af04fdc417d06c69d4121677c7119420e9a68ea45af672f7163c6`).
Tool: `tools/portraits_ai/tech-art/queue_plan.py`.

- Fixed panel: **12 new fictional IDs** `taf001`..`taf012` (not in existing
  library), each with **5 stages** at 28/42/57/72/85 (60 jobs per arm). The
  42 anchor uses text-to-image; other stages use img2img from the 42 anchor
  with fixed strengths (28: 0.52, 57: 0.64, 72/85: 0.72), matching the local
  factory pattern. Prompts/negative prompts/seeds are deterministic; seed =
  `190000 + index*1000 + age`.
- Demand crosswalk from TECH-PILOT #380
  (`docs/research/technology-portrait-capacity-1219.json`, SHA-256
  `b7fa777be0641e6401c666cac907061d864ef5e22e2e100c4ef2e0a7cf2f872c`): six fresh fixture cases, 441
  painted now vs **444** maximum preserving prominent/player, 477 missing even
  at best, 563 optimistic player-only; world rosters 735-1,039 with at most 99
  painted NPCs and 636-940 gaps. The 12 profiles target the highest summed
  unmatched profile counts (e.g. woman/skin 2 = 95, man/skin 3 = 81,
  man/skin 2 = 70, woman/skin 3 = 54, ...). The unmatched-profile histogram is
  one optimum, not a unique recipe.
- Coverage forecast: even if all 12 are accepted, library identities rise
  from 100 to at most 112 (+12, +12%); at most 12 extra distinct NPCs per
  career. This cannot close the 74 missing TX or 324 missing NH gaps. Pilot
  only; do not scale before human quality/style acceptance.
- Arms in the plan: `sd15_lcm_baseline` (blocked: endpoint/diffusers),
  `flux2_klein_4b` (incompatible/unverified 8 GB VRAM),
  `z_image_turbo` (not present, not downloaded). Measurements are `null`.
- No generated image exists from this queue; no generated art is accepted.
  Existing assets are unchanged.

## 4. Offline validation harness

Receipt: `docs/tech-art/validation-harness.json` (SHA-256
`a15f86f61671b3a47e293ef9af47b60c5998f2e77be0b4d70beea4a900443547`).
Tool: `tools/portraits_ai/tech-art/validate_panel.py`.

- Positive case: first 12 automated-preview-eligible existing source samples
  (`unique05`, `new22`, `new09`, `new23`, `cast025`, `cast028`, `cast031`,
  `cast032`, `cast041`, `cast046`, `cast047`, `cast049`) -- **12 identities /
  60 decoded images**, 0 hard failures, 0 continuity review flags, valid crop
  records counted but not treated as defects.
- Checks: identity/stage set, decode/format, minimum dimensions, 4:5 aspect,
  duplicate payload SHA-256, manifest flags, malformed crop records, metadata
  completeness, and an advisory normalized-thumbnail cosine continuity check
  (thresholds min pair 0.55, mean 0.65 on these samples; cross-identity swap
  is flagged). It is **not** identity verification or approval.
- Five negative controls on temporary copies/in-memory records, source never
  modified: `missing_stage` (detected `missing_stage_file`), `duplicate_payload`
  (detected `duplicate_payload`), `wrong_aspect_dimension` (detected
  `aspect_ratio`), `flagged_or_invalid_crop_asset` (detected `flagged_asset` +
  `invalid_crop_record`), `identity_swap` (detected `duplicate_payload` and
  continuity review flag). All 5 detected; positive OK.

## 5. Actual style-reference suitability

Receipt: `docs/tech-art/style-reference-review.json` (SHA-256
`89d45290a414d621ccb60915bb1906259ccff42359f19783389b72ebf0f08c04`).
Candidate copies (review-only, not runtime assets) are in
`docs/tech-art/style-references/`:

- `style-swatch.jpg` (384x384, `f3b11f4f...`) from `origin/art-review/local-gpu:review-v3`.
  **Unsuitable as the sole style reference**: it is only four colour/texture
  swatches, with no face, pose, lighting or crop.
- `new-cast-1.jpg` (1000x760, `cd79cf8c...`) from `review-v4/new-cast-1.jpg`.
  **Best available candidate**: six painted portraits with warm textured
  backgrounds, visible brushwork, varied ages/wardrobes/poses and clear faces.
  Still unreviewed, not owner-approved.
- `batch-01-cast-01.jpg` (1250x1050, `dbc15695...`) and
  `batch-09-cast-01.jpg` (1250x1050, `a4ec6229...`) are existing factory
  contact sheets copied as review context (not accepted art). Batch 01
  (warm muted backdrop, strong five-stage aging) is closer to the review-v4
  candidate; batch 09 (flat neutral grey studio backdrop, smoother rendering)
  is less close.
- **No owner-approved style reference was found.** Freeze a named owner-approved
  reference set before scaling. Visual observations here are the agent's, not
  owner or named human approval.

## Limits and next steps

- This evidence does **not** claim GPU inference, speed, VRAM/RAM measurements,
  identity consistency approval, real-person non-resemblance or art acceptance.
- To run the benchmark when allowed: restore/start an available local ComfyUI
  endpoint, confirm a free compatible model baseline (or approve a compatible
  local setup) and owner-approved style reference images; then execute the
  fixed queue and run `validate_panel.py` plus named human review. Do not
  download/install/spend without separate authorization.
- Reproduce commands are in `tools/portraits_ai/tech-art/README.md`.
- Receipts for all scoped files: `docs/tech-art/receipts.json` (self-excluded).
