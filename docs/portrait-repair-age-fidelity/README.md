# PORTRAIT-AGE-FIDELITY-1219 — age-fidelity revisions of the portrait repairs

Assignment: GitHub issue #65, comment `7875173635` (PORTRAIT-AGE-FIDELITY-1219).
Branch `freebuff/portrait-age-fidelity-1219`, started from exact PR #407 head
`50ac4d49b031116c5ee8aa10c191e7b0e7657db2`. This is a candidate-only draft.

- **Previous candidates are preserved unchanged** in `docs/portrait-repair/`
  (branch `freebuff/portrait-repair-1219`, head `50ac4d49`).
- **Original assets are untouched**: `assets/portraits/*.webp` and
  `assets/portraits/index.js` are byte-identical. No save file, runtime code,
  live portrait catalog, selector, CH102 overlay or CH107 branch was touched.
- **No downloads, installs, paid services or additional spending** were used;
  only the existing local ComfyUI 0.47.0 portable instance on port 8189 and its
  existing SDXL base + IP-Adapter Plus + CLIP vision weights were reused.
- **Acceptance status:** owner visual approval is pending. Machine checks pass;
  machine validation does not certify artwork. No production merge was made.

## 1. What changed from the first repair candidates

Every revised stage uses the **original older game asset as the init image** and
restricts generation to a localized paint mask. Pixels outside the mask are
composited back from the original stage, so original age cues, face shape, hair,
costume and brush texture are protected instead of repainting from a younger
anchor.

| Stage | Age | Variant | Revision | Original PNG | First repair PNG | Revised PNG | Owner review sheet |
|---|---|---|---|---|---|---|---|
| `cast251e` | 85 | `revC` | Original 85 init; hood/head mask replaced with silver-streaked layered bob; original aged face, neck and costume drape preserved; small generated necklace artifact cleaned | [before](screenshots/before_cast251e.png) | [first](../portrait-repair/screenshots/after_cast251e.png) | [after](screenshots/after_cast251e.png) | [review](screenshots/review_cast251.png) |
| `cast280e` | 85 | `revE` | Original 85 init; only a small mouth/cheek-corner mask relaxed the mouth slightly; original gray hair, forehead/eye wrinkles and matte skin preserved | [before](screenshots/before_cast280e.png) | [first](../portrait-repair/screenshots/after_cast280e.png) | [after](screenshots/after_cast280e.png) | [review](screenshots/review_cast280.png) |
| `cast253d` | 72 | `revA` | Original 72 init; face-skin mask at low denoise keeps original face geometry and age lines; copied signature mark cleaned | [before](screenshots/before_cast253d.png) | [first](../portrait-repair/screenshots/after_cast253d.png) | [after](screenshots/after_cast253d.png) | [review](screenshots/review_cast253.png) |
| `cast253e` | 85 | `revB` | Original 85 init; hair-only revision adds silver-gray waves; hair-pixel recomposite keeps original aged face, neck, jacket and background exact | [before](screenshots/before_cast253e.png) | [first](../portrait-repair/screenshots/after_cast253e.png) | [after](screenshots/after_cast253e.png) | [review](screenshots/review_cast253.png) |
| `cast103e` | 85 | retained-first | No new generation; non-generative crop from the first candidate is retained unchanged and only refined if meaningful (not needed) | [before](screenshots/before_cast103e.png) | [first](../portrait-repair/screenshots/after_cast103e.png) | [after](screenshots/after_cast103e.png) | [review](screenshots/review_cast103.png) |
| `cast238d` | 72 | `revA` | Original 72 init; localized moustache/mouth/goatee mask only, clean-shaven with broad smile; original forehead, eyes and suit preserved | [before](screenshots/before_cast238d.png) | [first](../portrait-repair/screenshots/after_cast238d.png) | [after](screenshots/after_cast238d.png) | [review](screenshots/review_cast238.png) |
| `cast261e` | 85 | `revA` | Original 85 init; hair-only revision adds silver-gray streaks to the updo; hair-pixel recomposite keeps original aged face, olive jacket and background exact | [before](screenshots/before_cast261e.png) | [first](../portrait-repair/screenshots/after_cast261e.png) | [after](screenshots/after_cast261e.png) | [review](screenshots/review_cast261.png) |
| `cast127d` | 72 | `revA` | Original 72 init; face-skin mask preserves original angular aged structure with matte finish; bun, navy suit and background exact | [before](screenshots/before_cast127d.png) | [first](../portrait-repair/screenshots/after_cast127d.png) | [after](screenshots/after_cast127d.png) | [review](screenshots/review_cast127.png) |
| `cast127e` | 85 | `revB` | Original 85 init; light bun/hairline revision adds silver-gray detail; hair-pixel recomposite keeps original aged face, suit and background exact | [before](screenshots/before_cast127e.png) | [first](../portrait-repair/screenshots/after_cast127e.png) | [after](screenshots/after_cast127e.png) | [review](screenshots/review_cast127.png) |

Full five-stage strips from the actual game renderer:
`strip_original_<id>.png`, `strip_first_<id>.png`, `strip_revised_<id>.png`,
and the three-row side-by-side `review_<id>.png` under
[`screenshots/`](screenshots/). The strips use identical viewport (`1440x900`),
device scale `2`, seed `1219`, identity and office state; only the stage image
changes.

### Honest limitations and retain-original options

- **`cast280e`**: the revision is intentionally subtle (relaxed mouth, not a
  broad smile). Stronger edits in this session produced a white chin patch or
  goatee artifact and were rejected. Retaining the stern original 85 asset is
  also a valid owner choice.
- **`cast253e`, `cast261e`, `cast127e`**: the original 85 assets already carry
  distinct aging; the revised candidates add gray-hair detail without de-aging
  the face. Retaining the original asset is a defensible alternative if the
  owner prefers no hair change.
- **`cast253d`, `cast127d`**: a specular forehead highlight from the original
  painting remains; the edits are conservative and keep the original older
  facial structure rather than smoothing it.
- **`cast238d`**: the lower face is smoother than the original wrinkled chin,
  though it keeps the original upper-face age lines and reads older than the
  first repair.
- **`cast251e`**: hair around the protected face is newly painted; the owner
  must judge whether the bob silhouette fits the identity. The costume drape is
  the original 85 garment.
- Visual notes in [`selection.json`](selection.json) and
  [`receipts.json`](receipts.json) are agent review notes, not owner approval.

## 2. Exact hashes tied to stage variants

| Stage | Variant | Original SHA-256 | First candidate SHA-256 | Revised SHA-256 | Revised bytes |
|---|---|---|---|---|---|
| `cast251e` | `revC` | `e68e08c3ae884548d888d0d9889cc5cb5de478f5360524ce5a687166eaa529a2` | `ebcd8859e53f324c9cbe98208afd503ff97c8daccca8acc6fa65fef4b6847699` | `2821c964bd04a7c8155c7a992179cee24d8b051354b99d3d8e40084df2dc6e0c` | 33250 |
| `cast280e` | `revE` | `c77707e2d2099094ac133928f3a050c111a03bdda0b10e1862f30bd254280393` | `526036d1554ef93cb6fb3a44fc6a84cb2898b8d44d7f1745203e551699e8b5f9` | `ec410141961231ea515e20de48b619460275367150f4bf9123fa9363846478cf` | 33796 |
| `cast253d` | `revA` | `a6f4b22a9f9bfcb26afcc990df8f5180846eb0199ef0d1dace530fa161a45d1b` | `6b4b7bdf240f3d978e9bdeb1ccc376fabd03d4fcd9a8d5dafe7717cb366e79df` | `58632d76a976f495c76c50006086890c978482c68b9a4ffc66668afdf26f9856` | 28932 |
| `cast253e` | `revB` | `f5d421f822657704ff88a8dbd5f5bfd8f14d2e17eb832afaf6c5706039ab0f77` | `956ce55a2acdabd4262d4c7107615235d5242de29584ef38e675a10e5b8029f0` | `ea71dcd5b7e605043ded45ac42d680bb33f682f2d65a8b861e92b5326bd49471` | 33126 |
| `cast103e` | retained-first | `feb8f7978125e825ad8212567e009fbdfe133b2ace1aa4181601922fc5b8c29f` | `3fb97ba32376736fa20a28d6ed950c9e9d74c22634f3a2dd3b2dc7938a057520` | `3fb97ba32376736fa20a28d6ed950c9e9d74c22634f3a2dd3b2dc7938a057520` | 33182 |
| `cast238d` | `revA` | `652933bcdfb238dd3ab60cc9fe630853fcd3bef7b8ba5776511e04a5171d386e` | `93689ef309a35b73f90a2b68d591f81f97af86a1430379de1cd70b9af479b6c9` | `2be9b0fca0f90c9cde08bf6010ece26dd460c87fd66e068c1cb91ba1c2803173` | 24454 |
| `cast261e` | `revA` | `8b5119c79cd0f4c26e2ffe0980366df617e7722e0ce50fb93fe0458c7e23cf3f` | `9252b88278c0dc0d1a87a746d79df210e32c2a09bcfab2017a31a20564027a1d` | `eb7419c48fd518bec4ca921be2a11c035d0710194256b93328db6c3cfb4c698c` | 26974 |
| `cast127d` | `revA` | `fcbf4d52deeda8d81340b6f601132d9abf6ec79830a2c3086c1f40f1a6d87941` | `b86f0675c819617dd766e1b2164b17592dfccb4f31287cc34ad80841cc06f3f0` | `f3c32818b3e528723a1df616ee923eb534e48773d190c90dbfb49d083f5d90bc` | 22316 |
| `cast127e` | `revB` | `f6a36dfdb4e9bc53aa62639834ae710cd4a818af84646cbe68fcf644dc781ef0` | `5d519f71eb94766afe16f160867a3a027dfc12306f02d719f092e24e8d5faad6` | `16198927f6e217732f2f3751dcb8d725adebd16df38c4d8d62eb998cafb9d2b2` | 23550 |

Raw final PNGs (640x800 RGB) are in [`raw/`](raw/); overlay WebPs (quality 90,
method 6) are in
[`overlay/assets/portraits/`](overlay/assets/portraits/). Full model weight
hashes, prompts, seeds, denoise, IP-Adapter weight, mask coverage, anchor/init
hashes, luminance, postprocessing counts and rejected variants are in
[`receipts.json`](receipts.json).

## 3. Method and provenance

- **Model stack (existing local weights only):**
  `sd_xl_base_1.0.safetensors` (6,938,078,334 B, SHA-256
  `31e35c80fc4829d14f90153f4c74cd59c90b779f6afe05a74cd6120b893f7e5b`),
  `ip-adapter_sdxl_vit-h.safetensors` (847,517,512 B, SHA-256
  `3f5062b8400c94b7159665b21ba5c62acdcd7682262743d7f2aefedef00e6581`),
  `CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors` (2,528,373,448 B, SHA-256
  `6ca9667da1ca9e0b0f75e46bb030f7e011f44f86cbfb8d5a36590fcd7507b030`).
- **Masked workflow:** `LoadImage(anchor, init, mask)` -> `ImageToMask(red)` ->
  `VAEEncode(init)` -> `SetLatentNoiseMask` -> `IPAdapterAdvanced` (CLIP vision,
  IP-Adapter Plus) -> `KSampler` (`dpmpp_2m`, `karras`) -> `VAEDecode` ->
  `SaveImage`. The original older stage is always the init image; the adjacent
  stage is only a weak IP-Adapter reference (weights 0.28-0.45). Mask coverage
  is 1.4%-35.7% depending on stage; pixels outside the mask are copied from the
  original stage before WebP encoding.
- **Hair recomposite:** for `cast253e` (revB), `cast261e` (revA) and
  `cast127e` (revB), the final raw composites the generated pixels only inside
  the original dark-hair pixel mask (luminance < 95 within the revision mask,
  dilated 13 px, 2 px feather). This keeps the original background, face and
  costume exact and removes a generated background halo.
- **Local cleanup:** Telea inpaint (radius 5) removed the generated necklace
  artifact on `cast251e` (x398..442, y516..568; 1695 mask pixels cleaned), the
  copied signature on `cast253d` (x510..640, y735..800; 760 mask pixels), and a
  corner check on `cast253e` (x500..640, y735..800; 158 mask pixels). No
  recolor, mirror or identity ID change.
- **Rejected variants:** `cast251e` revA/revB left a top hood cap and necklace;
  `cast280e` revA-D produced a white chin patch/goatee or little expression
  change; `cast253e` revA changed lips and left a halo; `cast238d` revB
  regenerated a white goatee; `cast127e` revA produced a shiny smooth bun and
  halo. Parameters are recorded in the generation spec and summary notes are in
  [`selection.json`](selection.json).

## 4. Reusable quality gate: machine checks vs visual judgment

Run `node tools/portraits_ai/portrait-repair/agefid_quality_gate.js`, which
writes [`quality-gate.json`](quality-gate.json). It performs 19 **machine
checks** on measurable facts:

1. exact stage coverage (100 identities, 500 stages, no missing/unparsed files);
2. `assets/portraits/index.js` unchanged;
3. first candidates preserved (hashes match `docs/portrait-repair/receipts.json`);
4. original assets byte-identical to the pinned baseline;
5. first capture evidence preserved;
6. overlay inventory exactly the 9 repaired stages (no new IDs);
7. distinct payloads: 500 unique resulting payloads, 0 duplicate groups, 9
   unique revised overlays;
8. changed-stage inventory: 9 stages differ from original; 8 differ from first;
   `cast103e` retained from first;
9. non-empty file sizes;
10. image decode in Chromium for all 518 files (500 originals + 9 first + 9
    revised): valid 4:5 images; all overlays are 640x800 (four pre-existing
    legacy non-cast `unique05` originals are smaller and unchanged);
11. 18 individual before/after PNGs exist with matching hashes and size;
12. 21 five-stage strips exist and hash-match;
13. 7 side-by-side review sheets exist and hash-match;
14. real-UI Save/Continue proof (3 identities);
15. candidate overlay requests: 0 in original pass, all 9 in first and revised
    passes;
16. candidate overlay served bytes match expected SHA-256 for all 9 files;
17. synthetic stage parity checks labelled as synthetic (not natural aging);
18. capture report `ok: true`, no errors;
19. selection documents every stage's variant and axes.

**Visual judgment is separate.** `visualReview.machineCertified` is `false`,
`ownerAcceptance` is `pending`, and the report states that no visual score
automatically certifies artwork. Manual notes cover crop/scale continuity, age
progression (face detail/hair/skin, not stereotypes or a numeric biological
age score), identity continuity, painterly texture, unintended
accessory/artifact checks and owner side-by-side review. A regression test
`tests/portrait-age-fidelity.test.js` runs the gate and verifies both the
machine checks and this separation.

## 5. Real UI save/Continue proof

The new capture script `agefid_capture.js` performs an isolated **real UI**
Save/Continue test for three representative repaired identities:

| Identity | Stage | Age | Flow | Result |
|---|---|---|---|---|
| `cast251` | `cast251e` | 85 | open Save & Load drawer -> select slot 2 -> click **Save** -> reload page -> main menu **Continue** | exact `[G,R]` state, `app.pid` `cast251`, age 85, file `cast251e`, slot text equals before-save text |
| `cast280` | `cast280e` | 85 | same real UI flow | exact state, `pid` `cast280`, age 85, file `cast280e` |
| `cast238` | `cast238d` | 72 | same real UI flow | exact state, `pid` `cast238`, age 72, file `cast238d` |

For each identity the report verifies the saved slot metadata (`rpm2`), exact
`JSON.stringify([G,R])` before/after equality, same `G.me.app` JSON, same
`app.pid`, same `ageFor(G.me)`, same `pfFile(G.me)`, expected rendered image
file/natural size `640x800`, and that the overlay response served the exact
expected WebP bytes (SHA-256 match). Screenshots of the save drawer, main menu
and loaded Office screen are in `screenshots/ui_*`. The earlier synthetic
direct `newGame`/age/quarter stage snapshots remain labelled as synthetic in
`capture-report.json` and are not claimed as natural career aging.

## 6. Coverage, duplicates and preservation

- 100 identities / 500 stages before and after overlay; **0 new identities**;
  **9 overlaid stages**, 8 revised from first, `cast103e` retained unchanged.
- Resulting 500 payloads: **500 unique**, **0 duplicate groups**.
- `assets/portraits/index.js` SHA-256 unchanged
  (`845beb2399ca42eee0d10f0328d21b75a615e47661ce73e1c447e2e4c81a597a`).
- Original assets, saves, runtime code, live catalog and first-repair evidence
  untouched.

## 7. Reproduction

From the repository root (Windows Git Bash shown):

```bash
# Re-run the real-game screenshot capture and real-UI save/Continue proof.
node tools/portraits_ai/portrait-repair/agefid_capture.js

# Re-run the machine quality gate.
node tools/portraits_ai/portrait-repair/agefid_quality_gate.js

# Rebuild receipts (needs existing local weights for hash verification).
"/d/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe" \
  tools/portraits_ai/portrait-repair/build_agefid_receipts.py

# Regression test for the gate and artifacts.
node --test tests/portrait-age-fidelity.test.js
```

Optional generation (needs the existing local ComfyUI instance on port 8189):

```bash
"/d/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe" \
  tools/portraits_ai/portrait-repair/agefid_revise.py cast251e --variant revC
```

## 8. Integration hold

Do **not** copy this overlay into `assets/portraits/` yet. Owner visual
acceptance of the individual before/after PNGs and review sheets, and the
mandatory repository gates, are required before any curated integration. This
branch is intended as a candidate-only draft; no production merge was made.
