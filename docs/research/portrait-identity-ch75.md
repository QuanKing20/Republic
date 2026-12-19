# CH75: deterministic portrait identity (research note)

No external source is needed: this audits the game's own catalog and code. Verification status: measured from the repository at `8a19668` and real browser runs (`docs/ch75/verify.json`). Builds on the CH72 pilot note (`portrait-identity-ch72.md`, pinned `f6836b8`), which is not imported.

## What CH72 left open (read from its code, `src/pident.js`)
1. **Render-time allocation.** `pidFlush()` ran from `render()` and wrote `G.pf` the first time a person was drawn, so the face a career handed out depended on which screens the player opened first. Same seed and same actions could end in different saves.
2. **Gaps never closed.** A person recorded as `"-"` stayed a gap even after the library grew.
3. **Pre-pilot saves.** Non-prominent people had never been recorded, so adopting the pilot silently changed the face of anyone whose hash pick lost to someone else.
4. **Leader panel id.** `name.length*7+3` collides with a real person; fixed in the pilot with a hashed negative id, but synthetic ids were then also given painted faces.
5. **Frozen paths.** The pilot edited `look/menu/pface/screens/ui/index/tests/harness`, which breaks the source pins.

## CH75 rules (`tools/qa/ch75/overlay/pid75.js`, test-enforced)
1. **Allocation only at explicit points**: end of `newGame`, end of every `tick` (quarter), after a successful `loadText`, in place of the original `pfAssign`, and `pid75Import` after approved art. `pfPick` is read-only: it returns the recorded face or nothing. A person created between two syncs is drawn procedurally until the next one.
2. **Fixed enumeration**: tier 0 prominent people (`pfProminent`), 1 the player's own chamber, 1.5 the rest of the home state's chambers and delegation, 2 everyone else in office, 3 former people (pool); inside a tier by id. Allocation takes the best free compatible identity (`pfCompatible`, `pfCost`, id-hash tie-break), exactly the pilot's rule, so it never depends on screen, filter, tab or open order.
3. **State**: only `G.pf75 = {v:1, m:{id:identity|"-"}, mig:{id:[old,new]}}` (optional, no save-version bump). `G.pf`, the original game and every all-off mode are untouched; a saved game stays byte-identical when the overlay is off.
4. **Never change a genuine identity**: recorded `G.pf` entries and the player's own pick are reserved first. Entries only grow. No `rnd()`, no people created (test-enforced).
5. **Gaps** are `"-"`, drawn by the procedural painter with `pid-gap`, and retried at every sync, so an art import fills them in roster order.
6. **Old saves** (career already past quarter 0, no `G.pf75`): each person keeps the face the original game was showing unless someone earlier in roster order holds it; only those later duplicates move, each recorded in `G.pf75.mig` as `{id:[old,new]}`. Loading twice is idempotent.
7. **Synthetic leaders** use `pid75Syn`: a negative id, never equal to a real id, never painted.
Simplifications (deliberate): identities are never reclaimed from retired or dead people; turning the overlay off returns to the original hash faces, so a person first seen in overlay mode can show a different face in default mode.

## Measured (OH career, seed 7, 9 quarters; `docs/ch75/verify.json`)
| | default (all off) | `?pid75=1` |
|---|---|---|
| People the home chambers can show | 148 | 148 |
| Painted | 148 (100%) | 72 (48.65%) |
| Distinct faces | 67 | 72 |
| Shared faces (groups / people) | 46 / 127 | 0 / 0 |
| 36 cards on the first People page | 9 duplicate faces | 0 duplicates, 10 dashed gaps |

World-wide the game can draw 898 people in that career (all chambers plus former people); 99 are painted (11%). The 100-identity library is the hard limit; see `docs/ch75/portrait-queue.json` for the 160 new identities needed (260 total) and `library-audit.json` for the shipped library (500 files, 100 identities, 0 exact and 0 perceptual near duplicates).

## Art supply
`tools/qa/ch75/queue.js` measures demand from six real careers (OH/CA/TX x two seeds) by presentation and skin tone, then adds identities where demand per compatible identity is highest. `art-import.py` validates a returned batch fail-closed. No image was generated in CH75: no GPU, no ComfyUI and no approved free generator were available. `tools/qa/ch75/comfy/` is an unrun local handoff.
