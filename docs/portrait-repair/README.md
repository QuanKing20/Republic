# PORTRAIT-REPAIR-1219 — repaired painted portrait candidates

Assignment: GitHub issue #65, comment `7874065339`. Branch
`freebuff/portrait-repair-1219`, started from PR #397 exact head
`fa32a28e6b99dd7413ad7ff1ec769f8eed8aedec`.

This is an implementation delivery, not an inventory report. It provides nine
reviewed-stage candidates for seven existing identities in a non-destructive
overlay. It does **not** change `assets/portraits/`, saves, runtime code,
`assets/portraits/index.js`, or any production branch. No paid service, cloud
job, model download or package install was used. No production merge was made.

**Acceptance status:** owner visual acceptance is pending. The notes below are
the agent's visual review and are not owner approval.

## 1. What was repaired

| Identity | Stage | Defect before | Repair after | Before PNG | After PNG |
|---|---|---|---|---|---|
| `cast251` | `e` age 85 | Unwanted hood on head; face/identity drift | Low-denoise repair removes hood from head; gray-brown layered bob and costume drape kept; same face aged naturally | [before](screenshots/before_cast251e.png) | [after](screenshots/after_cast251e.png) |
| `cast253` | `d` age 72 | Age/identity drift; copied signature mark | Low-denoise aging from age-57 anchor; matte wrinkles; tiny copied corner mark inpainted | [before](screenshots/before_cast253d.png) | [after](screenshots/after_cast253d.png) |
| `cast253` | `e` age 85 | Hood-like hair and identity drift | Low-denoise aging from repaired d; long wavy hair with no hood silhouette; same face at 85 | [before](screenshots/before_cast253e.png) | [after](screenshots/after_cast253e.png) |
| `cast103` | `e` age 85 | Head and body scale shrank and shifted right | Geometric crop from original 768x960 raw stage aligns head scale and centering | [before](screenshots/before_cast103e.png) | [after](screenshots/after_cast103e.png) |
| `cast238` | `d` age 72 | Abrupt grey goatee/facial hair | Clean-shaven; broad smile, bald head and facial geometry retained | [before](screenshots/before_cast238d.png) | [after](screenshots/after_cast238d.png) |
| `cast280` | `e` age 85 | Harsh expression and face/structure change | Warm subtle smile restored via smiling c anchor; gray wavy hair, light stubble, same face aged | [before](screenshots/before_cast280e.png) | [after](screenshots/after_cast280e.png) |
| `cast261` | `e` age 85 | Late-stage age/identity drift | Silver-streaked bun, olive jacket and wide cheeks kept; same face aged naturally | [before](screenshots/before_cast261e.png) | [after](screenshots/after_cast261e.png) |
| `cast127` | `d` age 72 | Age/identity drift, gaunter face | Low-denoise natural aging from age-57 anchor; same face and bun, navy suit retained | [before](screenshots/before_cast127d.png) | [after](screenshots/after_cast127d.png) |
| `cast127` | `e` age 85 | Age/identity drift, gaunter face; late-stage artifacts | Low-denoise aging from repaired d; silver-gray bun, composed expression, matte skin at 85 | [before](screenshots/before_cast127e.png) | [after](screenshots/after_cast127e.png) |

Individual stage screenshots are the actual game Office screen at `1440x900`,
fixed seed `1219`, same character name/identity/office. Before and after differ
only by the overlay asset response. The complete hashes, prompts, seeds,
denoise, anchor provenance and model hashes are in
[`receipts.json`](receipts.json); the capture details are in
[`capture-report.json`](capture-report.json).

## 2. Full five-stage strips (actual game renderer tiles)

Each strip combines five portraits cropped from the actual game Office screen
at the fixed viewport, seed and identity. The tile sizes are device scale 2
from the real game renderer; the layout and labels are a review sheet.

| Identity | Current original strip | Repaired overlay strip |
|---|---|---|
| `cast251` | [before](screenshots/before_cast251_strip.png) | [after](screenshots/after_cast251_strip.png) |
| `cast253` | [before](screenshots/before_cast253_strip.png) | [after](screenshots/after_cast253_strip.png) |
| `cast103` | [before](screenshots/before_cast103_strip.png) | [after](screenshots/after_cast103_strip.png) |
| `cast238` | [before](screenshots/before_cast238_strip.png) | [after](screenshots/after_cast238_strip.png) |
| `cast280` | [before](screenshots/before_cast280_strip.png) | [after](screenshots/after_cast280_strip.png) |
| `cast261` | [before](screenshots/before_cast261_strip.png) | [after](screenshots/after_cast261_strip.png) |
| `cast127` | [before](screenshots/before_cast127_strip.png) | [after](screenshots/after_cast127_strip.png) |

## 3. Non-destructive overlay and asset hashes

The overlay has only these nine WebP files under
`docs/portrait-repair/overlay/assets/portraits/`; all are 640x800 RGB WebP,
quality 90, method 6. The original assets remain byte-identical in
`assets/portraits/`.

| Overlay file | Old SHA-256 | New SHA-256 |
|---|---|---|
| [`cast251e.webp`](overlay/assets/portraits/cast251e.webp) | `e68e08c3ae884548d888d0d9889cc5cb5de478f5360524ce5a687166eaa529a2` | `ebcd8859e53f324c9cbe98208afd503ff97c8daccca8acc6fa65fef4b6847699` |
| [`cast253d.webp`](overlay/assets/portraits/cast253d.webp) | `a6f4b22a9f9bfcb26afcc990df8f5180846eb0199ef0d1dace530fa161a45d1b` | `6b4b7bdf240f3d978e9bdeb1ccc376fabd03d4fcd9a8d5dafe7717cb366e79df` |
| [`cast253e.webp`](overlay/assets/portraits/cast253e.webp) | `f5d421f822657704ff88a8dbd5f5bfd8f14d2e17eb832afaf6c5706039ab0f77` | `956ce55a2acdabd4262d4c7107615235d5242de29584ef38e675a10e5b8029f0` |
| [`cast103e.webp`](overlay/assets/portraits/cast103e.webp) | `feb8f7978125e825ad8212567e009fbdfe133b2ace1aa4181601922fc5b8c29f` | `3fb97ba32376736fa20a28d6ed950c9e9d74c22634f3a2dd3b2dc7938a057520` |
| [`cast238d.webp`](overlay/assets/portraits/cast238d.webp) | `652933bcdfb238dd3ab60cc9fe630853fcd3bef7b8ba5776511e04a5171d386e` | `93689ef309a35b73f90a2b68d591f81f97af86a1430379de1cd70b9af479b6c9` |
| [`cast280e.webp`](overlay/assets/portraits/cast280e.webp) | `c77707e2d2099094ac133928f3a050c111a03bdda0b10e1862f30bd254280393` | `526036d1554ef93cb6fb3a44fc6a84cb2898b8d44d7f1745203e551699e8b5f9` |
| [`cast261e.webp`](overlay/assets/portraits/cast261e.webp) | `8b5119c79cd0f4c26e2ffe0980366df617e7722e0ce50fb93fe0458c7e23cf3f` | `9252b88278c0dc0d1a87a746d79df210e32c2a09bcfab2017a31a20564027a1d` |
| [`cast127d.webp`](overlay/assets/portraits/cast127d.webp) | `fcbf4d52deeda8d81340b6f601132d9abf6ec79830a2c3086c1f40f1a6d87941` | `b86f0675c819617dd766e1b2164b17592dfccb4f31287cc34ad80841cc06f3f0` |
| [`cast127e.webp`](overlay/assets/portraits/cast127e.webp) | `f6a36dfdb4e9bc53aa62639834ae710cd4a818af84646cbe68fcf644dc781ef0` | `5d519f71eb94766afe16f160867a3a027dfc12306f02d719f092e24e8d5faad6` |

Byte counts, luminance, clean raw final PNGs under [`raw/`](raw/), model
weight hashes, anchor/init hashes and prompts are in
[`receipts.json`](receipts.json).

## 4. Provenance and method

- **Existing local weights (no download/install):** ComfyUI 0.47.0 portable
  with its existing embedded Python 3.13.14 / torch 2.14.1+cu130. New local
  API instance on `http://127.0.0.1:8189`; the old PID 31024 on port 8188 was
  unreachable and was left alone.
- **Model stack:** `sd_xl_base_1.0.safetensors` + `ip-adapter_sdxl_vit-h.safetensors`
  + `CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors` (hashes in receipts).
  Workflow: checkpoint loader, IP-Adapter Advanced with CLIP vision, 640x800
  VAE-encoded init image, 30-34 step `dpmpp_2m`/Karras sampler, CFG 5.0-6.0,
  denoise 0.34-0.42, IP-Adapter linear weight 0.22-0.44. Low-denoise passes
  preserve the matte painted texture, clothing and background while aging the
  face; high-IP-Adapter first-pass variants were rejected.
- **Reference anchors and init images:** adjacent stages of the same identity
  from the original catalog. `cast253e` and `cast127e` use the repaired `d`
  stage as both anchor and init; `cast280e` uses the smiling `c` stage as
  anchor with `d` as init to restore expression continuity. Exact anchor/init
  SHA-256 values are in receipts.
- **Source factory files:** original stages come from the preserved
  `Portrait-Lab-Factory-V6` batches 09, 11, 20, 21, 22 and 24. Old game
  assets match their framed factory WebP, where checked in receipts.
- **`cast103e`:** no generative model; cropped original 768x960 raw
  `batch-09/raw/cast103-85.png` at `(68,0)-(768,875)` (700x875, 4:5) and
  resized with LANCZOS to 640x800. Face-width fraction moves from .366 to
  .401 and center x from .549 to .505, matching adjacent `d` (~.399 / ~.500).
- **Post-processing:** only two local Telea inpaints (radius 5) remove copied
  signature strokes at the bottom-right corner of `cast253d` (179 detected
  pixels, x515..575, y740..795) and `cast253e` (58 pixels, x510..585,
  y745..798); no recolor, mirror or identity ID change.
- **Rejected variants:** the first high-IP-Adapter pass (weight 0.78-0.84,
  denoise 0.46-0.52) showed glossy skin, vertical background panels and
  cheek/neck crack artifacts when viewed in larger strips; it was replaced by
  the low-denoise pass. `cast253d` v7/v8, `cast253e` v10/v11 and `cast127e`
  v10/v12 were rejected for background panels, gloss or rosy blotches;
  `cast127e` v11 was selected.
- **Style:** warm muted taupe/dark painted backgrounds, matte brushwork,
  head-and-shoulders editorial political portrait presentation. No bright
  new background, cartoon, photographic or 3D look was accepted.
- **Agent visual check:** all seven final five-stage strips above and larger
  crops were reviewed by the agent after regeneration. The owner must still
  review the PNGs above; identity preservation is a visual judgment, not
  biometric verification, and no claim of perfection is made.

## 5. Coverage, duplicates, saves and parity

- Identities: **100 before, 100 after overlay** (only existing IDs; **0 new
  identities**; CH102 coverage extension left separate).
- Stages: **500 before, 500 after overlay**; **9 repaired stages**.
- Unique payloads across the resulting 500 WebPs: **500**; duplicate payload
  groups: **0**.
- `assets/portraits/index.js` unchanged (SHA-256
  `845beb2399ca42eee0d10f0328d21b75a615e47661ce73e1c447e2e4c81a597a`).
- Original `assets/portraits/*.webp` unchanged; no save slot or file touched.
- Save/load parity in the real game: **14 checks** (7 identities x before and
  after), all pass: save text reloads with the same `app.pid`, same appearance
  snapshot and same stage filename (`capture-report.json`).
- Overlay requests: **0** in before capture, **all 9** overlay files served in
  after capture; screenshots are 18 individual before/after PNGs and 14 strip
  PNGs. No ZIP files.

## 6. Reproduction

From the repository root (Windows Git Bash shown):

```bash
# Re-run the real-game screenshot capture (uses the committed overlay only).
node tools/portraits_ai/portrait-repair/capture_screenshots.js

# Rebuild receipts from committed overlay + capture report + preserved local model files.
"/d/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe" \
  tools/portraits_ai/portrait-repair/build_receipts.py
```

`build_receipts.py` also reads the local preserved weights under
`D:/Documents/Republic/ComfyUI_windows_portable_nvidia` to record their
SHA-256 values. The capture script does not need ComfyUI, does not write to
`assets/portraits`, and uses a temporary HTTP server plus Playwright routing
for the overlay.

## 7. Integration hold

Do not copy the overlay into `assets/portraits/` yet. Owner visual acceptance
of these PNGs and the mandatory existing gates are still required before any
curated integration. This branch is intended for review as a draft only; no
production merge was performed.
