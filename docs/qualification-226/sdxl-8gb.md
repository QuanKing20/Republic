# SDXL qualification on the RTX 5070 Laptop GPU (8 GB)

Date: 2026-12-13. Machine: RTX 5070 Laptop GPU, 8 GB VRAM, 15.4 GB RAM, 34 GB page file, driver 617.42.
Run `8948e36b40304191bfa0e229ca71dffc` under `%LOCALAPPDATA%\RepublicQualification`.
Base `8cab1f69`; candidate environment Python 3.12.10, torch 2.13.0+cu130, diffusers 0.43.0.

## What the report showed

CUDA kernels, DINOv3 replay on all three interpreters and both Qwen3-VL checks passed. All three SDXL
modes (`primary`, `candidate`, `tiled`) returned `{"error": "timeout"}` and `compare` stayed empty. The
report was rewritten at 17:47 local after a 16:11 start, consistent with three 30-minute worker timeouts.
The workers discarded stdout and stderr, so the report could not say where the time went.

## Reproduction (same environment, same checkpoint)

`sd_xl_base_1.0.safetensors` (6.94 GB), the 14 hash-verified SDXL configuration files, 768x960, 20 steps,
CFG 6.0, five fixtures.

- Unmodified renderer: the progress bar stayed at 0/20 for more than seven minutes. `nvidia-smi` showed
  100% utilization at 33 W (not a compute-bound run), the system reported 1.5 GB of free RAM, and the
  process peak working set was 10.7 GB.
- Instrumented probe: the stall was the first denoising step, after the pipeline had been built with a
  second img2img pipeline alive and accelerate offload hooks attached.
- With the corrections below: image 1 at 15.5 s, images 2-4 at 11-12 s, image 5 (img2img) at 23.8 s;
  peak reserved 5840 MiB; the repeat fixture (same seed at positions 1 and 3) produced identical bytes.

## Root cause

1. **Model load.** `from_single_file` without `low_cpu_mem_usage` holds the 6.9 GB checkpoint plus converted
   copies, peak about 10.7 GB of RAM on a 15.4 GB laptop. The first forward then pages heavily. This is not a
   CUDA problem: the kernel checks and DINOv3 passed in the same run.
2. **Two pipelines.** `StableDiffusionXLImg2ImgPipeline.from_pipe(pipe)` shares modules with the base
   pipeline; with `enable_model_cpu_offload` hooks on those modules, the first step never completes. Building
   the img2img pipeline after the base one is released fixes it (probe: text2img 19.6 s, img2img 14.7 s).
3. **No observability.** The worker piped stdout and dropped stderr, so a stall and slow work looked the same.

## Corrections

- `tools/gpu/qualify_art.py`: `low_cpu_mem_usage=True` (with a fallback), one pipeline at a time (release the
  base pipeline, then load img2img), VAE slicing through `vae.enable_slicing()` (diffusers 0.43 API), progress
  lines for each image when `REPUBLIC_PROGRESS=1`.
- `tools/gpu/qualify.py`: `--resume <run id>`, `--only stage,stage`, `--force`; completed stages are read from
  `report.json` and never measured again; the private candidate environment is reused; per-stage logs under
  `stages/`, a `RUNNING <stage> <n> s` line every 30 seconds, per-stage timeouts (900 s for SDXL), `timings`
  and `progress` in the report, and `report.before-resume.json` before the first resume.
- `tools/gpu/qualify_worker.py`: `compare` also measures `tiled_vs_candidate`, the pair that shares one
  interpreter.
- `tools/gpu/qualify.py` evaluation: cross-runtime pixel difference is reported for human review
  (`review`), not treated as a failure; the same-runtime `repeat` and `tiled_vs_candidate` checks stay hard
  failures. A different CUDA and PyTorch build changes the sampling trajectory, so two runtimes cannot be
  expected to emit identical pixels.
- `tools/gpu/test_qualify.py`: 14 offline tests, including resume planning, partial and failed stages,
  timeout logging, the streaming-loader guard, and cross-runtime review versus failure.

## Measurements (run 8948, resumed in place)

| Mode | Interpreter | Seconds per image (1-4, then img2img) | Peak reserved MiB |
| --- | --- | --- | --- |
| primary | repository venv, torch 2.11.0+cu128 | 14.9, 12.3, 11.7, 23.7 | 5816 |
| candidate | private venv, torch 2.13.0+cu130 | 14.2, 13.0, 13.2, 22.0 | 5840 |
| tiled | private venv | 14.2, 12.9, 12.6, 23.2 | 5840 |

Stage wall time: primary 133.1 s, candidate 101.1 s, tiled 100.1 s, compare 2.0 s (336 s total, against
three 1800 s timeouts before the fix). Fifteen of fifteen stage units complete.

Quality: repeat fixtures are byte-identical inside each environment (`repeat` 0). Candidate against primary
mean absolute error is 0.20, 0.26, 0.20 and 0.04 on the four saved images: the same prompts and seeds give
different but valid portraits across the two runtimes. The candidate is 24% faster on the text2img fixtures
and needs 18-24 MiB more reserved memory (limit +512). Tiling changes no pixel (`tiled_vs_candidate` 0.0 on
all four images) and saves no memory at 768x960, so the recorded decision is "leave tiling off".

Visual review by the agent at 480x600 previews: both runtimes produce plausible painted portraits with
correct anatomy; the frames and clothing differ (cream blazer against navy blazer, tighter against wider
crop). This is a difference for the owner to judge, not an automated pass.

## Reproduce and resume

```powershell
powershell.exe -NoProfile -File .\tools\gpu\Qualify.ps1 -Resume 8948e36b40304191bfa0e229ca71dffc `
  -Checkpoint "D:\Documents\Republic\ComfyUI_windows_portable_nvidia\ComfyUI_windows_portable\ComfyUI\models\checkpoints\sd_xl_base_1.0.safetensors" `
  -Only art:primary,art:candidate,art:tiled
py -3.12 -I -B .\tools\gpu\qualify.py --analyze "$env:LOCALAPPDATA\RepublicQualification\8948e36b40304191bfa0e229ca71dffc\report.json"
```

`--analyze` exits 0 for visual review and 2 for hold. The report's `assessment.review` lists the matched
pairs to inspect; `timings` shows where the time went.

## Limits

The SDXL PNGs still need the owner's visual review and the recorded Qwen and DINO evidence is unchanged.
This does not authorise a production switch, a merge or a release, and no environment was replaced. The
ComfyUI custom-graph and sustained thermal checks remain separate acceptance work.
