# Office artwork batch on Kaggle (research and failure record)

Cloud artwork is generated only on free Kaggle GPU quota. Candidates are never
game assets until the owner accepts them; existing `assets/` files are never
overwritten by this pipeline.

## Sources

- Kaggle kernels: accelerator and Internet toggles, script vs notebook runs —
  <https://www.kaggle.com/docs/notebooks>
- Kaggle API/CLI (`kernels status|logs|output`) —
  <https://github.com/Kaggle/kaggle-api>
- Diffusers single-file loading (`from_single_file`) —
  <https://huggingface.co/docs/diffusers/using-diffusers/loading>
- SDXL base 1.0 model card and pinned revision —
  <https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0>
- Playwright/Chromium is not used here; the pipeline is Python + Pillow.

## What the workload does

`tools/cloud/kaggle_office_art.py` generates 6 Office scenes × 4 lighting
variants = 24 WebP candidates at 1152×640, 24 Euler steps, CFG 6.0, from the
pinned SDXL base checkpoint (`31e35c8…`). Two T4 workers split the scenes by
index. Output: images, per-worker JSON, contact sheet and a results archive in
`/kaggle/working`. The collector downloads the archive only after the manifest
validates (kind, checkpoint, dimensions, count, unique hashes).

## The failed run (2026-12-06)

Observed, from the published collector reports (`chore-cloud-reports: kaggle/collector.json`
and `hosted.json`):

- `office-art-v1`: `status: error`, `errorClass: unclassified`, no artifact.
- GPU quota before/after: pilot used 0.10 h (377.7 s); the failed batch brought
  the total to 0.16 h, so the failed kernel ran for roughly **0.06 h (~216 s)**.
- No `report.json` was retrievable, so the failure happened before a completed
  manifest existed.

### Why the report could not explain it

Two independent gaps were proven by reading the code, not inferred:

1. **Worker output never reached the kernel log.** Each worker's stdout and
   stderr were redirected to `worker-N.log` in the output directory. The main
   process printed only the final report JSON. A worker exception therefore
   existed only inside a file that is not downloaded for an errored kernel.
2. **A worker failure was not an exception in the main process.** When a worker
   exited non-zero, main set `state=failed` and returned 1 without raising or
   printing the reason. The kernel log ended with a report, so the collector's
   text classifier had no signature to match and returned `unclassified`.

The same review found failure paths that could never be classified even if they
were printed: `FileExistsError` from `mkdir(exist_ok=False)` on a rerun,
`OSError` (disk), `ValueError` from diffusers, Hugging Face retrieval errors,
and Pillow WebP encoder errors. There was also no preflight for Internet,
GPU count, free disk or WebP support, so a configuration mistake cost a full
GPU session.

### Verification limits

The raw Kaggle log for the failed version was **not retrievable from this
workstation**: the cached CLI OAuth session is not authorised for the private
kernel (`kernels.get` denied / authentication required), and the hosted
collector's `KAGGLE_API_TOKEN` is restricted to the `main` environment and
branch. No log contents are reproduced here; nothing was guessed into a class.
The next pilot run reports its own stage and class through the contract below,
which closes this gap without exposing credentials.

## The diagnostic contract

Every failure writes to `report.json`:

```json
"failure": {"stage": "generate", "errorClass": "gpu-memory", "errorType": "Fail", "detail": "CUDA out of memory …"}
```

and prints exactly one line to stdout:

```
REPUBLIC_FAILURE {"detail": "…", "errorClass": "gpu-memory", "errorType": "Fail", "stage": "generate"}
```

Rules:

- `stage` ∈ preflight, download, load, generate, save, package, unknown.
- `errorClass` is one fixed label from `tools/cloud/kaggle_failures.py`; an
  unknown label is never published (`unclassified` instead).
- `detail` is whitespace-collapsed, truncated to 240 characters, and has
  absolute paths, e-mail addresses, long hex digests and `token=…`/`key=…`
  redacted before it reaches a report.
- Worker binaries print the same marker to their own log; main copies a
  bounded, sanitized tail of each worker log into the kernel log on failure.

The hosted collector prefers the marker, then falls back to text labels, and
adds `diagnostic: {stage, errorClass, detail}` beside the existing
`errorClass` for errored jobs.

## Fixes in this change

- Structured failure reporting on every path, including worker failures and
  errors raised while creating the output directory; `report.json` is written
  even when packaging fails.
- Preflight: Kaggle-only check, CUDA availability and device count, ≥12 GB free
  in `/kaggle/working`, outbound reachability of `huggingface.co`, Pillow WebP
  support. Each check has its own class and a plain-language detail.
- Rerun-safe output: only the pipeline's own known files are cleared.
- Worker hardening: stage tracking through load/generate/save, reopen-and-verify
  each saved WebP (format and 1152×640), record bytes and pixel deviation, and
  propagate the worker's class to the main report.
- `--pilot`: two scenes × two variants = 4 images at the full 1152×640 and 24
  steps, with the same seeds and checks, to prove the path before a full batch.
- `tools/cloud/kaggle_failures.py`: shared classifier, redaction and self-tests.
  The hosted collector keeps PR #126's version-aware log and saved-output
  retrieval and its coarse vocabulary; it now prefers the workload's marker,
  maps it into that vocabulary and publishes the stage and sanitized detail
  beside `errorClass`. No retrieval code was replaced.

## Verification status

- `python tools/cloud/kaggle_office_art.py --self-test` — passes (plans, seeds,
  expected counts, labels, redaction, marker shape, script path).
- `python tools/cloud/kaggle_failures.py` — passes.
- `python tools/cloud/kaggle_collect_local.py --self-test` — passes, including
  marker parsing and redacted diagnostics.
- GPU pilot — **pending**; it requires a Kaggle session authorised for the
  private kernel. It will be run after the owner authorises the CLI, and the
  resulting images, timings, integrity hashes and preview will be recorded in
  the PR before any full production run.

## Documented simplifications

- Class labels are coarse by design; they identify the action to take, not the
  exact exception text.
- Only one sanitized excerpt line is published, never a full traceback.
- The pilot uses a subset of scenes and variants; it verifies the path, not the
  final art set.
