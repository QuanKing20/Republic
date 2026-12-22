# Portrait repair 38-44 (studio0038, studio0039, studio0044)

Base: exact `8881b2b422ac5c954bcfdc38bbce61033d179817` (#548 batch 3). Branch: `freebuff/portrait-repair-38-44`.
Draft PR only; no runtime, catalog, inventory, launcher or production edits; no paid services; no merge.

## Scope and result

Repairs the five #577 held stages only, in the existing #548 staging tree
`tools/combined/portrait-factory/art/studio/`:

| Stage | Target age | #577 verdict | Before SHA-256 | After SHA-256 | Bytes | Exec s | Denoise | IP weight | Queue idle wait s |
|---|---:|---|---|---|---|---:|---:|---:|---:|---:|
| `studio0038a.webp` | 22 | hold | `840832a95278` | `7698cbb64ea5` | 38724 | 21.3 | 0.9 | 0.32 | 0.0 |
| `studio0038b.webp` | 28 | hold | `afa1f5f92a57` | `085a8f6e4c1a` | 39198 | 19.8 | 0.86 | 0.34 | 0.0 |
| `studio0038c.webp` | 38 | hold | `74f47df18838` | `2c52a791cc88` | 40458 | 18.2 | 0.8 | 0.4 | 0.0 |
| `studio0039d.webp` | 48 | hold | `4857ea792110` | `31a59fe9c53a` | 52256 | 19.8 | 0.59 | 0.4 | 0.0 |
| `studio0044d.webp` | 48 | hold | `995ef1cd2cb3` | `4d1bff656799` | 45980 | 19.7 | 0.64 | 0.42 | 0.0 |

- Total generation time for the five accepted stages: 98.8 s (one queued job at a time on shared local ComfyUI port 8189). During the first pass the generator waited 40.1 s and 24.1 s while Freebuff 1 held the shared queue; accepted-stage submissions found the queue idle.
- All new files are native 640x800 WebP (VP8) encoded at quality 90 / method 6; no upscaling; no downloads.
- References: accepted stages from the same #548 base (`reference/`): studio0038d for a/b/c, studio0039e (init) and studio0039c (face anchor) for d, studio0044c for d. Exact reference hashes are in `manifest.json`.
- Assistant QA rendered 16 candidates across five batches (341.9 GPU exec s total) and accepted the five listed; earlier 0038 candidates kept a bald/older read, 0039 kept a glossy young or decorative-backdrop read, and 0044 was tested at two maturity levels.
- Fixed settings preserved: SDXL base `sd_xl_base_1.0.safetensors`, ViT-H CLIP vision, ViT-H IP-Adapter, 28 steps, CFG 6.5, `dpmpp_2m`/`karras`, 640x800.
- All other 205 portrait files in the staging lane are byte-identical to `8881b2b422ac5c954bcfdc38bbce61033d179817`; see `hashes.json` and `manifest.json`.
- Every accepted stage has an assistant visual QA pass with independent art review pending.

## Previews

- Chronological seven-age ladders: `review/studio0038-ladder.jpg`, `review/studio0039-ladder.jpg`, `review/studio0044-ladder.jpg`, combined in `review/all-ladders.jpg`.
- Before/after comparison: `review/before-after.jpg`.
- Studio0044b beard speckle check (unchanged, outside accepted set): `review/studio0044b-beard-zoom.jpg`.

## Holds and outside-set notes

- Repaired assigned #577 holds: `studio0038a.webp, studio0038b.webp, studio0038c.webp, studio0039d.webp, studio0044d.webp`. Independent art review is still required.
- `studio0039a/b/c` (advisory; c clipped shadows noted in #577) and `studio0044a/b` (advisory) are unchanged.
- `studio0044b`: white speckle artifacts are visible in the beard on both sides of the jaw and chin. The file remains byte-identical to `8881b2b422ac5c954bcfdc38bbce61033d179817` (`d45716831da7a1d4e3d02db8f6f36ebd8c141ab01858d1fc84b765a4273633a4`). Proposed change outside the accepted set: regenerate or locally retouch `studio0044b` from the 0044c face reference at age 28 to remove the white beard speckles. Not applied here.

## Reproduce

```bash
PY="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
REPO="D:/Documents/Republic/Republic-worktrees/freebuff-portrait-repair-38-44"
WORK="D:/Documents/Republic/Portrait-Repair-38-44/work/repro"
python "$REPO/tools/combined/portrait-repair-38-44/make_queue.py"
"$PY" "$REPO/tools/combined/portrait-repair-38-44/generate.py" \
  "$REPO/tools/combined/portrait-repair-38-44/queue.json" "$WORK" "$WORK/out" --port 8189
```

`generate.py` waits until the shared ComfyUI queue is empty before each submission (coordination with
Freebuff 1 on the same RTX 5070), submits one prompt, and waits for completion before the next.
Receipts with timing, prompts, seeds, reference hashes and output hashes are in `receipts.json` and
`manifest.json`. No #548 shared metadata (`queue.json`, `receipts.json`, `manifest.json`, review sheets)
was edited, to preserve approved files/settings and avoid conflicts with Freebuff 1.
