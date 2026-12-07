# SDXL / IP-Adapter / ControlNet comparison

Machine: RTX 5070 Laptop 8 GB, Core Ultra 9 285H, 16 GB RAM, Windows, ComfyUI 0.47.0,
Python embedded 3.13, torch with CUDA. Reference artwork: `assets/scenes/president-office.webp`
(an approved painted scene). Frame 1024×576, 30 steps, dpmpp_2m/karras, cfg 7, two prompts
(Statehouse, Oval) × seeds 101/102/103. Each configuration runs one untimed warm-up frame first;
means cover the six measured frames.

## Installed for the comparison (nothing else changed)

| item | source | SHA-256 | license |
|---|---|---|---|
| IP-Adapter SDXL ViT-H | `h94/IP-Adapter` (already in the local model cache) | `3f5062b8…d7f2aefedef00e6581` | Apache-2.0 |
| CLIP ViT-H-14 | `laion/CLIP-ViT-H-14-laion2B-s32B-b79K` (local cache) | `6ca9667d…62acdcd7682` | MIT |
| ControlNet Canny SDXL 1.0 | `xinsir/controlnet-canny-sdxl-1.0` | `bf47cd75…e3783588387913cd94dff47c` | Apache-2.0 |
| ControlNet Depth SDXL 1.0 | `xinsir/controlnet-depth-sdxl-1.0` | `ea3770af…6e3783588387913cd94dff47c` | Apache-2.0 |
| SDXL base 1.0 | local checkpoint | `31e35c80…` | CreativeML OpenRAIL++-M |

Licenses read from the model cards through the Hugging Face API on 2026-12-06. The IP-Adapter
custom node is `cubiq/ComfyUI_IPAdapter_plus` pinned at `a0f451a5113cf9becb0847b92884cb10cbdec0ef`.
The only additions to the isolated embedded environment were `opencv-python-headless` (Canny
preprocessing) and the `Intel/dpt-hybrid-midas` depth estimator used once to build control maps.
No existing package was upgraded, and no model was downloaded that the comparison did not use.

Control maps are reproducible: `python tools/art/make-controls.py assets/scenes/president-office.webp
--out=<ComfyUI>/input/republic-ref`.

## Measurements

| configuration | warm-up | mean s/frame | peak VRAM (device) | min torch VRAM free | peak system RAM | usable/min | style distance |
|---|---|---|---|---|---|---|---|
| plain SDXL | 11.27 s | **9.03** | 7,264 MB | 640 MB | 13,907 MB | **6.64** | 77.18 |
| + IP-Adapter | 20.02 s | 12.54 | 7,448 MB | 584 MB | 14,043 MB | 4.79 | 50.37 |
| + IP-Adapter + Canny | 34.78 s | 34.95 | 7,494 MB | 386 MB | 15,476 MB | 1.72 | **26.17** |
| + IP-Adapter + Depth | 42.67 s | 51.21 | 7,436 MB | **340 MB** | **15,767 MB** | 1.17 | 40.48 |

Every configuration produced six intact 1024×576 frames. "Peak VRAM" is device memory in use,
sampled every 250 ms with `nvidia-smi`; "min torch VRAM free" comes from ComfyUI `/system_stats`,
which reports the allocator's view, so it is the closest available proxy for allocated/reserved
headroom (a torch-level allocated/reserved counter needs a custom node). "Style distance" is the
Euclidean distance of a group's mean colourfulness, luminance, contrast and edge density from the
three approved painted scenes (`tools/art/style-metrics.py`); lower means closer to the approved
look.

## Quality review (samples in `artwork-samples/`)

* Plain SDXL: clean and consistent but flat, symmetrical and far from the approved palette
  (distance 77). Rooms are empty and the light is generic.
* + IP-Adapter: noticeably richer light, furniture and wall detail; follows the reference's
  mood and depth. Best balance of speed and fidelity.
* + Canny: closest to the approved look (distance 26) and follows the reference composition,
  because the canny map fixes architecture and framing. 4× slower than plain SDXL and it still
  renders the rug emblem as garbled text.
* + Depth: good colour harmony and depth order, but at 1.17 usable/min and 340 MB of allocator
  headroom on a 16 GB machine, it is the least stable leg.

None of the four produced anatomy defects (no people in the prompts). All four produced text
artifacts in the rug emblem; text-bearing props need cleanup or masking before production.

## Decisions

* **Plain SDXL** stays the throughput baseline; not promoted for scene work on style grounds.
* **IP-Adapter** is the reference-following default: 12.54 s per frame, 4.79 usable/min, visibly
  closer to the library than plain SDXL.
* **Canny** is accepted for hero frames where composition must match the reference, rejected for
  batch work on throughput (1.72/min).
* **Depth** is rejected on this hardware: 1.17 usable/min, 386→340 MB allocator headroom and
  15.8/16 GB system RAM is an instability risk.
* No generated frame is a production asset; the approved library is unchanged.

## Reproduce

```bash
node tools/art/comfy-bench.js --only=sdxl,ipadapter --out=qa-report/art
node tools/art/comfy-bench.js --only=ipadapter-canny --out=qa-report/art-canny
node tools/art/comfy-bench.js --only=ipadapter-depth --out=qa-report/art-depth
python tools/art/style-metrics.py --reference assets/scenes/president-office.webp \
    --reference assets/scenes/citizen-office.webp --reference assets/scenes/governor-office.webp \
    --group sdxl=qa-report/art/sdxl --group ipadapter=qa-report/art/ipadapter \
    --group canny=qa-report/art-canny/ipadapter-canny --group depth=qa-report/art-depth/ipadapter-depth
python tools/art/make-controls.py assets/scenes/president-office.webp --out=<ComfyUI>/input/republic-ref
```

Lossless PNG masters stay at `qa-report/art/sdxl`, `qa-report/art/ipadapter`,
`qa-report/art-canny/ipadapter-canny` and `qa-report/art-depth/ipadapter-depth`; four representative
masters are committed under `artwork-samples/`.

## Vision screening calibration (Qwen3-VL 8B)

`tools/art/vision-screen.js`, 13 labelled images (5 approved/generated clean, 8 defective:
blank, three blur levels, pixelated crop, JPEG q15, mostly-flat, noise):

| prompt | accuracy | false negatives | false positives |
|---|---|---|---|
| schema + blur rule | 0.692 (9/13) | 4 | 0 |
| plain schema | 0.538 (7/13) | 6 | 0 |

The model never rejected a clean image, but it passed blurred, JPEG-damaged and noisy frames as
usable. It is therefore a triage aid for blank or grossly broken frames only; it cannot approve
artwork and its score is not used in the accept/reject decisions above.
