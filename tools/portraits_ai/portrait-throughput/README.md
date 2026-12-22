# Portrait throughput benchmark harness

Reproducible local benchmark for one versus two queued portrait stages on the
existing RTX 5070 ComfyUI installation. No runtime, asset, model or catalog edits;
no downloads, paid services or merge. Test work directories and ComfyUI
input/output/temp/user directories are disposable and live outside the repository.

## Fixed model and quality settings

The benchmark uses the existing local portrait factory queue verbatim for
`studio0015` (seven age stages `a`-`g`). Source:
`tools/combined/portrait-factory/queue.json` at commit
`8881b2b422ac5c954bcfdc38bbce61033d179817` (branch
`freebuff/portrait-factory-ch120`), source SHA-256
`24be5efcd8a67e461ac5583386456363aab92fb176ccfcf625840ae54f534963`.
`queue.json` in this directory contains the four first identities (28 jobs); the
benchmark matrix runs `--only studio0015` (seven stages) per arm. Prompts, seeds,
stage weights, denoise values, resolutions and model settings are unchanged:

- checkpoint `sd_xl_base_1.0.safetensors`
- CLIP vision `CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors`
- IP-Adapter `ip-adapter_sdxl_vit-h.safetensors`
- SDXL 28 steps, CFG 6.5, `dpmpp_2m` / `karras`, 640x800
- WebP quality 90, method 6
- automated acceptance gate mirrors the factory verifier: WebP VP8/VP8L,
  640x800 decode, colorfulness proxy >= 8, input signature and SHA-256 receipts.

## Files

- `pipeline.py`: ComfyUI HTTP client, fixed graph builder, acceptance gate,
  resumable dependency-aware scheduler, pending-submission journal, VRAM sampler.
- `benchmark.py`: run or resume one arm/work directory.
- `matrix.py`: run 1-queue then 2-queue arms with a stop guard on failures or
  memory pressure.
- `recovery.py`: interrupted server job, killed-producer recovery, and selective
  stage retry tests on disposable copies.
- `report.py`: builds `summary.json`, `environment.json` and the accepted-stage
  contact sheet from the arm and recovery JSON files.
- `queue.json`: fixed queue subset and model settings metadata.

## ComfyUI launch (disposable instance)

The existing installation is
`D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable`.
An unrelated stale process holds port 8188/database, so this benchmark starts the
same installation on port 8191 with its own disposable input/output/temp/user
directories and assets/database disabled; the stale process was not touched.

```bash
PORTABLE="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable"
WORK="D:/Documents/Republic/Portrait-Throughput-1222"
mkdir -p "$WORK/comfy/input" "$WORK/comfy/output" "$WORK/comfy/temp" "$WORK/comfy/user"
cd "$PORTABLE"
"$PORTABLE/python_embeded/python.exe" -s ComfyUI/main.py \
  --windows-standalone-build --port 8191 --disable-assets \
  --disable-nvml-pressure --reserve-vram 0 --vram-headroom 0 --cpu-vae \
  --input-directory "$WORK/comfy/input" --output-directory "$WORK/comfy/output" \
  --temp-directory "$WORK/comfy/temp" --user-directory "$WORK/comfy/user"
```

The flags only adjust VRAM management/launch; model, prompts, steps, CFG,
sampler and output quality are unchanged. Peak VRAM is sampled with
`nvidia-smi` every 0.5 s. The Windows WDDM driver occasionally returns garbage
`memory.used` counters during oversubscription; invalid samples (`used > total`)
are recorded separately and excluded from peak calculations.

## Reproduce

Use the existing ComfyUI embedded Python (Pillow is installed there):

```bash
PY="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
REPO="D:/Documents/Republic/Republic-worktrees/freebuff-portrait-throughput-1222"
WORK="D:/Documents/Republic/Portrait-Throughput-1222"
cd "$REPO"

# 1. No-GPU self-test of the crop/encode acceptance gate
"$PY" tools/portraits_ai/portrait-throughput/benchmark.py run \
  --queue tools/portraits_ai/portrait-throughput/queue.json \
  --work "$WORK/self-test" --queue-depth 1 --port 8191 --self-test

# 2. One warm-up stage so both arms measure steady-state queued throughput
"$PY" tools/portraits_ai/portrait-throughput/benchmark.py run \
  --queue tools/portraits_ai/portrait-throughput/queue.json \
  --work "$WORK/warmup" --queue-depth 1 --port 8191 \
  --only studio0015 --stages a

# 3. One versus two queued jobs (fresh disposable work directory per arm)
"$PY" tools/portraits_ai/portrait-throughput/matrix.py \
  --queue tools/portraits_ai/portrait-throughput/queue.json \
  --base-work "$WORK/matrix" --only studio0015 --port 8191 \
  --result-dir docs/research/portrait-throughput-1222

# 4. Interrupted-job recovery and selective stage retries (requires idle server)
"$PY" tools/portraits_ai/portrait-throughput/recovery.py \
  --queue tools/portraits_ai/portrait-throughput/queue.json \
  --base-work "$WORK/recovery" \
  --source-arm "$WORK/matrix/arm-1q" \
  --port 8191 \
  --result docs/research/portrait-throughput-1222/recovery.json
```

Queued requests are submitted to one ComfyUI server. ComfyUI 0.47.0 executes one
prompt at a time, so the 2-queue arm is queue depth two (two prompts waiting or
running), not two GPU workers. The matrix guard stops before the next arm if an
arm has failed renders or memory pressure; after 2-queue it would also stop if
peak VRAM rose by more than 256 MiB or failures increased, and no higher
concurrency is tried.

## Resume and selective retry

`benchmark.py run` is resumable: each accepted stage has an input signature,
receipt format and SHA-256 of raw PNG and WebP. Re-running the same work
directory skips valid stages, regenerates missing/corrupt/failed stages only, and
recovers a completed ComfyUI output from `pending.json` after a killed producer
without submitting a duplicate prompt. Use `--only ID` and `--stages a b` to
retry selected stages.
