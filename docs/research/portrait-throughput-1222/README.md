# Portrait throughput benchmark: one versus two queued stages (CH1222)

Local benchmark on the existing RTX 5070 Laptop ComfyUI installation. It measures
one queued job (`1q`) against two queued jobs (`2q`) on the same single ComfyUI
server, using the existing portrait factory model and quality settings.

- Base commit: `47aacf0597db2f8d3cc1b215768dda5316eb818a` (exact)
- Branch: `freebuff/portrait-throughput-1222`
- Workload: `studio0015`, stages `a`-`g` (7 stages per arm); the fixed queue subset
  in `tools/portraits_ai/portrait-throughput/queue.json` contains 28 jobs for
  4 identities, copied from `tools/combined/portrait-factory/queue.json`
  (commit `8881b2b422ac5c954bcfdc38bbce61033d179817`).
- No runtime, model, catalog, asset or quality-setting edits; no new spending;
  no merge. All work directories and ComfyUI I/O dirs were disposable copies
  under `D:/Documents/Republic/Portrait-Throughput-1222` outside the repo.

## Fixed settings

SDXL base `sd_xl_base_1.0.safetensors`, CLIP vision ViT-H
`CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors`, IP-Adapter
`ip-adapter_sdxl_vit-h.safetensors`; 28 steps, CFG 6.5, `dpmpp_2m`/`karras`,
640x800, WebP q90/m6. Prompts, seeds, denoise and IP-Adapter weights are
verbatim from the portrait factory queue. Acceptance gate: WebP VP8/VP8L,
640x800 decode, colorfulness >= 8, input signature and SHA-256 receipts.

Environment: NVIDIA GeForce RTX 5070 Laptop GPU, 8151 MiB VRAM, driver 617.42;
ComfyUI 0.47.0, comfy-aimdo 0.6.0, PyTorch 2.14.1+cu130, embedded Python 3.13.14.
The disposable server ran on port 8191 with its own input/output/temp/user
directories and `--disable-assets --disable-nvml-pressure --reserve-vram 0
--vram-headroom 0 --cpu-vae` (see `environment.json` and
`tools/portraits_ai/portrait-throughput/README.md`). An unrelated stale process
on 8188 was not touched.

Important: "two queued jobs" means ComfyUI queue depth 2 in one process. ComfyUI
0.47.0 executes one prompt at a time, so this tests queued depth, not two
parallel GPU workers.

## Matrix results

Each arm used a fresh disposable work directory. `accepted/hr` is accepted
stages divided by wall time (7 stages per arm). Failure count is failed renders
in that arm; peak VRAM is the maximum valid `nvidia-smi` sample at 0.5 s
interval. Baseline VRAM is the first sample of the arm (desktop background
usage varied a lot between runs).

| Arm | Queue depth | Accepted / failed | Wall (s) | Exec mean (s) | Exec median (s) | Queue wait mean (s) | Accepted/hr | Peak VRAM (MiB) | Baseline VRAM (MiB) | Min free (MiB) | Peak % | Memory pressure |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `1q` | 1 | 7 / 0 | 439.214 | 61.966 | 67.109 | 0.759 | 57.38 | 7846 | 4618 | 305 | 96.26 | false |
| `2q` | 2 | 7 / 0 | 327.826 | 46.261 | 36.733 | 36.300 | 76.87 | 7885 | 2460 | 266 | 96.74 | false |
| `1q-recheck` | 1 | 7 / 0 | 512.370 | 72.466 | 78.027 | 0.709 | 49.18 | 7606 | 7229 | 545 | 93.31 | false |
| `2q-recheck` | 2 | 7 / 0 | 530.368 | 75.195 | 74.206 | 66.026 | 47.51 | 7879 | 6258 | 272 | 96.66 | false |

The first pair shows `2q` at 76.87 accepted/hr versus 57.38 for `1q`, but that
pair is confounded: the `2q` arm started with only 2460 MiB background VRAM
(5432 MiB free), while `1q` started at 4618 MiB used. The recheck pair ran
back-to-back in the higher-background state: `1q` 49.18/hr versus `2q`
47.51/hr (about 3% lower), with `2q` adding 66.0 s mean queue wait and about
273 MiB more peak VRAM. Across all four arms, peak VRAM stayed near the 8151 MiB
device limit (7606-7885 MiB), and no arm raised the memory-pressure flag or had
a failed render. The outputs of all 7 stages were byte-identical across all four
arms (same SHA-256 for each stage; see `summary.json`).

Interpretation: queue depth 2 gives no GPU concurrency because ComfyUI
serializes prompts. It adds queue wait and keeps the same GPU memory ceiling.
The like-for-like rechecks do not show a throughput gain from queue depth 2.
The first-pair difference tracks background VRAM headroom and run order, not
queue depth. Do not raise concurrency further: both `2q` runs sat at 96-97%
VRAM use with only 266-272 MiB free at the peak.

nvidia-smi on this Windows WDDM setup occasionally returns impossible `used`
counters during oversubscription (for example `17592181858407 MiB`). Those
samples are recorded as invalid and excluded from peak calculations: 6, 11, 3
and 10 invalid samples in the four arms. The raw samples remain in each arm's
`vram-samples.jsonl` in the disposable work directory; the arm JSONs record the
invalid count and examples.

Scheduler note: `blocked` in the arm JSONs was post-filtered to unresolved jobs
(0 in every completed arm) because an earlier scheduler logging path appended
transient blocked entries for stages that were later accepted. The fix is now
in `pipeline.py`; required timing, VRAM, failure and throughput metrics are
unchanged.

## Recovery and selective retry results

All three recovery tests passed (`recovery.json` -> `all_pass: true`), run on
disposable copies with the same server after the matrix finished.

- **Test A: interrupted running job.** Stage `a` was accepted, then stage `d` was
  interrupted through `POST /interrupt` while running. ComfyUI history ended
  with `status_str: error` and `execution_interrupted` at `KSampler`; the
  producer recorded 1 failed render (`execution_interrupted`), produced no
  `studio0015d.webp`, and cleared the pending entry. Resuming with
  `--stages a d` skipped `a` (SHA-256 and mtime unchanged), regenerated `d`
  (1 accepted, 0 failed, wall 58.881 s), and produced a valid accepted WebP.
- **Test B: producer killed while ComfyUI keeps running.** The producer wrote
  `pending.json` for `studio0016a.webp` and was killed (non-zero exit) before the
  job finished; no output or receipt existed yet. ComfyUI completed the orphaned
  prompt. Resuming recovered the output from the pending journal (1 accepted,
  0 failed, `recovered_from_pending: true`), did not submit a duplicate prompt
  (history prompt count stayed 38 before and after), and wrote a valid output
  and receipt.
- **Test C: selective stage retries.** On a copy of the `1q` arm's outputs:
  corrupting `studio0015b.webp` and running `--stages b` regenerated only `b`
  (1 accepted, 0 failed, wall 73.99 s; 6 other outputs byte/mtime unchanged;
  regenerated `b` byte-identical to baseline). Deleting `studio0015d.webp` and
  running `--stages d` regenerated only `d` (1 accepted, 0 failed, wall
  61.457 s; 6 others unchanged; byte-identical to baseline). Repeating
  `--stages b` with valid outputs skipped it (0 accepted, 1 skipped, 0 failed,
  all outputs unchanged, no GPU call).

## Files

- `arm-1q.json`, `arm-2q.json`, `arm-1q-recheck.json`, `arm-2q-recheck.json`:
  per-arm receipts, timings, VRAM summary, events and hashes.
- `matrix.json`: matrix guard and arm summaries.
- `summary.json`: aggregated metrics, cross-arm hash equality and recovery summary.
- `environment.json`: GPU/driver, versions, fixed settings, model file metadata
  and server launch command.
- `recovery.json`: all recovery/retry test details.
- `accepted-stages.jpg`: contact sheet of the seven accepted `studio0015` stages
  from the `1q` arm (`a`-`g`, chronological dependency order).
- `logs/`: matrix, recheck, recovery stdout and cleaned ComfyUI server log;
  individual recovery command logs are in `logs/recovery/`.

## Reproduce

From the branch worktree, with the disposable server started as in
`tools/portraits_ai/portrait-throughput/README.md`:

```bash
PY="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
REPO="D:/Documents/Republic/Republic-worktrees/freebuff-portrait-throughput-1222"
WORK="D:/Documents/Republic/Portrait-Throughput-1222"
cd "$REPO"

# No-GPU gate self-test
"$PY" tools/portraits_ai/portrait-throughput/benchmark.py run \
  --queue tools/portraits_ai/portrait-throughput/queue.json \
  --work "$WORK/self-test" --queue-depth 1 --port 8191 --self-test

# Primary matrix: 1-queue then 2-queue
"$PY" tools/portraits_ai/portrait-throughput/matrix.py \
  --queue tools/portraits_ai/portrait-throughput/queue.json \
  --base-work "$WORK/matrix" --only studio0015 --port 8191 \
  --result-dir docs/research/portrait-throughput-1222

# Supplementary like-for-like rechecks (fresh work directories)
"$PY" tools/portraits_ai/portrait-throughput/benchmark.py run \
  --queue tools/portraits_ai/portrait-throughput/queue.json \
  --work "$WORK/matrix/arm-1q-recheck" --queue-depth 1 --port 8191 \
  --only studio0015 --result docs/research/portrait-throughput-1222/arm-1q-recheck.json
"$PY" tools/portraits_ai/portrait-throughput/benchmark.py run \
  --queue tools/portraits_ai/portrait-throughput/queue.json \
  --work "$WORK/matrix/arm-2q-recheck" --queue-depth 2 --port 8191 \
  --only studio0015 --result docs/research/portrait-throughput-1222/arm-2q-recheck.json

# Recovery and selective retry tests, then the combined report
"$PY" tools/portraits_ai/portrait-throughput/recovery.py \
  --queue tools/portraits_ai/portrait-throughput/queue.json \
  --base-work "$WORK/recovery" \
  --source-arm "$WORK/matrix/arm-1q" --port 8191 \
  --result docs/research/portrait-throughput-1222/recovery.json
"$PY" tools/portraits_ai/portrait-throughput/report.py \
  --evidence docs/research/portrait-throughput-1222 \
  --work "$WORK" \
  --portable "D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable"
```

## Limitations

- One identity (7 stages) per arm. This is a local single-user benchmark, not a
  multi-identity production throughput measurement.
- Background desktop GPU memory use changed during the session (arm-start
  baselines 2460-7229 MiB), which strongly affects per-stage time. Rechecks were
  added to separate that drift from queue depth, but they are still sequential
  runs in a changing environment.
- All arms ran on the disposable server configuration with `--cpu-vae` and VRAM
  management flags; timings are not directly comparable to earlier factory
  receipts collected under different memory/server conditions.
- No concurrency above 2 was tested; the 2-queue runs were already at 96-97%
  reported VRAM use with 266-272 MiB minimum free.
