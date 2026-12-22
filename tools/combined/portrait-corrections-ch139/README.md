# CH139 portrait corrections and younger expansion

Base: `4b204ed1c6370b7f41fc6b2c132c19323b747b33` (#570).
Branch: `freebuff/portrait-corrections-ch139`. Staged artwork only; no runtime, catalog,
inventory, launcher or production edits. No production merge.

## CH139 corrections from #548

Seven frames rejected in CH129 (`docs/portrait-qc-ch129/REPORT.md`) were corrected using
neighboring stages of the same identity from #548 commit
`895f30c2767e0a4af82dcf745c321b76142d880d` as img2img init and IP-Adapter anchor:

| Identity | Corrected stage | Neighbors used | CH129 reject reason | CH139 result (assistant verdict) |
|---|---|---|---|---|
| studio0015 | d (48) | c init/anchor | 3/4 pose, lower crop | pass: frontal close framing, mid-40s |
| studio0018 | f (70) | e init/anchor | white backdrop, sketch style | pass: painted olive backdrop, matches e/g |
| studio0019 | e (60) | f init/anchor | side-sweep hair, jewelry, age regression | pass: gray afro, hoop earrings, 60 |
| studio0020 | d (48) | c init/anchor | figure 35% smaller, dark palette | pass: full-frame face, warm palette, 48 |
| studio0022 | a (22) | b init/anchor | gray temples/beard at 22 | pass: black beard/hair, glasses, young |
| studio0023 | d (48) | c init/anchor | seated 3/4 pose with chair | pass: frontal close, navy blazer, 48 |
| studio0024 | d (48) | e init/c anchor | dark hair/goatee, younger than c | pass: salt-and-pepper hair/beard, 48 |

- Native 640 x 800 WebP at 640 x 800; no upscaling, no paid services.
- `art/studio/` holds the seven complete ladders (49 files): 7 corrected frames plus
  42 unchanged #548 reference frames.
- `quality-verdicts.json` gives an individual verdict for every staged file. Corrected
  frames are assistant `pass`; unchanged neighbors keep their CH129 verdict. Independent
  art review is pending.
- `manifest.json` gives dimensions, bytes, SHA-256, source provenance, previous #548
  hashes, generation inputs and per-stage verdicts.
- Contact sheets: `review/before-after.jpg` and `review/corrected-ladders.jpg`.
- `reference/` contains the extracted #548 ladders used as references. `reference_png/`
  contains PNG copies used only as generator inputs (not staged for runtime).

## Generator notes

`make_queue_c139.py` writes `queue.json`; `generate.py` (copied from the local portrait
factory lane) produced the seven corrected frames into `art/studio/` with the installed
local SDXL base + ViT-H IP-Adapter. `build_c139_evidence.py` writes the sheets, manifest
and verdicts. No shared catalog was edited.

## Integration (not done here)

Do not merge without owner approval. Apply only the seven corrected WebP files to a
disposable candidate after review; keep #548 provenance and regenerate inventory/launcher
pins only in that candidate.
