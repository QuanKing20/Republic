# Portrait bulk production lane (batch 1)

Base commit: `b10b5f6b01b01d5504f5e06a122c41b367ca49c4` (#513).
Branch: `freebuff/portrait-bulk-1221`. Draft PR only. No production merge.

This lane is add-only. It stages new painted art and high-resolution replacements under
`tools/combined/portrait-bulk/`. It does not edit shared catalogs (`desktop-preview/assets/portraits/index.js`,
`desktop-preview/src/ch102-art-catalog.js`), runtime files (`inventory.json`, `launch.cjs`, `src/`) or
existing base images. The base tree keeps its 1,456 portrait WebPs and every protected file hash is verified
unchanged in `verify-report.json`.

## What is staged

| Item | Identities | Files | Native size | Notes |
|---|---:|---:|---|---|
| New seven-stage identities `studio0003`–`studio0014` | 12 | 84 | 640 x 800 | Stages `a`–`g`; reserved range `studio0003`–`studio1999` |
| Native repaints of `c102_07`–`c102_36` stages `a`/`b`/`c` | 30 | 90 | 640 x 853 | Replacements for the 90 files that were 354 x 472; base originals untouched |
| **Total** | **42** | **174** | | **8,077,104 bytes; 174 unique SHA-256 payloads** |

New identity metadata (ready to append to `PLIB`, not applied):

```json
{"i":"studio0003","g":0,"sk":[6,7],"hc":0,"fh":0,"gl":0,"b":[0,1,2,3,4,5,6],"n":7}
```

All 12 entries are in `catalog-append.json`. Stage targets are ages 22, 28, 38, 48, 60, 70 and 85, which
match the game's seven age bands (`pfBandOf`: under 25, under 35, under 45, under 55, under 65, under 75, 75+).
Stage `d` (age 48) is painted first from text. The other six stages are image-to-image edits of `d` with
the IP-Adapter anchored to `d`, so age does not chain-drift and identity stays fixed. Every stage of one
identity shows the same person, hair style, glasses or facial hair, and clothes. Hair greys or whitens at the
oldest stages. No initials, signatures, text or watermarks are allowed by the prompts or the negative prompt.

`c102_07`–`c102_36` keep their existing catalog metadata and stage letters. Each replacement is a native
640 x 864 model repaint of the original painting, centered-cropped by 11 px vertically to 640 x 853 (the size
of `c102_01`–`c102_06`). The crop is a framing trim, not an upscale. No pixel upscaling was used. Original
hashes are recorded in `manifest.json` and checked again by `apply.py` before a replacement is copied.

## Verification (`verify.py`, result in `verify-report.json`)

* `ok: true`, 0 errors.
* Dimensions: 84/84 new files decode as WebP (VP8) at exactly 640 x 800; 90/90 c102 replacements decode
  at exactly 640 x 853. Original c102 files are still 354 x 472 in the base tree.
* Unique payloads: 174/174 unique SHA-256 in the lane; 0 duplicate bytes; 0 collisions with the 1,456 base
  portrait WebPs.
* Protected base files unchanged: `index.js`, `ch102-art-catalog.js`, `pface.js`, `inventory.json`,
  `launch.cjs` match their `b10b5f6b0` blobs.
* Chronology: new IDs are absent from the `pfChronology` override map, so `pfStages()` uses the default
  `abcdefg` (a youngest to g oldest). For all 30 c102 IDs the base mapping keeps `index(a) < index(b) < index(c)`
  (`deabfcg` or `deafbcg`), and file letters are unchanged.
* Supporting proxy: mean colorfulness is 21.9–48.7, so no file is accidentally grayscale; grayscale/desaturated
  images were rejected and regenerated during production (`studio0004` base).
* Catalogue metadata matches the reviewed art: `studio0010` was changed to `fh: 0` after its final clean-shaven
  render; `studio0004` (`fh: 1`) has a mustache; `studio0005`, `studio0008`, `studio0011` (`gl: 1`) wear glasses.

## Review status

* `review/new-identities.jpg` and `review/new/studioNNNN.jpg`: 12 seven-stage strips, reviewed by eye.
* `review/c102-before-after-1..5.jpg`: all 30 c102 identities, before (enlarged 354 x 472) and after
  (native 640 x 853) for stages a/b/c. `review/c102-native-zoom-*.jpg`: 100% crops for three samples.
* Assistant visual review: 174/174 pass (`review.json`, `manifest.json`). All 174 marks say
  "independent art review pending". No independent human review has been done yet.
* Limitations stated honestly: apparent ages are approximate. All strips read in chronological order, but the
  young end is compressed for some identities (`studio0014a` reads older than 22). The c102 detail is visibly
  sharper at 100%, but fine features differ slightly from the low-resolution originals. No automated or human
  check for resemblance to a real public figure was done; all prompts describe fictional people and name no
  real person.
* Not claimed: gameplay, save, allocator or browser behavior. Those depend on integration, which is not done.

## Integration (deliberately not done here)

1. `python apply.py <disposable_candidate_root> tools/combined/portrait-bulk --apply` copies new studio files
   only into absent targets and replaces c102 files only when the current hash equals the recorded original.
   It does not edit catalogs, inventory or runtime source.
2. Append `catalog-append.json` to `PLIB` in `desktop-preview/assets/portraits/index.js` (append only, no
   existing entry changed).
3. Recompute `desktop-preview/tools/runtime-profile/inventory.json` and the `launch.cjs` inventory pin
   (1,456 -> 1,540 portrait files), then run the existing studio, inventory and browser gates on that exact
   candidate. No release or merge without owner approval.

## Reproduction

Run with the ComfyUI embedded Python (Pillow is installed there) from the repository root, with the local
ComfyUI instance idle on port 8189. Models used are the already installed `sd_xl_base_1.0.safetensors`,
`CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors` and `ip-adapter_sdxl_vit-h.safetensors`. No downloads, no
network calls, no paid service.

```
python tools/combined/portrait-bulk/plan.py . queue.json
python tools/combined/portrait-bulk/generate.py queue.json WORK_DIR tools/combined/portrait-bulk/art
python tools/combined/portrait-bulk/sheets.py . tools/combined/portrait-bulk queue.json
python tools/combined/portrait-bulk/manifest.py tools/combined/portrait-bulk queue.json WORK_DIR/receipts.json tools/combined/portrait-bulk/review.json
python tools/combined/portrait-bulk/verify.py . tools/combined/portrait-bulk queue.json --report tools/combined/portrait-bulk/verify-report.json
```

`generate.py` is resumable and refuses to overwrite a file whose inputs or hash differ from its receipt.
The committed queue uses repo-relative initial images. `plan.py` fixes prompts, seeds, denoise and IP-Adapter
weights per file; `receipts.json` records measured generation time (174 files, 3,253.6 s total on a local
RTX 5070 Laptop 8 GB, 9.4–26.0 s per painting, 28 steps, CFG 6.5, dpmpp_2m/karras) and input hashes.
Raw PNGs stay outside Git (`WORK_DIR/raw`).

## Files

* `plan.py`, `generate.py`, `sheets.py`, `manifest.py`, `verify.py`, `apply.py`: lane tools.
* `queue.json`, `receipts.json`: fixed inputs and generation receipts.
* `art/studio/*.webp` (84), `art/c102/*.webp` (90): staged art.
* `manifest.json`: per-file manifest (dimensions, bytes, SHA-256, inputs, review, apply target).
* `catalog-append.json`: 12 `PLIB` entries for `studio0003`–`studio0014`.
* `review.json`, `review/`: review verdicts and contact sheets.
* `verify-report.json`: automated verification report.

## Next incremental batches

The reserved range continues at `studio0015`. Add identities in `plan.py` (`IDENTITIES`, or pass
`--skip-lo`/`--count`) and repeat the same flow in a new PR. Each batch adds new files only; existing
`studio0003`–`studio0014` art and the base library are never rewritten.
