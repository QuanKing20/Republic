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
| `a` | 22 (18-24) | text-to-image young reference base for CH130-corrected and future `youth_base` families; otherwise IP-Adapter edit on `d`; prompt age 19 |
| `b` | 28 (25-34) | IP-Adapter edit anchored to the `youth_base` stage `a` (young reference) or to `d`; prompt age 25 |
| `c` | 38 (35-44) | same as `b`; corrected CH130 families use a blended `d` init with an `a` anchor where needed; prompt age 34-36 |
| `d` | 48 (45-54) | text-to-image middle-age base from the character description |
| `e` | 60 (55-64) | IP-Adapter edit anchored to `d`; prompt age 63 |
| `f` | 70 (65-74) | same anchor; prompt age 77 |
| `g` | 85 (75+) | same anchor; prompt age 94, lower adapter weight |

All files are native 640 x 800 WebP (VP8), painted at 640 x 800 with the installed local
SDXL base checkpoint and ViT-H IP-Adapter. No upscaling, no downloads, no network
generation, no paid services. Every identity uses a fixed seed, character description,
hair style, facial-hair/glasses flags and clothing. For `youth_base` families (all
identities from `studio0035` onward, plus the CH130-corrected batch-one families),
stage `a` is generated first as a young reference base, stages `b` and `c` anchor to
`a`, and `d` is a separate text-to-image middle-age base. Otherwise `stage d` is
generated first and the age stages anchor to it. The age words deliberately overshoot
the band target to counter model age compression.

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

- 10 identities, 70 WebP files at 640 x 800, 3,326,344 bytes, 70 unique SHA-256 payloads.
- 0 payload collisions with the 1,540 base portrait WebPs.
- `verify.py` result: `ok: true`, 0 errors.
- Contact sheets: `review/new-group-1.jpg`, `review/new-group-2.jpg`,
  `review/new-group-3.jpg`, `review/new-identities.jpg` and per-identity strips in
  `review/new/`. All 70 files were reviewed by the assistant on the seven-stage sheets;
  independent art review is pending.
- Covered fixes during review: studio0020 metadata changed to clean-shaven (`fh: 0`)
  to match the art and regenerated; studio0021f framing, studio0022 picture frames and
  studio0024d/f artifacts corrected by regeneration.
- CH130 coordinator holds resolved by regeneration: studio0015, studio0016, studio0019,
  studio0021, studio0022 and studio0024 use a young reference base `a` with `b`/`c`
  anchored to it; studio0022 regained matching glasses and black beard without gray;
  studio0018 c/d age inversion and f white edge fixed; studio0023 d/g framing aligned;
  studio0024 b/c dark beard without gray; studio0015c and studio0016c use blended age
  control. Full-size sheets were reviewed again after regeneration.
- `catalog-append.json` contains 10 ready `PLIB` entries; no shared catalog was edited.

### Batch 2 — studio0025 to studio0034

- 10 new identities (70 WebP files, 3,506,910 bytes); lane total 20 identities, 140 files,
  6,833,254 bytes, 140 unique SHA-256 payloads, 0 collisions with 1,540 base WebPs.
- `verify.py` result: `ok: true`, 0 errors; colorfulness 22.23 to 51.25.
- Contact sheets regenerated: `review/new-group-1.jpg` to `review/new-group-5.jpg`,
  `review/new-identities.jpg` and per-identity strips in `review/new/`. All 140 files
  were reviewed by the assistant on the seven-stage sheets; independent art review is
  pending.
- Covered fixes during review: studio0026g regenerated as a single portrait after a
  collage artifact; studio0028 made clean-shaven to match `fh: 0`, studio0028g regenerated
  for a plain backdrop and older age; studio0029d regenerated without a hand; studio0030a
  regenerated with goatee and mustache to match `fh: 1`; studio0032 made clean-shaven;
  studio0034a regenerated with beard to match `fh: 1`.
- `generate.py` now submits to the shared local ComfyUI queue even when other jobs are
  running, then waits for its own prompt id so batch generation is not blocked.
- `catalog-append.json` now contains 20 ready `PLIB` entries; no shared catalog was edited.

### Batch 3 — studio0035 to studio0044

- 10 new identities (70 WebP files, 3,631,666 bytes); lane total 30 identities, 210 files,
  10,464,920 bytes, 210 unique SHA-256 payloads, 0 collisions with 1,540 base WebPs.
- `verify.py` result: `ok: true`, 0 errors; colorfulness 21.47 to 58.44.
- All 10 families use the young-reference base (`a` base, `b`/`c` anchored to `a`).
- Review fixes: 0035a/b and 0038a/b/c, 0041a/b/c glasses restored; 0036a/b/c and
  0040a/b/c, 0044a/b/c beards restored to match `fh: 1`; 0042a/b/c ages corrected to
  adult (b/c use blended d init).
- Contact sheets: `review/new-group-6.jpg` to `review/new-group-8.jpg`,
  `review/new-identities.jpg` and per-identity strips in `review/new/`. All 210 lane
  files were reviewed by the assistant on seven-stage sheets; independent art review
  is pending.

### CH140 — #577 stage-verdicts fixes (studio0016, 0021, 0035, 0037)

Limited to the ten authorized stages: `studio0016a`, `studio0021a/b/c`, `studio0035a/b/c`,
`studio0037a/b/c`. All 28 starting stage SHA-256 values for these four identities were
verified against `#577 docs/art-review-ch140/stage-verdicts.json` before editing. Only
these ten files changed; all 18 other stages (including accepted `d`–`g` hair, glasses and
jewelry) are byte-identical to the starting hashes.

Each replacement uses the accepted `d` raw painting as both the identity anchor and the
init painting (one queued ComfyUI job at a time per #585; 28 steps, CFG 6.5,
`dpmpp_2m`/`karras`, native 640x800 WebP q90, no upscaling). The three `c` stages needed
one retry each because the first pass produced a cracked gold backdrop artifact.

- Full seven-age strips: `review/ch140/seven-age-strips.jpg` and `review/ch140/seven-age-strips/studioNNNN.jpg`
- 96x120 previews (28 PNGs at exactly 96x120) and contact sheet: `review/ch140/previews96/`, `review/ch140/previews96-contact.jpg`
- Hashes, timings, retries, starting verification and QC: `review/ch140/evidence.json`, `review/ch140/SHA256SUMS.txt`
- `#577` verdict excerpt: `review/ch140/stage-verdicts-excerpt.json`
- Timings: first pass 246.60 s, retries 100.44 s, total 347.04 s; retries: `studio0021c`, `studio0035c`, `studio0037c` (1 each).
- `verify.py`: `ok: true`, 0 errors; lane 30 identities / 210 files, 210 unique SHA-256, 0 base collisions.
- `studio0016b` remains advisory per #577 and is outside the authorized CH140 list, so it is unchanged and marked advisory in `review.json`. Other #577 held families are outside this task and unchanged.

## Integration (deliberately not done here)

1. `python apply.py <disposable_candidate_root> tools/combined/portrait-factory --apply`
   copies new studio files only into absent targets.
2. Append `catalog-append.json` to `PLIB` in `desktop-preview/assets/portraits/index.js`.
3. Recompute `desktop-preview/tools/runtime-profile/inventory.json` and the `launch.cjs`
   inventory pin for the added 350 portrait files, then run the studio, inventory and
   browser gates on that exact candidate. No release or merge without owner approval.
