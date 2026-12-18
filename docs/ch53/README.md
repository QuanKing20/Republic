# CH53 — People visual redesign (comparison overlay)

Branch `freebuff/chamber-people-redesign-1217`, base `08f66e3f02497f8b4f6b5b552387d9db3cb3c309` (#331 V8.4). This is a **default-off comparison overlay**. Production `src/`, `index.html`, approved assets, saves, earlier packages and the V8.4 ZIP are unchanged. No production merge, release or owner visual approval is claimed.

## What changed

The overlay owns the visible People workspace while preserving the real baseline markup and handlers: the real tabs, search, filters, summary, right-column context and the real profile drawer (`proH`) are moved and styled. All people, roles, committee seats, caucuses, trust values, memories and party labels come from the existing model; no connection is invented and no state is written.

- **A · Leadership desk**: leadership hierarchy rail (presiding officers, committee chairs and ranking members), full portrait roster with explicit party chips and trust/relationship, pinned inline dossier using the real profile drawer.
- **B · Committee and caucus workspace**: left rail of real committees and caucuses with party split and your seat/membership, member relationship list for the selected body, right relationship context from the baseline.
- **C · Political directory**: dense, sortable table (colleague, party, standing, seniority, relationship) with a sticky member-file workspace using the same real profile drawer.
- **Former & candidates** keeps the baseline layout; only the same portrait-collision initials fallback is applied there.

Default off: no query and no changes. Enable with `?ch53=A`, `?ch53=B` or `?ch53=C`; inside the game `Alt+Shift+P` cycles off → A → B → C → off. The candidate build copies V8.4 Game and appends the CH53 CSS/JS last (`tools/qa/ch53/install.cjs`, manifest `dist/ChamberV84People/CH53-INSTALL.json`).

## How to view locally

1. From the worktree root, build the candidate: `node tools/qa/ch53/install.cjs dist/ChamberV84/Game` (remove an existing `dist/ChamberV84People` first).
2. Open `dist/ChamberV84People/Game/index.html` in Chrome/Edge (double-click; no server) and add `?ch53=A`, `?ch53=B` or `?ch53=C` to the address, or press `Alt+Shift+P`.
3. Without a query the game is the untouched baseline.

Evidence commands (Playwright and axe from the shared graphics QA dependencies, one Windows machine):

- `NODE_PATH=/d/Documents/Republic/Graphics-QA-Dependencies/node_modules node tools/qa/ch53/audit.cjs`
- `NODE_PATH=/d/Documents/Republic/Graphics-QA-Dependencies/node_modules node tools/qa/ch53/capture.cjs`
- `python tools/qa/ch53/contact-sheet.py` (Pillow; builds the contact sheets)

## Evidence

All figures below are author-collected, headless Playwright Chromium on one Windows machine, fixture states `sparse` = Q0 OH seed 42 State House and `rich` = authentic net22 networker save (`fixture-net22.json`). They are not independent measurements or human visual approval.

### Portrait collisions before and after

**Baseline (#334 reproduction):** 6-seed panel OH42, OH417, PA42, TX42, CA42, NE42 — 216 visible roster cards, **28 exact image repeat assignments**, **49 exact identity repeat assignments** (matches #334; `docs/ch53/baseline-collision.json`).

**Overlay (same 6 seeds × A/B/C):** each layout renders the complete matching roster in the DOM (674 people per variant across the six seeds). The deterministic read-only plan reserves one painted face per visible person (selected member first, then chamber leadership, then display order). A later colleague who would repeat a face shows a compact initials plate (`ch53-mono`) with `data-ch53-owner` pointing to the colleague showing that face; saved faces (`G.pf`, player look, legacy allocation) are never modified. The plan never calls `rnd()` or writes `G`.

| Variant | DOM people | Painted faces | Unique painted identities | Rendered initials | Prepass fallback | Exact image repeats | Exact identity repeats | Prepass = rendered |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| A | 674 | 347 | 347 | 327 | 327 | 0 | 0 | yes |
| B | 674 | 347 | 347 | 327 | 327 | 0 | 0 | yes |
| C | 674 | 347 | 347 | 327 | 327 | 0 | 0 | yes |

- **Allocator prepass vs rendered fallback:** prepass is `CH53.planFor`/`snapshot()` before DOM output; rendered fallback is the actual `.ch53-mono[data-ch53-face="initials"]` nodes in the DOM. Both counts and their person sets match in every row (327 = 327 per variant), painted owners = prepass painted owners, and each initials plate links to a painted owner in the same view.
- **Same-person repeat is not a collision:** when a member is selected, their portrait appears in the roster and again in the pinned dossier. This is the same person; the audit reports the dossier separately (`dossierSamePersonAsRoster`) and does not count it as a cross-person collision.
- **Near duplicates:** the perceptual audit compares 100 catalog identities with a 32×40 center face crop (MAE/correlation, top 60 pairs, MAE 17.68–24.16; contact sheet `near-pairs.jpg`). Among the 347 rendered unique identities across the six seeds, 125 top-60 near pairs co-occur (minimum MAE 17.68). This is a research aid with known limits (crop metric, not a trained face recogniser); it does not indicate exact identity reuse. Exact identity/image repeats are zero.
- **Former & candidates:** rich fixture shows 51 cards, 42 painted unique images and 9 (+1 when the audit had a selected dossier reserving a face) initials fallback; rich capture shows 43 painted / 8 initials; painted images are unique in both. Baseline Former has no overlay markup.

### Four desktop sizes × two states

32 matched captures (1280×720, 1440×900, 1920×1080, 2560×1600 × sparse/rich × baseline/A/B/C) plus 9 extras (empty states, Former & candidates, B modal dossier) are in `docs/ch53/screenshots/`; manifest `docs/ch53/captures.json`.

- 32/32 main captures and 9/9 extras: **0 page errors, 0 document overflow, 0 main overflow, 0 clipped controls**.
- Layout composition signatures from actual geometry are distinct for A/B/C (`layoutDistinct: true`): three columns with leadership rail/cards/pinned dossier (A); three columns with committee-caucus rail/member rows/context (B); two columns with dense table/detail workspace (C).
- Sparse and rich states both show real data: `sparse` has 98 colleagues, 60 painted, 38 initials in A/C, Finance & Revenue committee 29 painted/4 initials in B; `rich` has friendly/wary relationships, caucuses (Infrastructure Caucus 5 members) and selected dossiers.
- Contact sheets: `docs/ch53/contact-sparse.jpg`, `contact-rich.jpg`, `contact-1440.jpg`, `contact-extras.jpg`.

### Interaction, accessibility, default-off and saves

- **Keyboard:** `Alt+Shift+P` from default off cycles `off → A → B → C → off` and returns the baseline People layout when off.
- **In-place search:** typing `Barlow` keeps focus in `#people-search`, reduces the roster to 3 matching colleagues and clearing restores the full 98-person list. No full-page re-render is used for typing.
- **Party filter / Clear filters:** choosing Democratic lists 37 colleagues and only Democratic party chips remain in the roster; clear returns to all parties/relationships and re-mounts the overlay.
- **Dossier:** A/C move the real profile drawer inline as `role="region"` with label `Pinned dossier: <name>`, release baseline modal `inert` so the rest of the page and the close button work; close shows the empty quick-pick state (7/8 real quick picks), and quick picks reopen the inline dossier. B keeps the modal drawer (`data-ch53-drawer="modal"`) with its scrim.
- **Tabs/Former:** chamber tabs remount the overlay for the new chamber; Former & candidates keeps the baseline layout and applies the same unique-face fallback.
- **axe:** 0 violations in `.ch53-ws` for A/B/C and 0 in `main.view[data-screen=People]` for default off at 1440×900 (wcag2a/aa, 21a/aa, 22aa). This is automated evidence, not visual acceptance; screen-reader AT was not run.
- **Default-off equality:** base V8.4 vs candidate without `?ch53` is **pixel-identical** at 1440×900 for sparse and rich fixtures (0 differing pixels; PNG SHA-256 equal in `audit.json`). No overlay DOM or `data-ch53` is present.
- **Saves/state preservation:** in the rich authentic save, opening dossiers, switching A→B→C and selecting a caucus leaves `JSON.stringify(G)`, `G.pf` and `localStorage` unchanged; overlay code has no writes to `G` and no `localStorage`/network calls. Save version stays 11; no production file or asset was changed.

## Catalog expansion plan (not implemented here)

The painted library currently holds 100 identities (`PFL`) and 500 WebP stage files. The overlay proves that initials fallback works when the pool is exhausted, but the durable fix is a larger, visually distinct local catalog:

1. **Local factory first, no paid APIs.** Generate new identities with the existing local portrait pipeline/tooling and append new IDs only; never rename or replace existing IDs or images, so released saves keep their faces (`pfAssign` for anything that could reassign an existing pick).
2. **Quality gate before integration.** Require: one identity across all age bands (same person, believable ageing), framing/backdrop consistency, tag metadata (`g/sk/hc/fh/gl/b`), no near-duplicate of an existing identity under the face-crop MAE research check plus a human contact-sheet review, and a clean 6-seed collision audit. Reject and regenerate failures locally.
3. **Append-only manifest.** Extend `assets/portraits/index.js` with new entries, keeping the stable-ID rule; run `tools/qa/portrait-collision-audit.cjs` and the CH53 6-seed audit before/after. Verify save/reload and existing NPC face stability.
4. **No GPU while CH55 is active.** This branch used no GPU generation and added no binary assets. Any new generation job must wait until CH55 is finished and be coordinated with the owner/critic; decoding, audit and contact sheets need no GPU.
5. **Keep fallback as the safety net.** Even with a larger catalog, the deterministic per-view reservation plus initials/dossier-only fallback remains for any exhausted or duplicate pool; legacy faces are never silently reassigned.

## Limitations

- Author-collected headless Playwright on one Windows machine with fixture states and six deterministic seeds; no hosted CI, Firefox/Safari, native screen-reader or independent human visual review. CH55's independent critic remains the proper judge of visual quality.
- Near-duplicate analysis is a face-crop perceptual metric (top 60 pairs, MAE 17.68–24.16), not a face recogniser and not proof of dissimilarity.
- The overlay is a comparison candidate only: no production/default switch, no owner acceptance, no merge, no ZIP rebuild and no new artwork. Existing saves and the V8.4 package/ZIP are untouched.
- Captures use the candidate installer over the local V8.4 Game build; a clean rebuild from pinned commits follows the same `install.cjs` path.
