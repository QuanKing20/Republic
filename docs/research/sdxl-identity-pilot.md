# SDXL identity pilot (Dec 6, 2026)
Scope: prototype, not shipped assets. Use already verified SDXL Base 1.0 checkpoint and existing ComfyUI FP16 automatic attention; preserve all earlier originals and catalog IDs. Baseline report: 12/12 generated, 6/6 same-precision auto/preferred hashes identical; three matched subjects scored equally in preliminary contact-sheet review. No global backend override.

## Experiment
Three fictional identities, age 57 anchor, direct anchor-based img2img ages 28/42/72/85, paired denoise 0.35 vs 0.55; same prompt and seed in each pair. 27 images total. Load model once; encode anchor once per identity. Hold sampler, CFG, resolution, model hash and runtime fixed. No sequential drift, no custom nodes, no automatic downloads or library writes. Preserve per-image provenance, timing, memory, pixel clipping diagnostics. Blinded A/B sheet at shipping display size and full-size PNGs for inspection.

Acceptance: inspect each age for facial continuity, age plausibility, eyes/head position, no broken anatomy or hands, background/clothing separation, coherent painted style. Compare A/B per age independently; no blanket strength winner from three identities. Require a second reviewer and full-size checks before library publication. Pixel metrics only flag anomalies; they cannot prove identity. Exact duplicate images across different stages or identities require review. No automatic release. Existing five-age library should be reviewed, not regenerated en masse.

## Next methods
- IP-Adapter Plus Face SDXL (CLIP vision, not FaceID) as stronger reference conditioning, compare strength and age responsiveness against pilot. Verify exact weights and encoder license, hashes and VRAM before installing. Official: https://huggingface.co/docs/diffusers/using-diffusers/ip_adapter ; https://github.com/tencent-ailab/IP-Adapter . Apache project code does not independently certify all weight licenses.
- InsightFace-based variants require separate model license review for commercial use: https://github.com/deepinsight/insightface .
- MediaPipe face landmarker for geometry only; calibrate against manually reviewed painted faces across skin tones and age stages; reject automatic identity or demographic inferences. https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker .
- Local Qwen3-VL review on separate GPU turn, rubric and agreement measured, never replace human art review. Avoid simultaneous GPU model loads.
- SDXL license: https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0 . Image-to-image: https://huggingface.co/docs/diffusers/using-diffusers/img2img .
- Batch scheduling: preserve candidate manifests, one process/model load, unique stable asset IDs, content hashes and separate staging; compare usable images/minute rather than raw throughput. Add new identities only after preview and release checks.
