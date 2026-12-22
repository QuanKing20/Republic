# CH139 separate younger identity expansion batch

IDs: `studio2061` to `studio2064` (chosen free and clear of `studio2041`-`studio2043`
used by other active branches). Four new original younger identities x seven ages = 28
native 640 x 800 WebP files. Staged only; no runtime, catalog, inventory or launcher edits.
No production merge.

Method: youth-first ladders. Stage `a` (target 22) is a text-to-image young adult base;
`b` (28) and `c` (38) anchor to `a`; `d` (48) is a text-to-image middle-age base;
`e` (60), `f` (70) and `g` (85) anchor to `d`. No upscaling, no paid services.

- `art/studio/` holds 28 files; `manifest.json` lists dimensions, bytes, SHA-256,
  generation inputs and provenance; `quality-verdicts.json` gives individual verdicts.
- Contact sheet: `review/younger-expansion.jpg`.
- `catalog-append.json` holds four ready PLIB entries (`n: 7`, `b: [0..6]`); not applied.
- All four are single-portrait ladders. `studio2061` is pass with advisory (stage `a`
  is a closer three-quarter view and `a`-`c` use a lighter backdrop than `d`-`g`).
  Independent art review is pending.

Generate: `python plan_expansion.py` then
`python ../generate.py queue.json WORK_DIR art --kind new`.
Build evidence: `python build_expansion_evidence.py`.
