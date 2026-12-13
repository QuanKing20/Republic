# Local artwork qualification · December 13, 2026

**Proceed with isolated laptop testing. Keep production unchanged.** [Draft #226](https://github.com/QuanKing20/Republic/pull/226) adds developer tools only. Security closure is partial. The authenticated alert backlog, current machine inventory, measured RTX results and human visual acceptance remain open.

| Evidence | Identity |
|---|---|
| Parent #222 | 8cab1f6979619a428f01e4ad0b299aab14ac2fbc |
| [Tested source](https://github.com/QuanKing20/Republic/tree/e052fe5b205f063eb8b0835c35fd507f0528c876/tools/gpu) | e052fe5b205f063eb8b0835c35fd507f0528c876 |
| GitHub test checkout | 72c689e3427d93b044a2b021ad93d58ddbac14b5 |
| Same tree for both checkouts | 41f4d401c16420976072e92415971691151f80ae |
| Extracted toolkit ZIP SHA-256 | 7fb0f36a3ec9da12726286e376c936975b7432bdf339baf9f764a4f4f02a6c21 |

[Windows instructions](https://github.com/QuanKing20/Republic/blob/e052fe5b205f063eb8b0835c35fd507f0528c876/tools/gpu/QUALIFICATION.md) · [Hosted results](hosted.md) · [Security decisions](security.md) · [Data and digests](measurements.json) · [Windows CPU observations](windows.json)

## What changed and how to reproduce

The earlier verifier subtracted a CUDA tensor from a CPU tensor, which can cause a device error after valid GPU work. The correction checks equality after a full round trip. The new worker additionally checks float32, float16 and bfloat16 products against CPU results. A newly added synthetic SDXL test caught a missing pipeline-level tiling method in the draft. The tested revision calls the shared VAE helper and validates two repeated outputs per path including image conditioning.

~~~sh
git archive --format=zip -o Republic-GPU-e052fe5b.zip e052fe5b205f063eb8b0835c35fd507f0528c876 tools/gpu tools/portraits_ai/layout.py 'assets/portraits/cast*[ae].webp'
~~~

The archive contains only toolkit files, layout code and the original 192 portrait files used for deterministic family selection. ZIP implementation differences may change container bytes. Compare [source digests](python-sha256.txt) and corpus digest. The extracted archive passed 9 controller tests including 30 hold mutations, model substitution, rollback and invalid checkpoint controls, 3 advisory tests, synthetic diffusion/LoRA/WebP, SDXL text, tiled and conditioned inference, and DINOv3 architecture tests. Two JavaScript dependency tests passed in the checkout. No game files differ from the parent. No existing installs were modified.

## Python selection

| Interpreter | Evidence | Decision |
|---|---|---|
| Windows CPython 3.12 x64 | 55 hash-locked CUDA 13 wheels, pip check, Windows CPU inference and launcher passed | Use for the isolated candidate |
| 3.13 | [All 55 versions resolved](cp313-resolved.txt) in a Windows binary-only dry run. [Linux 3.13.5 DINO probe](linux313.json) passed. Historical Comfy 3.13.14 already ran the licensed model | Viable separate research lane. Regenerate wheel hashes and test Windows before considering use |
| 3.14 | Torch and vision wheels exist. Locked NumPy 2.2.6 lacks a compatible Windows wheel | Cannot reuse this stack |
| 3.15 | No cp315 Windows wheels for these Torch 2.13.0 and torchvision 0.28.0 CUDA 13 builds, also blocked on NumPy | Leave system Python alone |

Checked [Torch](https://download.pytorch.org/whl/cu130/torch/), [vision](https://download.pytorch.org/whl/cu130/torchvision/) and public PyPI version metadata. The 3.13 resolver list is diagnostic only. It used uv pip install with --dry-run --reinstall --python-platform windows --python-version 3.13 --only-binary=:all: --torch-backend cu130 and all 53 ordinary versions from the lock plus torch==2.13.0+cu130 and torchvision==0.28.0+cu130. The 3.14 and 3.15 probes failed on the ordinary pins alone. Do not install a hashless list.

The system Python issue and model authorization are separate. Use the original authorized cache for [DINOv3](https://huggingface.co/docs/transformers/model_doc/dinov3). No gated weights were copied or retrieved. The controller never requests credentials. The recorded driver 617.42 exceeds the [CUDA 13.x minimum branch 580](https://docs.nvidia.com/deploy/cuda-compatibility/minor-version-compatibility.html). An actual kernel run is still required on the recorded RTX 5070 Laptop GPU, 8151 MiB.

## Matched results

The owner reports from 147fae5bdf0a9977621f4a6e6f554cd5d8ee20f6 match the benchmark with Windows line endings and the original 72 source hashes plus all derived fixture hashes. Both used facebook/dinov3-vits16-pretrain-lvd1689m at 114c1379950215c8b35dfcd4e90a5c251dde0d32. Both produced 96 true positives, 4 false positives, 27 true negatives, 0 misses and 65 negative abstentions. Feature phases took 26.91 s on CPU and 9.85 s on CUDA with 224 MiB CUDA allocator peak reserved. These historical timings include setup. Compare fresh warmed runs with each other. The new probe uses the original calibration split, 24 holdout identities and 192 correlated holdout pairs. It enforces exact weights and fixtures, three stable measurements and the historical confusion counts as bounds. It avoids the unrelated Cairo import.

| CPU diagnostic | Eager ms | SDPA ms |
|---|---:|---:|
| Linux primary core versions | 21.02 | 11.55 |
| Linux secured core versions | 18.67 | 11.75 |
| Hosted Windows secured build | 20.10 | 21.12 |

Linux medians use 22 measured batches each over primary, candidate, candidate, primary order. Two warmups per mode, eight images per batch, two threads. Windows uses 11 batches. Same random seed alone produced different initialization across library versions. [Explicitly sharing the synthetic weights](matched.py) produced byte-identical primary and candidate CPU SDPA features, maximum absolute difference zero. The raw cosine slightly above one is float32 rounding. Linux primary reconstructs core versions Torch 2.11.0, torchvision 0.26.0 and Transformers 5.26.0 with CPU wheels. Candidate uses 2.13.0, 0.28.0 and 5.27.1. Both use Pillow 13 and NumPy 2.2.6. Run matched.py under each interpreter in order with the same new temporary directory and primary or candidate as the second argument. The CPU results establish compatibility of that computation only. No production speedup or quality gain is established.

## Free optimization and acceptance rules

1. Keep automatic [scaled dot product attention](https://huggingface.co/docs/diffusers/optimization/fp16) selection. Linux candidate latency fell 37% in the small model while Windows was 5% slower. The laptop test measures default backend performance. No forced flash kernels, compilation or third-party binary required.
2. Use FP16, batch one and [model offload](https://huggingface.co/docs/diffusers/optimization/memory) for the GPU SDXL comparison. Preflight requires an idle device. Compare identical local safetensors, pinned configuration and CPU seeds across primary and candidate. Measure a portrait, scene, portrait repeat and image-to-image example after warmup. Run a separate VAE tiling trial. Only inspect for adoption if savings reach 256 MiB and total latency increase stays within 10% with drift guards. Look for seams and changed facial detail. Avoid claiming memory savings from allocator figures alone.
3. Conservative pilot thresholds are proposed here. Hold on DINO median regression over 15% or additional reserved memory over 256 MiB, SDXL per-case regression over 20% or 512 MiB, peak over 7168 MiB, invalid output, flat or clipped images, repeat mean absolute error over .005 or cross-environment error over .08. Recheck power and load before attributing differences to software. A timing outlier is an investigation trigger.
4. Verify loopback ComfyUI core nodes and two pinned Qwen3-VL models. A one-image classification probe is limited to load and response validation. Custom workflows, sustained thermal behavior, full vision accuracy, visual review and the licensed CUDA replay remain laptop-only. No service restarts or graph submissions. The separate optional tiling experiment can remain unmeasured without approving it.
5. Compare report source hashes, inspect PNGs and review open alert IDs privately. The analyzer recomputes decisions from measurements and never authorizes migration. Reports are local observations without a cryptographic attestation. Rollback renames only a marked candidate in its own run. It leaves evidence intact.
