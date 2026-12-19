# CH77 — portrait layer on the real CH73 package, import hardening, local art pipeline

Internal comparison work. **No production merge, no default change, no new artwork, no paid service.**
Base `0083e09ecdfc7b814cdbf8e7ca2107d84df38b62` (PR 363, CH73); portable donor PR 362 (`dd232aaf`, CH75 additive files only).
Production `src/`, `tests/harness.js`, the CH69/CH74 simulation work and every pinned layer are untouched.

## What changed

| Area | Change |
|---|---|
| Build | `tools/qa/ch75/build.js` now takes the CH73 package **explicitly** (`--base=dist/ChamberV849/Game`). It requires the exact `CH73-MANIFEST.json`, schema `republic-ch73-package-gate-keyboard/1`, CH71 pin `8a196686…`, exactly 26 distinct modes with an all-off default, and every file hash in that manifest to match the base bytes. It runs the CH73 pin preflight (fail closed, recorded in the manifest). `--clean` is a separate explicit choice (3 launcher entries). Without either flag it refuses. |
| Hazard (confirmed) | The old code took the first `CH*-MANIFEST.json` next to the base. In a CH73 tree that is `CH65-MANIFEST.json` (16 modes), so the launcher lost 10 modes (18 instead of 28). Regression test: `tests/ch77-build.test.js`. |
| Output | `dist/V849-PORTRAIT`: the 26 CH73 modes unchanged and in order, then `portrait-ids` and `portrait-full` = 28. `CH75-MANIFEST.json` lists the two base files that differ (`index.html`: overlay tags; `src/screens.js`: the leaders-panel synthetic id) with before/after SHA-256, and records every other CH manifest as ignored. All other base files are verified byte-identical. |
| Import | `pid75Import` validates every entry (id pattern, presentation, tones, hair, flags, stage count and bands), rejects with a reason (never silently) repeats inside a batch, ids already in the library and malformed entries, and returns `{added, rejected, stats}`. Reproduced first: a batch with each id twice added both copies; `{i:"zz"}` and `{i:"cx1",g:0}` were accepted into the library. |
| Duplicate holders | New reconcile step in `pid75Sync` in priority order (player, then roster order): if two people hold one face (damaged or legacy `G.pf`, a mapped NPC versus a later reserved player portrait, a face that left the library), the later holder gets an explicit override `G.pf75.o` and a record `G.pf75.mig[id]=[old,new]` (`"-"` = gap, retried every sync). `G.pf` is never rewritten, genuine identities are not changed, no `rnd()`, no people created. Reproduced first: a face recorded for two people stayed shared; the player's face was also shown on an NPC; `pid75Stats` never counted the player. |
| Errors | `pid75Sync` is transactional (works on a copy, replaces `G.pf75` only on success). `P75.err/fails/last` record failures; a good sync clears `err`. |
| Gaps | `pid75Stats()` returns `gapIds` (first 50) and counts the player's face in the shared check. |
| ComfyUI | `tools/qa/ch75/comfy/run.py` rewritten (see below); `tools/qa/ch77/mock_comfy.py` is a local mock used by the tests. |
| Gate | `art-import.py validate` gained `--identity-qa` (coarse same-picture check across stages) and `--report` (before/after identity counts). |

## Measured (real game, three careers, two quarters in; `node tools/qa/ch77/coverage.js`)

| Career | World painted (now) | Own-view painted (now) | World if all 160 queued identities existed | Own-view if all 160 existed |
|---|---|---|---|---|
| OH seed 7 | 99 / 781 (12.7 %) | 99 / 170 (58.2 %) | 259 / 781 (33.2 %) | 168 / 170 (98.8 %) |
| CA seed 11 | 99 / 769 (12.9 %) | 99 / 194 (51.0 %) | 259 / 769 (33.7 %) | 194 / 194 (100 %) |
| TX seed 5 | 99 / 832 (11.9 %) | 99 / 242 (40.9 %) | 259 / 832 (31.1 %) | 228 / 242 (94.2 %) |

The right-hand columns are a **projection from catalog entries only; no artwork exists**. The browser run (OH seed 7, nine quarters) reports 99/898 world and 92/170 own-view, 0 shared faces. The 160-identity queue (kept as is) would fix the people you actually deal with (own view above 94 %) but only about a third of the world; the remainder keeps the procedural portrait, dashed when overlay mode is on.

## Verification (real Chromium, `node tools/qa/ch77/verify.cjs`, `docs/ch77/verify.json`)
* Launcher: 28 links, first 26 equal the CH73 manifest ids and queries; default is `Game/index.html`.
* All 28 modes load a career and four tabs with no page error, failed request or broken portrait image.
* All-off parity with the untouched `dist/ChamberV849`: same saved game and identical text on Office, Legislature, People, Elections, Laws, News, Economy.
* 10 scenes × 4 desktop sizes (1280×720, 1440×900, 1920×1080, 2560×1600): People under CH57 A and B, both with the second catalog, compact People, Elections A/B, Chamber leadership (CH70 B and default), Office. No overflow, errors or shared faces. Screenshots in `docs/ch77/shots/`.
* Dossier shows the same identity as the People card; save/load keeps every face (898 people); sparse, full and citizen starts; real keyboard on the Chamber with the overlay on behaves exactly like CH73 (same Tab count to the first seat, arrow moves seat, Enter opens the dossier).

## ComfyUI handoff (local only; **nothing was generated**)

`run.py` commands: `plan`, `check`, `bases`, `approve`, `ages`, `finalize`. It parses the server address exactly (http, loopback host `127.0.0.1`/`localhost`/`[::1]`, no credentials, no path), refuses any redirect and bypasses proxies; lookalikes such as `localhost.evil.com` are refused (the old `startswith` check accepted them). `check` verifies the server, that the checkpoint is installed and that the needed node classes exist. Templates are validated (allowed node classes, links, the exact placeholder set). Stages download through `/history` and `/view` using the filename ComfyUI actually returned (it adds `_00007_` counters). Stages a, c, d, e use the approved base **uploaded to ComfyUI's input folder** (LoadImage reads only there). State per identity lives in `<stage-dir>/<id>/state.json`, so every command resumes; a base changed after approval is refused. `finalize` crops to 4:5, resizes 640×800, writes WebP and a contact sheet per identity. The gate then checks real WebP, size/ratio, exact and near duplicates against the library and batch, no stage identical to another, and (with `--identity-qa`) that stages resemble their base. Only a person looking at the contact sheets can judge that a face is original and consistent; the heuristic does not replace that.

Tested against the mock only (synthetic gradients). **Not run against a real ComfyUI.**

### Proof batch on a local 8 GB GPU (when you want it)
1. Install ComfyUI locally and an open-licence SD 1.5 or SDXL-turbo-class checkpoint that fits 8 GB; note its licence. Start ComfyUI (default `http://127.0.0.1:8188`).
2. `python3 tools/qa/ch75/comfy/run.py check --checkpoint <file in models/checkpoints>`
3. `python3 tools/qa/ch75/comfy/run.py bases --checkpoint <file> --first 5` and look at `dist/ch77-art-stage/<id>/raw/<id>b.png`.
4. `python3 tools/qa/ch75/comfy/run.py approve cx75001 …` for the bases you accept, then `… ages --checkpoint <file> --first 5`.
5. `python3 tools/qa/ch75/comfy/run.py finalize`, open `dist/ch77-art-stage/contact/*.jpg`, then `python3 tools/qa/ch75/art-import.py validate dist/ch77-art-stage/webp --identity-qa --emit entries.json --report report.json`.
6. Only after the gate accepts: copy the WebP files into `assets/portraits/`, append the emitted entries to `assets/portraits/index.js`, run `node tools/qa/ch77/coverage.js`. The template parameters (steps, cfg, sampler, size) are starting points and may need tuning on the first image.

## Limits
* Combined preview is an internal comparison, Windows/desktop Chromium only, not mobile.
* Inherited hosted failures on #363 (general tests, career-interface) are not addressed here (CH76 scope).
