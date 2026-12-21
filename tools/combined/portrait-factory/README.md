# Portrait factory lane (CH120)

Base: `2a552c0d7db40a8d88d9d57363578dfefe54ceeb`.
Branch: `freebuff/portrait-factory-ch120`. Draft PR only. No production merge.

This lane is add-only. It stages new painted art and metadata under
`tools/combined/portrait-factory/`. It does not edit shared catalogs
(`desktop-preview/assets/portraits/index.js`, `desktop-preview/src/ch102-art-catalog.js`),
runtime files (`inventory.json`, `launch.cjs`, `src/`) or existing base images. Every
protected base file hash is checked unchanged against `2a552c0d` in `verify-report.json`.

## Assignment

Produce 50 new original painted identities, `studio0015` through `studio0064`, with
seven consistent age stages each (350 paintings total), in batches of 10 identities.

| Stage | Target age band | Painting method |
|---|---|---|
| `a` | 22 (18-24) | IP-Adapter text-to-image anchored to the same identity's `d` painting; prompt age 19 |
| `b` | 28 (25-34) | same anchor; prompt age 25 |
| `c` | 38 (35-44) | same anchor; prompt age 34 |
| `d` | 48 (45-54) | text-to-image base from the character description |
| `e` | 60 (55-64) | same anchor; prompt age 63 |
| `f` | 70 (65-74) | same anchor; prompt age 77 |
| `g` | 85 (75+) | same anchor; prompt age 94, lower adapter weight |

All files are native 640 x 800 WebP (VP8), painted at 640 x 800 with the installed local
SDXL base checkpoint and ViT-H IP-Adapter. No upscaling, no downloads, no network
generation, no paid services. Every identity uses a fixed seed, character description,
hair style, facial-hair/glasses flags and clothing. `stage d` is generated first; all
other stages are generated after it so the adapter can anchor to the same face. The
age words deliberately overshoot the band target to counter model age compression.

Identity metadata entries (ready to append to `PLIB`, not applied) are written to
`catalog-append.json` in the same format as the base catalog: `n:7`, `b:[0..6]`,
plus `i/g/sk/hc/fh/gl`. New ids are absent from `pface.js`'s chronology override map, so
`pfStages()` uses the default `abcdefg` (a youngest to g oldest).

## Tooling

```
python tools/combined/portrait-factory/plan.py . tools/combined/portrait-factory/queue.json --count 10
python tools/combined/portrait-factory/generate.py tools/combined/portrait-factory/queue.json WORK_DIR tools/combined/portrait-factory/art --kind new
python tools/combined/portrait-factory/sheets.py . tools/combined/portrait-factory tools/combined/portrait-factory/queue.json
python tools/combined/portrait-factory/manifest.py tools/combined/portrait-factory tools/combined/portrait-factory/queue.json WORK_DIR/receipts.json tools/combined/portrait-factory/review.json
python tools/combined/portrait-factory/verify.py . tools/combined/portrait-factory tools/combined/portrait-factory/queue.json --report tools/combined/portrait-factory/verify-report.json
```

`generate.py` is resumable and refuses to overwrite a file whose inputs or hash differ
from its receipt. Raw PNGs stay outside Git (`WORK_DIR/raw`). `receipts.json` records
the measured generation time, input hashes and parameters for every painting.

## Batching and reports

Each batch adds 10 identities (70 files) in a separate staging commit on this draft
branch, with its own contact sheets, `catalog-append.json`, manifest, receipts and
verification report. Batch progress and exact commits are reported in issues #63 and
#65. Existing art is never rewritten; the base library is never touched.

### Batch 1 — studio0015 to studio0024

- 10 identities, 70 WebP files at 640 x 800, 3,305,506 bytes, 70 unique SHA-256 payloads.
- 0 payload collisions with the 1,540 base portrait WebPs.
- `verify.py` result: `ok: true`, 0 errors.
- Contact sheets: `review/new-group-1.jpg`, `review/new-group-2.jpg`,
  `review/new-group-3.jpg`, `review/new-identities.jpg` and per-identity strips in
  `review/new/`. All 70 files were reviewed by the assistant on the seven-stage sheets;
  independent art review is pending.
- Covered fixes during review: studio0020 metadata changed to clean-shaven (`fh: 0`)
  to match the art and regenerated; studio0021f framing, studio0022 picture frames and
  studio0024d/f artifacts corrected by regeneration.
- `catalog-append.json` contains 10 ready `PLIB` entries; no shared catalog was edited.

## Integration (deliberately not done here)

1. `python apply.py <disposable_candidate_root> tools/combined/portrait-factory --apply`
   copies new studio files only into absent targets.
2. Append `catalog-append.json` to `PLIB` in `desktop-preview/assets/portraits/index.js`.
3. Recompute `desktop-preview/tools/runtime-profile/inventory.json` and the `launch.cjs`
   inventory pin for the added 350 portrait files, then run the studio, inventory and
   browser gates on that exact candidate. No release or merge without owner approval.
