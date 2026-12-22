# CH145 demand-led portrait families (civic4304, civic4305)

Base pin: exact `aa9614abc6947886206272fddb882d678404b88d` (#600).
Branch: `freebuff/ch145-coverage-art-1222`.
Status: **staged only; independent art review pending.** No runtime, catalog,
inventory, launcher, existing portrait or shared metadata change. No paid
services, no downloads, no production merge.

## Coverage recheck (actual runtime at exact pin)

`coverage.cjs` loads the real `desktop-preview` scripts in a Node VM, runs
eight seeded career fixtures (OH/D/7, OH/R/19 replaced by AL/R/95, CA/D/71,
TX/R/43, TX/D/55, CA/R/17, NE/R/43, AL/D/19) and aggregates every
`pid75Roster()` look by `presentation:skinTone:libraryHairGroup:facialHair:glasses`.
Exact entries are catalog entries with `pfCost(look, entry) === 0`.

Runtime catalog at the pin: 233 identities (PFL). Total requests: 5,983 across
175 groups. Highest unmet requests by gap include feminine light brown hair
(285 vs 18), feminine light-medium brown hair (226 vs 20), feminine light black
hair (197 vs 15), and the two dispatched groups:

| Group | Appearance request | Demand | Exact at pin | Gap | Staged exact addition | Projected exact |
|---|---|---:|---:|---:|---:|---:|
| `0:5:1:0:0` | feminine, medium-dark skin (5), brown hair, no facial hair, no glasses | 166 | 5 | 161 | +1 (`civic4304`) | 6 |
| `0:3:2:0:0` | feminine, light-medium skin (3), red hair, no facial hair, no glasses | 95 | 2 | 93 | +1 (`civic4305`) | 3 |

Both named requests remain accurate on the exact pin. Per-fixture demand and
full per-group ordering are in `coverage.json`. Demand is summed over fixtures
and is not a disjoint quota.

## Staged families

Seven chronological stages per family, stage letters `abcdefg` (a youngest,
g oldest), default chronology map unchanged. Metadata describes the planned
and visually checked traits, not an assumed ethnicity:

- `civic4304`: `{"i":"civic4304","g":0,"sk":[5],"hc":1,"fh":0,"gl":0,"b":[0,1,2,3,4,5,6],"n":7}`.
  Target ages a 22, b 28, c 38, d 48, e 60, f 70, g 85. Medium-dark brown skin,
  brown hair (a-e), gray hair (f), white-gray hair (g), brown eyes, burgundy
  blazer over cream blouse, no glasses, no facial hair.
- `civic4305`: `{"i":"civic4305","g":0,"sk":[3],"hc":2,"fh":0,"gl":0,"b":[0,1,2,3,4,5,6],"n":7}`.
  Target ages a 22, b 28, c 38, d 48, e 60, f 70, g 85. Light-medium warm skin
  with light freckles, copper-red hair (a-e), white-gray hair (f, g), green
  eyes, forest-green blazer/cardigan over cream blouse, no glasses, no facial
  hair.

### Final accepted frames (native 640x800 WebP VP8, q90/m6)

| Frame | Target age | Bytes | SHA-256 | GPU s |
|---|---:|---:|---|---:|
| `proposals/civic4304a.webp` | 22 | 44248 | `fd6bba40f0363802af0ac7505557fbc32dc4c65941e12ec5c330f38db9c8ee9e` | 18.25 |
| `proposals/civic4304b.webp` | 28 | 49898 | `913b682b27788729162079b8deba414c567967e7003a6d98edf73cb272cfae2e` | 18.15 |
| `proposals/civic4304c.webp` | 38 | 53614 | `582c5b87969744a10e63248d5dd38eca7b2572005cb485a097bedce70a6c69dd` | 18.18 |
| `proposals/civic4304d.webp` | 48 | 35948 | `5ef0d7692f5300e9bae54e8b8c39b1fc390da0056191ed79b3215938479fc64e` | 10.74 |
| `proposals/civic4304e.webp` | 60 | 45936 | `2b8baece427956d2117ebd08ceeec22787f1e7d4f34ccf37d1bc2cccd8de7397` | 18.20 |
| `proposals/civic4304f.webp` | 70 | 43462 | `fdc59583bf49d7ec99001e331e1c086744d9d399bec4521bffe08acdb486f25b` | 18.19 |
| `proposals/civic4304g.webp` | 85 | 77894 | `32b17fb3e444ee4ba1f8461533e284a53be216325c8b9f35859950c7f753842c` | 21.25 |
| `proposals/civic4305a.webp` | 22 | 48044 | `11c5e7c2ed3c6ae2190a3ce30564ee1f2c3ee0f44c0cc40ffcd6fe192b2603a7` | 18.19 |
| `proposals/civic4305b.webp` | 28 | 57022 | `73bc301c150da724f545e5ebaad15a26840686d7460ef75b34d1b193d25a30c4` | 18.25 |
| `proposals/civic4305c.webp` | 38 | 53386 | `43374283bad6ed9c2082f5267fdb928488f8a5fc2037e9016ae3e3ef37b01e7e` | 18.20 |
| `proposals/civic4305d.webp` | 48 | 41086 | `3970956da64fd055b7c7886fe3be05fc0dbe41083541437a2724d6017aae1901` | 10.64 |
| `proposals/civic4305e.webp` | 60 | 47272 | `10f1937d99057fccf61bdb0352f8369924dd2bf38178939e8252a7596f76b422` | 18.20 |
| `proposals/civic4305f.webp` | 70 | 40338 | `e48ab3524601f3c605ee6bf2d59e28914c6fe114550a42e1ff744da73916263a` | 18.25 |
| `proposals/civic4305g.webp` | 85 | 39310 | `a77f8a61404b6a1d918dfdcd26f6b7d71dd473850120a01e31746fd8cf4b45be` | 19.72 |

Total accepted bytes: 677,458. Provenance for every frame (prompt, negative,
seed, IP anchor hash, raw PNG hash and size, crop, settings, timing, queue
wait) is in `manifest.json` and `receipts.json`.

## Settings and provenance

- Installed local ComfyUI `0.47.0` on shared port 8189; one queued job at a
  time; generator waits for an empty queue before each submission.
- Models: `sd_xl_base_1.0.safetensors`, ViT-H CLIP vision
  `CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors`, ViT-H IP-Adapter
  `ip-adapter_sdxl_vit-h.safetensors`; no downloads, no paid service.
- Fixed quality: 28 steps, CFG 6.5, `dpmpp_2m`/`karras`, native 640x800
  (typical latent 640x800, full frame, crop `[0,0,640,800]`), WebP VP8
  quality 90 / method 6, no upscaling.
- Stage d is a text-to-image base; a anchors to d; b/c anchor to a; e/f/g
  anchor to d (IP-Adapter weights a 0.45, b 0.40, c 0.46, e 0.40, f 0.22,
  g 0.14 for civic4304 and 0.15 for civic4305).
- Raw PNGs and per-pass receipt files stay outside Git in
  `D:/Documents/Republic/Portrait-Coverage-145/work/`.

## Generation and QA attempts

- Pipeline passes 1-3: 30 generated images, 577.08 GPU exec s, 0.35 s total
  shared-queue idle wait, 0 failed jobs. Accepted: the 14 frames above.
- Defects found by assistant visual QA and fixed:
  - Pass 1 `civic4304`: skin rendered too light for medium-dark metadata; all
    seven frames regenerated with stronger medium-dark brown skin descriptors
    and fairness negatives.
  - Pass 1 `civic4305`: hair rendered brown, not red, and `g` kept dark hair;
    all seven regenerated with copper-red descriptors and per-stage hair
    negatives.
  - Pass 2 `civic4304g`: wardrobe/framing drifted to beige cardigan; replaced
    by regenerated `civic4304g` with burgundy blazer and matching framing.
  - Pass 2 `civic4305g`: white-hair prompt still produced dark hair; replaced
    by regenerated `civic4305g` with white wavy hair, green blazer/cardigan
    and aged face.
- Exploratory trait/QA tests outside the accepted pipeline: 12 images, 196.67
  s (2 skin/hair tests, 3 skin-tone prompt tests, 5 oldest-frame candidates,
  2 more oldest-frame candidates). Total generated across all attempts: 42
  images, 773.75 GPU exec s.

## Previews

- `review/contact-review.jpg`: combined contact sheet with ladders,
  120x150 and 48x60 thumbnails.
- `review/civic4304-ladder.jpg`, `review/civic4305-ladder.jpg`.
- `review/thumbnails-120x150.jpg`, `review/thumbnails-48x60.jpg`.

## Machine verification

`node tools/combined/portrait-ch145-coverage/verify.cjs` reports:

> PASS CH145: 2 staged seven-age families, 14 native 640x800 WebP frames,
> unique payloads, no active collision, staged-only metadata exact for both
> requested groups, coverage delta +1 exact each, only new staging folder
> changed.

It checks: manifest/receipt hashes, bytes, WebP VP8 signature and native
640x800 dimensions, 4:5 ratio, full-frame crop bounds, no upscaling, unique
payloads among the 14 and against all 1,883 active `desktop-preview` WebPs
(1,883 runtime files; also 500 legacy `assets/portraits` files), staging ids
absent from active PFL, `pfStages()` returns `abcdefg`, `pfCost()` is 0 for
both requested looks, `coverage.json` matches the runtime and projects exact
+1 for each group, and only `tools/combined/portrait-ch145-coverage/` changed
versus pin `aa9614ab`.

Coverage receipts were regenerated with:

```bash
node tools/combined/portrait-ch145-coverage/coverage.cjs . tools/combined/portrait-ch145-coverage/coverage.json
```

## Holds

- Independent art review is required for all 14 frames; no self-approval.
  Assistant visual QA found: early 22/28/38 transitions are subtle in both
  families; `civic4305d/e` wears a variant updo; the f-to-g late-age step is
  modest; `civic4304g` has different earrings and a jeweled blazer detail.
- Staged assets are not active in any runtime catalog. Promotion needs a
  separate catalog/inventory change and review.
- No changes to open PRs #595, #597, #598, #599, #601 or their staged art.

## Reproduce

```bash
PY="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
REPO="D:/Documents/Republic/Republic-worktrees/freebuff-ch145-coverage-art-1222"
WORK="D:/Documents/Republic/Portrait-Coverage-145/work/repro"
"$PY" "$REPO/tools/combined/portrait-ch145-coverage/plan.py" "$REPO/tools/combined/portrait-ch145-coverage/queue.json"
"$PY" "$REPO/tools/combined/portrait-ch145-coverage/generate.py" \
  "$REPO/tools/combined/portrait-ch145-coverage/queue.json" "$WORK" "$REPO/tools/combined/portrait-ch145-coverage/proposals" --port 8189
"$PY" "$REPO/tools/combined/portrait-ch145-coverage/build_evidence.py" --repo "$REPO" --work "$WORK"
node "$REPO/tools/combined/portrait-ch145-coverage/coverage.cjs" "$REPO" "$REPO/tools/combined/portrait-ch145-coverage/coverage.json"
node "$REPO/tools/combined/portrait-ch145-coverage/verify.cjs"
```

`plan.py` is deterministic: it regenerates `queue.json` byte-identically.
`generate.py` is resumable and skips outputs whose receipt and hash match.
`catalog-append.json` is ready to append to `PLIB`, not applied.
