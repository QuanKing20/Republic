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
