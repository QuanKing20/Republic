# CH78 — Simulation robustness laboratory

Pre-registered read-only multi-seed harness. No gameplay, RNG or production source edit is made or required.

## Frozen seed panel (published before execution)

- Panel file: `tools/qa/ch78/seed-panel.json` (SHA-256 recorded in each run receipt).
- Fresh panel: **24 previously unused fixed seeds**, `7801`–`7824`, balanced across **3 states** (`OH`, `CA`, `TX`), **both parties** (`D`, `R`) and **both career routes** (`office` = `strategist`; `citizen` = `strategist-citizen`), two replicates per state/party/route cell.
- Controls kept separate: `c601` (OH D seed 601, exact idle fixture policy from the productivity test) and existing holdouts `h301`–`h305` (exact CH69 strategies/seeds 301–305).
- Same legitimate policy and horizon on all compared revisions:
  - `b355` = `a0131f98988112475cf1d1e230192e51ea3d0f32`
  - `ch69` = `a12db965674d5192788520e3b895c4451d33cee9`
  - `ch74` = `030478197cabe01faf363b2053718758cb69acda` (CH74 correction `48788c88` contained)
- Staged matrix (frozen):
  - **Q64**: all 24 fresh rows + controls `c601`, `h301`–`h305`.
  - **Q160**: fresh `f01`, `f06`, `f08`, `f11` + `c601`.
  - **Q450**: fresh `f01`, `f08`, `f09` + `c601`.
- Both Node 22 and Node 26 run every job. No seed shopping, threshold changes, state injection or forced elections.
- Staged time box: Q64/Q160 first, then fixed Q450 subset; stop and publish completed rows if time runs out.

## Harness layout

- `seed-panel.json` — frozen panel and stage matrix.
- `panel.js` — read-only panel loader and invariant checks.
- `worker.js` — one isolated simulation run against an extracted revision root; records per-quarter canonical snapshots, stream/RNG state, metrics, save/load round trip and memory.
- `run.js` — materializes revisions read-only with `git archive` into a temp cache, runs Node 22/26 workers in parallel, writes raw JSON and CSV to `--out`.

## Reproduce

```sh
node tools/qa/ch78/run.js --stage=q64 --out=docs/ch78/raw
node tools/qa/ch78/run.js --stage=q160 --out=docs/ch78/raw
node tools/qa/ch78/run.js --stage=q450 --out=docs/ch78/raw
node --test tests/ch78-harness.test.js
```
