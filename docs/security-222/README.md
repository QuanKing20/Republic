# Artwork stack security review · December 13, 2026

**Pass for isolated hardware qualification. Hold the switch to production.** [Draft #222](https://github.com/QuanKing20/Republic/pull/222) changes developer tools only. The existing installations, frozen candidates, artwork and gameplay have not been changed.

| Identity | Revision |
|---|---|
| Frozen #220 | c6e6ae5dd19f14dc836082a049500b43dfeb154e |
| [Security candidate](https://github.com/QuanKing20/Republic/tree/8cab1f6979619a428f01e4ad0b299aab14ac2fbc) | 8cab1f6979619a428f01e4ad0b299aab14ac2fbc |
| Hosted PR checkout | 74488ddedef755ea36d8b4493668f186757fecd4 |
| Identical Git tree | d3d584665ac7375ae1d7eeca14e48263416f5a90 |
| [Original 30-group inventory](https://github.com/QuanKing20/Republic/blob/0ae167aad91f3669fa9a720ae4cab56d44cfc2df/docs/desktop-220/advisories.txt) | 0ae167aad91f3669fa9a720ae4cab56d44cfc2df |
| Sanitized environment snapshot, December 6 | 50e913561422a8e09639a7fc012289f73bb93403 |

## Actions in priority order

1. **Restrict older QA model loading to known, trusted files and private caches.** [All 30 groups](advisories.md) map to 44 records in the December QA environment. Six involve loaders or adjacent operations whose exposure depends on model provenance and the specific call path. The other 24 require operations absent from reviewed entry points. No actual exploit or compromise was established. The presence of a package alone does not demonstrate exploitability.
2. **Test the isolated candidate on the RTX laptop** before moving production. The [Windows lock](https://github.com/QuanKing20/Republic/blob/8cab1f6979619a428f01e4ad0b299aab14ac2fbc/tools/gpu/requirements-gpu.txt) pins 55 binary packages with hashes. No match was found for these versions in the [offline comparison](offline.json). The installer refuses existing environments and ignores unverified historical freezes. Portrait and scene pipelines require safe tensors, disallow remote pipeline code and pin all three model revisions. The preview workflow updates its direct pins but its transitive environment is not fully locked.
3. **Recheck separate installations** before modifying them. [Additional records](additional.md) cover 30 historical filelock matches shared by the primary project and ComfyUI. Prioritize Windows lock and shared-directory protections. Unix-only mechanisms do not establish Windows exposure. Test filelock 4.5.3 in separate clones with concurrent cache, cancellation and restart checks. Primary also had five setuptools records and one Torch record. Prefer binary installs and evaluate setuptools 84.2.1 and the paired Torch wheels. One QA profiler report has a malformed upper bound but explicitly mentions 2.7.1. No application profiler call was found. Keep it open for manual review. Seven historical npm entries yielded no matches.
4. **Repository security owner** should compare current Dependabot and code-scanning alert IDs and refs against the inventories. The private dashboard was unavailable through the connected repository tools. No alert was dismissed. [Secret scan](history.json) covered 695 eligible files and fetched history with zero findings. Local shallow boundaries prevent claiming all remote history. The installed-stack workflow skipped this branch and there is no new CodeQL verdict.
5. **Players need no update for these findings.** The browser ZIP excludes Python and matches #220 on [Linux](build.txt) and [native Windows](https://github.com/QuanKing20/Republic/actions/runs/49142879310/job/151171649792). All nine Windows package checks passed, including offline Edge and Chromium restart. No game, asset or save changes.

## Candidate stack and verification

| Packages | Tested candidate |
|---|---|
| Torch and torchvision | 2.13.0+cu130 and 0.28.0+cu130 |
| Diffusers, Transformers, Accelerate | 0.43.0, 5.27.1, 1.16.0 |
| PEFT, safetensors, Hugging Face Hub | 0.22.0, 0.8.0, 2.7.0 |
| Preview Pillow and CairoSVG | 13.0.0, 2.9.1 |

- [Windows dependency job](https://github.com/QuanKing20/Republic/actions/runs/49142879214/job/151171648989) installed all 55 expected names and versions. pip check passed. Both CUDA builds loaded. The Windows and Linux CPU probes ran synthetic LoRA save, reload and fusion, text and image conditioned inference, sketch and WebP conversion, and FLUX import. The scene planner produced 22 entries. These checks do not exercise physical GPU kernels, VRAM, production diffusion models or full-resolution output parity.
- [Hosted results](hosted.json) record six successful workflows and five skipped workflows. Regression shards passed 1,428 tests with one Playwright skip for the nominee browser test. [Focused controls](tests.txt) and [matcher controls](controls.txt) passed. The new controls cover package downgrade, source substitution, missing hashes, unsafe loader options, range endpoints and CUDA suffix handling.
- [DINOv2](neural-screening.json) and [pixel](pixel-screening.json) benchmarks use the existing visual screening rules. The pinned DINOv2 run scored 12/12 painted, 120/120 legacy, 60/60 holdouts, 4/4 original candidates and 10/10 additional scenes. A prior recovery output initially blocked a repeat. After moving that output aside, the offline rerun on the same revision passed. Pixel checks flagged 45/45 legacy and zero of 12 painted. No image was promoted.

## Hardware acceptance

Use a clean checkout at the candidate revision with x64 CPython 3.12. The first command creates a separate environment. Keep the current driver and production environments unchanged.

~~~powershell
.\scripts\windows\setup-python-gpu.ps1
.\scripts\windows\check-gpu.ps1 -Python .\.venv-gpu-candidate\Scripts\python.exe
.\.venv-gpu-candidate\Scripts\python.exe -I tools\gpu\smoke_art.py
~~~

Require device detection, Blackwell support, all three GPU matrix checks and trusted model renders into a new review folder. Compare a portrait, image-to-image fixture and scene with the working environment using the same prompts, seeds and dimensions. Record peak memory, timing and output hashes. Review quality before switching. Missing pinned snapshots must be obtained from trusted sources. Never retry with a floating revision or pickle fallback.

## Reproduce the offline review

Automatic approval review blocked sending the repository-derived inventory to the public OSV API. The comparison ran locally using bulk [PyPI](https://osv-vulnerabilities.storage.googleapis.com/PyPI/all.zip) and [npm](https://osv-vulnerabilities.storage.googleapis.com/npm/all.zip) archives. SHA-256 digests are in offline.json. Use the sanitized snapshot or a fresh local inventory with the same schema.

~~~sh
python tools/gpu/offline_advisories.py latest.json PyPI.zip npm.zip > offline.json
python tools/gpu/test_offline_advisories.py
~~~

Matching uses explicit affected versions and version events. Local CUDA tags map to public upstream versions. Unsupported bounds require review. Results are dated screening evidence and cannot establish current machine state or future safety.
