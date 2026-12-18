# CH52 — institutional comparison overlay over V8.4 (compare only)

**Not a merge, default switch, production source change or owner acceptance.** Branch `claude/chamber-institutional-comparison-1217`, exact base `08f66e3f02497f8b4f6b5b552387d9db3cb3c309` (#331, V8.4). CH48 (#332) is re-expressed as a **default-off** overlay; `src/`, `index.html`, `tools/qa/comparison-v8_4/` and approved art are untouched (test-enforced).

## What it is
`tools/qa/ch52/` holds `ch52.js`, `ch52.css`, `build.cjs` (copies the V8.4 `Game` and injects the overlay into `dist/ChamberV84-CH52/Game`), `fixture.cjs`, `compare.cjs`, `zoom.cjs`. Build: `node tools/package.js && python3 tools/qa/comparison-v8_4/build.py && node tools/qa/ch52/build.cjs`.
Switch: `?ch52=on` (Alt+Shift+L toggles). With no switch the package is V8.4. The overlay wraps `vLaws`, `vJust`, `vCt` output, reads state only, never touches `G`, `rnd()` or people, and keeps every original node and `onclick` (it moves or annotates them).

| Screen | Overlay change (all original content kept) |
| --- | --- |
| Justice | The nine drafting levers move from the bottom of the right column to a full-width grid under the quarter brief; each button gains an `aria-label`. |
| Courts | The docket moves before the bench. (V8.4 already offers "B · Docket first" under Designs; this is the same idea applied to the default Courts view and is not a new lane.) |
| Laws | A status index sits first, then the lawbook, then the outcome reports and other states' laws that V8.4 shows first. Each law and provision gets a status chip and a reason. |

## Law status semantics (the CH48 defect)
CH48's `lawStat` picks one status per law by severity (`enj` > `active` > `pending` > all-void > ended). That mislabels mixed laws:
- A law with one suspended and two other provisions was labeled "Suspended" although one provision was in force and one scheduled.
- A law with one court-struck and one in-force provision was labeled "In force" and the strike disappeared from filters.
- `void` was always "Struck down", although the engine also uses it for pending provisions canceled by repeal; `ended` hid expiry, supersession, repeal and carried-out repeal provisions.
- Zero-count and stale filters silently fell back to "All".

The overlay classifies **per provision** and lists a law under every status it has (no precedence). Evidence is read from the engine: `blk[].m == "void"` (court strike), `L.st == "repealed"` / `it.rep` (repeal), `out.superseded`, `end <= current quarter` (expired), `done` (carried out). Mixed laws read "Mixed · 1 in force, 1 scheduled, 1 suspended". Tiles: All, In force, Scheduled, Suspended, Struck down, Repealed, Expired or ended, Mixed; counts are laws, so they can sum to more than the total (stated on screen). A zero tile is disabled; an empty result says so and offers "Show all laws". Limitation: a void provision of a non-repealed law with no court record is treated as a court strike (the engine cannot distinguish it).
`compare.json` → `laws[].ch48Mislabels` lists the mixed fixture laws and what CH48 would have called them (2 of 26 in the dense fixture).

## Results (`compare.json`, `zoom.json`, `screens/`)
Fixtures: one seed, roles citizen / legislator / governor, each empty and dense (dense = 24 quarters plus eight hand-built laws covering every status). Matched V8.4 vs CH52-on captures, 1280×720, 1440×900, 1920×1080, 2560×1600@1.25, Laws, Justice, Courts (federal and state): 96 comparisons, **0 failures**.
- Default-off equality: CH52 build without the switch is **pixel-identical** (JPEG hash) and text-identical to V8.4 in all 96 comparisons.
- State: fixture G and RNG identical across builds; rendering with the overlay, every filter click and tab switches leave `G` and `R` unchanged; the lawbook JSON is unchanged by filtering.
- Information: every V8.4 line is present in the candidate (Laws lines are extended with the status reason, never removed); Justice and Courts contain the same lines reordered.
- Counts: each tile count equals an independent count from engine item states; every enabled tile lists exactly the expected laws.
- Overflow: no horizontal overflow at any size.
- Position of the first task element (legislator, dense, 1280×720, px from top): Laws first law 1655 → index 233 (in first screen); Justice levers 1931 → 628 (still partly below the fold); Courts docket 979 → 458.
- Keyboard (1440): Tab stops from the main region to the first docket control 12 → 3; first status tile 1; Enter on the Suspended tile filters; Justice levers 3 → 3 (unchanged). 
- Zoom: 150% and 200% **emulated** by viewport/DPR (24 rows, no overflow, first control reachable). Real headed browser zoom was not available in this container and is not claimed.

## Preregistered task journeys (no human results exist; none are claimed)
Citizen (no seat): "Find which laws are struck or suspended and why." Success: the status and the reason are visible without scrolling past other reports; V8.4 needs a scroll past two report sections. Office holder: "Draft a justice bill from the Justice screen" (lever visible and keyboard reachable), "see what the court will decide next" (docket first). Measures to collect from a human: time to first correct filter, wrong-status reads, scrolls, keyboard Tab count. Until a person runs them, only the automated positions/Tab counts above are evidence.

## Limits
Headless Chromium on Linux, one seed, fixture state, no AT run. Courts overlap with the existing "B · Docket first" lane. Screenshots (`screens/`, V84 vs CH52 pairs, plus three Laws filter states) are committed here, not project-only.
