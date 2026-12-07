# Office graphics sprint — evidence packet

Baseline `67240abd2971ce456d756acb3076a8af7ba3c000` (mandatory visual baseline; legacy main
graphics were not used). Candidate revision `f4bf5af8c5fe070e91fcaaa88690d46a4409d4cb`
(also recorded in `capture-report.json`).

## What changed in the product

* `src/ui3.css`: the Office now uses its own container (`main.view`, `container-type:inline-size`)
  and a `@container view (min-width:1300px)` composition. At 1920 and 2560 the desk keeps the
  primary column while duties, briefing and agenda form a second reading column and the rail
  stays third. Measured at 1920: view 1380 px, `office-main` columns 799.9 px / 516.1 px
  (previously one 1296 px column). Text measure is capped at 52ch and the portrait heading
  scales with the composition. Nothing outside `[data-screen="Office"]` is affected.
* No simulation, save, portrait, scene, control or content change.

## New office environments

The approved library had one painted room for every legislative office, so a U.S. Representative and
a U.S. Senator saw the same state legislature office. Two distinct rooms are now shipped:

| key | office | source master | shipped asset |
|---|---|---|---|
| `house-office` | U.S. House (off 4) | `master-us-house.png` (seed 201) | 830×464, 54.8 KB WebP |
| `senate-office` | U.S. Senate (off 5) | `master-us-senate.png` (seed 202) | 830×464, 55.9 KB WebP |

Both were generated with the verified pipeline (`tools/art/office-env.js`: SDXL base 1.0 + IP-Adapter
ViT-H, weight 0.85, 40 steps, cfg 5.5, approved `legislative-office` as the style reference) and
chosen from eight candidates by centre-band review, because the office hero shows a wide crop.
`src/scenes.js` maps office 4 and 5 to the new keys, `assets/scenes/index.js` carries width, bytes
and SHA-256 for both, and `assets/scenes/candidate-provenance.json` records the generator, seed and
source hash with the review marked "owner visual approval pending". Masters and in-game captures are
in `environments/`.

State representative and state senator keep `legislative-office`; citizen, governor and president
keep their rooms. `office-shots` now also covers the U.S. House and U.S. Senate (63 captures, 0
defects) and `tests/office-scenes.test.js` pins the mapping, byte count and hash.

## Harness

`tools/qa/office-shots.js`

* Pins identity (`Dana Whitfield`), each of the seven roles, world seed 21, viewport and the exact
  git revision (`--expect-revision=<sha>` fails the run on a mismatch).
* Readiness is event-based, never a sleep: `newGame`/`render` defined, `document.fonts.ready`,
  every `<img>` `decode()`, all **finite** CSS animations finished (`document.getAnimations()`,
  infinite pulses excluded), then two animation frames.
  The previous 80 ms sleep was removed; it was also the reason old captures were inconsistent,
  because the painted scene fades in over 0.45 s and screenshots were being taken mid-fade.
* Verifies portrait pixels: draws the portrait into a canvas and requires `sd >= 8` and
  `opaque >= 95%` (Chromium needs `--allow-file-access-from-files` for an untainted canvas on
  `file://`). This is what catches a portrait slot that renders an empty box.
* Verifies scene assets against `assets/scenes/index.js` (existence, byte count, SHA-256) and
  prints `MISSING SCENE` / `ALTERED SCENE` lines.
* `--golden=<dir>` compares every capture's SHA-256 with a committed set. Views the set does
  not cover are reported as uncovered rather than counted as failures, so coverage is visible:
  the curated `after/` set covers 7 of the 49 views and all 7 matched on independent reruns.

Determinism: two independent runs of the upgraded harness over 56 views (49 role × view captures
plus full-page desktop shots) gave worst MAE 0.0 and 49/49 golden hash matches.

`tools/qa/office-visual-diff.py` compares two capture folders with pixel limits (mean absolute
error, changed share, strongly changed share) instead of byte equality, so anti-aliasing noise is
not a false failure.

`tools/qa/office-perf.js` profiles navigation latency, paint-ready time, decoded image bytes,
long tasks, cumulative layout shift and scroll frame times.

## Results

Office captures, 7 roles × 8 views, seed 21:

| build | defects |
|---|---|
| baseline `67240ab` | 49 / 49 (portrait 86 px where 150 is required; citizen/organizer first career action below the mobile fold) |
| candidate | 0 / 49 |

Camera-independent review of the pairs (`before/`, `after/`): mobile portrait grows to ~80 px and
the ballot path leads the desk; 1920 goes from one stretched column to a three-column composition
with the portrait at full size. Large-text (140/200 %) views reflow without horizontal overflow.

Performance (`bench/perf-*.json`, same machine, Chromium, career conditions held): Office
navigation 32–35 ms, render 1.9–2.4 ms, CLS 0, no long tasks, 60 fps while scrolling, no page
errors. The baseline desktop first-contentful-paint outlier (844 ms vs 68 ms) was noise and did
not reproduce.

## Artwork benchmark

Full detail, licences and quality review: **`artwork.md`**. Warm timings after an untimed warm-up
frame, 2 prompts × 3 seeds each:

| configuration | mean s/frame | peak VRAM | peak RAM | usable/min | style distance |
|---|---|---|---|---|---|
| plain SDXL | 9.03 | 7,264 MB | 13,907 MB | 6.64 | 77.18 |
| + IP-Adapter | 12.54 | 7,448 MB | 14,043 MB | 4.79 | 50.37 |
| + IP-Adapter + Canny | 34.95 | 7,494 MB | 15,476 MB | 1.72 | 26.17 |
| + IP-Adapter + Depth | 51.21 | 7,436 MB | 15,767 MB | 1.17 | 40.48 |

The 9.03 s baseline is consistent with the owner's published 10.24 s for a different sampler
setting. IP-Adapter follows the approved painted look best per unit time; Canny matches the
reference composition and palette most closely but costs 4× the throughput; Depth is rejected on
this 8 GB / 16 GB machine (340 MB allocator headroom, 15.8 GB peak RAM). Every leg rendered text
artifacts in the rug emblem, so text-bearing props need cleanup. No generated frame was promoted
to production.

## WebP at display resolution

`tools/art/webp-check.py`, masters at 1024×576, display width 960:

| quality | mean size | worst PSNR |
|---|---|---|
| 90 | 84.3 KB | 33.27 dB |
| 95 | 116.1 KB | 33.94 dB |

Quality 95 buys 0.7 dB for 38 % more bytes, so 90 is the efficient setting. Approved assets were
not re-encoded; masters stay lossless PNG under `qa-report/art/` (regenerated on demand).

## Vision screening

`tools/art/vision-screen.js` (Qwen3-VL 8B via Ollama, temperature 0, fixed JSON schema) over 3
labelled good and 3 labelled defective images plus the six new scenes: calibration accuracy
5/6 = 0.833. Failure mode: a heavily blurred image passed as usable (score 4). A stricter
free-text prompt made the model answer outside the schema and truncate, so the schema prompt is
the default. Screening flags blank and pixelated images reliably; it is not reliable for soft
defects and is not artistic approval.

## Reproduce

```bash
node tools/qa/office-shots.js --expect-revision=<sha> --tag=after
node tools/qa/office-shots.js --golden=QA/office-sprint/after   # hash gate
python tools/qa/office-visual-diff.py before after               # tolerant pixel gate
node tools/qa/office-perf.js --game --out=qa-report/office-perf/candidate.json
node tools/art/comfy-bench.js --out=qa-report/art                 # needs local ComfyUI
python tools/art/webp-check.py qa-report/art/sdxl --json=qa-report/art/webp.json
node tools/art/vision-screen.js --manifest=qa-report/vision/manifest.json
```

`office-visual-diff.py` and `webp-check.py` need Pillow and NumPy; the local ComfyUI embedded
Python provides both.

## Limits

* Peak VRAM is sampled from `nvidia-smi` (device memory in use) plus ComfyUI's allocator view;
  a torch allocated/reserved counter would need a custom node.
* Qwen3-VL screening is calibrated on 13 labelled images and scores 0.692 at best; it passes
  blurred and JPEG-damaged frames, so it is triage for blank/broken frames only.
* The wide composition was verified at 1920 and 2560 CSS widths; 1440 and below keep the single
  column by design.
* Model provenance: the checkpoint's full SHA-256 is in `bench/sdxl-bench.json`
  (`31e35c80…`, SDXL base 1.0). No license file ships with the weights in this install, so the
  license (CreativeML Open RAIL++-M) is marked **to verify** against the Stability AI model card
  before any redistribution; nothing here redistributes model files.
* Bounded experimental work not attempted: the existing SVG charts, hemicycle and map were
  reviewed and left unchanged this sprint, and no WebGL prototype was built. Both would have
  added rendering surface without a measured defect to fix.
