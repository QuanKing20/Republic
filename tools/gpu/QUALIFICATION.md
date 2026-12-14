# Republic local qualification

Use Windows x64 Python 3.12 and a trusted checkout or extracted kit. Keep the laptop plugged in. Let existing jobs finish first. Leave ComfyUI available on localhost port 8188 and Ollama idle on 11434. Use a normal account. Allow several GB for Windows binaries and working space. No model weights are fetched. Installation downloads wheels from PyPI and PyTorch. If SDXL is present the controller retrieves 14 hash-verified public configuration and tokenizer files from the pinned Stability AI repository. No credentials required by the workers.

~~~powershell
powershell.exe -NoProfile -File .\tools\gpu\Qualify.ps1 -GitHub
~~~

The optional GitHub flag uses an existing authorized gh.exe session for read-only alert IDs. Omit for no GitHub calls. No sign-in, writes, uploads or dismissals. Keep reports private. Share report.json with your reviewer, never tokens, entire environment directories or raw logs.

- Use -SelfTest for offline tests only. The main run installs into a new private candidate directory. No environment activation or replacement. Run IDs are printed with the output path under %LOCALAPPDATA%\RepublicQualification.
- Defaults include ~/Projects/Republic/.venv and ComfyUI portable under REPUBLIC_HOME (default D:\Documents\Republic). Use -Primary and -Comfy with full trusted python.exe paths when needed. The optional -Checkpoint accepts one trusted local SDXL base .safetensors. Discovery requires a unique matching SDXL base filename and header in standard ComfyUI checkpoint directories. A header check does not prove provenance. Only run against trusted local installations and caches.
- Recompute decisions with -Analyze followed by the report path. Exit 2 means hold. Exit 1 means launcher or input failure. Exit 0 in measurement mode still requires visual review. Review securityReview separately. Partial checkpoints are rewritten after each stage. Times are seconds per workload except kernel milliseconds. Memory is peak PyTorch allocator MiB, excluding other applications.
- Use -Rollback followed by the 32 character run ID to rename only that run's candidate directory to disabled. Never point production at the temporary interpreter. Rollback retains images and measurements and does not reclaim disk space.
- The GPU must have 5 GiB free, utilization at most 15 percent and temperature below 83 C at preflight. No queue interruption or forced unload. Runs use separate interpreters and offline Hugging Face cache access. An uncached licensed DINOv3 snapshot is a hold. A busy machine, missing services or absent checkpoint can also yield partial results.
- Compare primary and candidate PNGs 1 through 4 for portrait anatomy, style, scene composition, repeatability and image-to-image fidelity. Review tiled PNGs for seams. Do not adopt tiling without a measurable win. Local Qwen3-VL checks are single-image smoke tests restricted to the recorded 4B and 8B digests. Changed models must be reviewed before updating the pins. ComfyUI coverage is core node availability plus Python kernels and DINOv3. Custom graphs and sustained thermal stability need separate acceptance. This kit cannot authorize migration.

## SDXL on an 8 GB card: the 1800 second timeout, measured

Run `8948e36b40304191bfa0e229ca71dffc` lost all three SDXL stages to the 1800 second limit. The cause was not compute. The stage was killed before it could say anything, because the worker sent only a result line and the controller discarded its output.

Reproduction, same code and checkpoint, four steps at 256 by 320:

- `model` placement (the default: every module in system RAM, one moved to the GPU per call) never finished. Available RAM fell from 9.6 GB to 16 MB while the pipeline was placed, and the stage sat in the pagefile. The same run on the whole frame held the GPU at 10.2 GB on an 8 GB card: Windows WDDM overcommits VRAM into the pagefile, so the shortfall is a stall, not an error.
- `none` placement (whole pipeline on the GPU) ran for 50 minutes without finishing four steps at 256 by 320, for the same reason.
- The pipeline loads in **float32** (UNet 9.8 GB) unless the move to the device carries `torch.float16`. 13.8 GB of weights in a 15.4 GB machine is the whole story.

### What changed

- `tools/gpu/qualify_art.py`: a `hybrid` placement, and the dtype travels with the device move (`to(device, dtype)`). UNet and VAE on the GPU in float16, both text encoders on the CPU, no per-step transfer. The UNet steps aside for the decode, because 4.9 GB of UNet and a 960 px decode do not fit together. The image-to-image fixture is encoded while the UNet is parked, and the pipeline is handed the latents (a four-channel image skips its own encode). Decode is sliced, and the VAE is upcast for the decode as the pipeline itself does.
- `torch.cuda.set_per_process_memory_fraction((free - 64 MB) / total)`: a shortfall now raises instead of paging for 30 minutes.
- Every stage writes `stages/<stage>.jsonl`: one line per event with elapsed seconds, GPU allocated/reserved/free and available system RAM. `stages/<stage>.log` holds stdout, warnings and a traceback.
- The controller polls that file and prints each event while it waits.

### Result, same run, resumed

| Stage | Images (s) | Peak reserved | Wall |
|---|---|---|---|
| primary | 10.4 – 11.3 | 5.49 – 5.87 GB | 109 s |
| candidate | 8.6 – 11.0 | 5.52 – 5.91 GB | 96 s |
| tiled | 8.2 – 10.9 | 5.52 – 5.91 GB | 104 s |

Tiling: time ratio 0.97, no memory saved (the decode is already parked and sliced), tiled frames identical to the candidate frames. Decision: leave tiling off.

Candidate drift: the same seeds and prompts give a different portrait in the candidate environment. Mean absolute error against primary 0.20, 0.26, 0.20, 0.04; repeat error inside each environment 0.0. The two figures are each deterministic and are not the same figure. Status HOLD, migration false. The cause is not isolated: it is one of the differences between torch 2.11 with CUDA 12.8 and torch 2.13 with CUDA 13.0, most likely the CPU half-precision text encoder path.

### New launcher options

~~~powershell
# Continue a finished or interrupted run: finished stages are kept, not repeated.
powershell.exe -NoProfile -File .\tools\gpu\Qualify.ps1 -Resume <run> -Only art -Refresh art-primary -Policy hybrid -AcceptStale
~~~

- `-Resume <run>`: continue that run. Each stage records the source hashes it was measured under; a stage from another revision is kept and marked stale, never silently repeated.
- `-Only <stage,...>`: run just those stages (`art`, `art-tiled`, `compare`, `vision`, `kernels`). Stages outside the selection are listed as reused.
- `-Refresh <stage,...>`: re-run these even if they finished.
- `-Policy model|sequential|none|hybrid`: placement. `hybrid` is the only one that completed under memory pressure on this machine.
- `-Timeout` and `-ArtTimeout`: seconds per stage (1800 and 3600 by default).
- `-AcceptStale`: accept reused stages from an earlier revision. The report lists them in `securityReview`; acceptance is recorded in `staleAccepted`.

The report now carries `progress` (per-stage state: done, kept, reused, error), `stages` (elapsed, log and event paths), `staleStages` and `artPolicy`. A stage that fails keeps its last event, so the next reader sees the phase it stopped in.
