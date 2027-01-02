# CH68 — Combined successor candidate (internal)

**Status:** INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE. No production merge, release approval, default change, owner acceptance or new art.

- Branch: `freebuff/ch68-combined-successor-1218`
- Base: `45343068927caf75cd3f88b5952b7fbe9fad7aa0` (#353 CH65)
- Incorporated CH67 `54a32f6c80e8f57573a4ba5810e571878ca22ff5` (#354 Stories/Laws workspaces, pinned evidence preserved)
- Incorporated CH66 `a0131f98988112475cf1d1e230192e51ea3d0f32` (#355 election lifecycle mechanics, intentional production mechanics delta)
- Candidate build: `dist/ChamberV847` (manifest `CH68-MANIFEST.json`, copy in `docs/ch68/manifest.json`)
- Single-extraction ZIP: `dist/Federalis-CH68-Combined-Successor-1218.zip` — **18,766,454 bytes**, SHA-256 **`52ac0ff5b14485e2eaa512df45095e5db14ae537539fb58b2393cf689a31cf2a`** (hosted CI artifact, adopted like CH65; local Windows build before adoption was `5aac6bdb…`, differing only in 7 inherited upstream manifest/sums files while all Game files were identical), 723 entries, 720 files verified on fresh extraction, 0 nested ZIPs
- Entry `index.html` SHA-256 `04cbc1a8b4779a0eef89eb33954eb9142952651a297caeb52fc2d727497b17ba`; launcher SHA-256 `6b18c7b0b5fe9dea8d0d4819922ab4db34202960642b1259acfda3fad70a02dd`.

## How to run (plain steps)

1. Extract `Federalis-CH68-Combined-Successor-1218.zip` once to a new folder (no nested archive).
2. Open `LAUNCH.html` to choose one of 21 modes, or open `Game/index.html` directly for the all-off default.
3. Laws A and Stories B are preferred provisionally by the reviewer; all alternatives stay available and nothing is selected automatically.

## What was integrated and how

- **CH66 mechanics (production source delta).** The CH66 seven-file source correction is in the tree (`src/calendar.js`, `src/candidacy.js`, `src/econui.js`, `src/grassroots.js`, `src/help.js`, `src/hq.js`, `src/sim.js`) and is rebuilt into the candidate through the CH65 layer. It changes real simulation and text, not a visual overlay: losing ends that campaign, the next cycle needs fresh signatures/declaration, sitting officeholders keep the lawful automatic campaign with truthful "Re-election campaign open" text, and next-election dates point to 2030 after a 2028 loss.
- **CH67 overlay (Stories/Laws workspaces A/B).** Verified against pin `54a32f6c8` and loaded after CH63 CSS/JS, before CH61-R1 and CH65-R1. All 16 CH65 modes are preserved; the CH68 launcher adds `stories-a`, `stories-b`, `laws-a`, `laws-b` and `provisional-combined` (`?ch67l=A&ch67s=B`), giving 21 modes with default `Game/index.html` all-off.
- **Colliding output isolated.** CH67's standalone `tools/qa/comparison-v8_4_5/build.py` used `dist/ChamberV845`, which is CH65's output. CH67 now writes `dist/ChamberV846` and records `isolatedOutput`; CH68 writes `dist/ChamberV847`. Earlier CH65 ZIP/receipts and historical pins are untouched.
- **CH68 package-only phase-label corrections** (applied to the built candidate copy only; production layer sources and earlier pins unchanged):
  - **CH19 next year after loss:** `Game/src/elections.js` uses `nextBallotYr(k)` for next-cycle references after a lost campaign (2030 after a 2028 loss) instead of the stale current-cycle year.
  - **CH19 primary labels:** filed-status heading reads "On the primary ballot" with primary date during a primary; the poll badge and operations metric read "Polling if nominated" instead of unqualified "Ahead/Behind"; the presidential poll label is conditional. `C` is guarded so a new career with no campaign does not throw.
  - **CH56 primary label:** `Game/src/raceview.js` wraps the production `cdView()` card during a primary to read "On the primary ballot: …" and "You filed for the … primary." instead of the old general-election wording.

## Verification (author-collected, offline Chromium on this machine)

| Evidence | Result |
| --- | --- |
| `docs/ch68/verify.json` | **0 failures**; 60 tab captures (15 tabs × default + combined × dense + sparse), 0 page errors, 0 console errors, 0 horizontal overflow; CH67 default-off text parity 2/2; CH67 evidence-mode state/RNG purity 5/5; real quarter advance q10→q11; save export 1,645,789 bytes imported with exact state hash; CH19/CH56 phase-label checks **12/12** |
| `docs/ch68/receipts-ch66.json` | CH66 real-click audit on candidate `dist/ChamberV847`: seeds 101/202/303, primary loss/re-entry/incumbency/withdrawal, old-save import, 8 modes; **0 errors** (fresh rerun on final build) |
| `docs/ch68/ch67-verify.json` | CH67 checks on combined candidate `dist/ChamberV847`: **0 failures, 0 errors**, 48/48 authentic law-transition records, default-off text parity 0 mismatches, state/RNG parity 0 mismatches, keyboard 4, axe 0 violations |
| Focused tests | `node --test` on CH68/CH67/CH65/CH61/CH63/CH59/CH66/campaign/career/election-lost-primary/m6: **106 pass, 0 fail** |
| Package | Fresh extraction verified all 720 files against SHA-256 sums; 0 nested ZIP; 21 launcher modes; default all-off |
| Screenshots | `docs/ch68/shots/` (60 tab captures plus 19 real-click CH66 journey captures) |

## Remaining defects and limits

- **Not independently reviewed or accepted.** Author-collected evidence on one Windows machine; no merge. Hosted CH68 workflow run `50398571575` (head `0ce3d4b86`) built and uploaded the package artifact and failed only the transferred `career-coverage` test below; no hosted gate waiver.
- **Hosted CH68 workflow** `.github/workflows/ch68-combined-successor.yml` was run on the draft PR. Run `50398007476` (head `b3c3e0c`) failed one focused test on the hosted Linux/Node 22 runner: `tests/career-coverage.test.js` line 41 'held the State Senate' (fixed-seed 60-quarter ascender career did not reach the rung); the same test passes locally on Windows/Node 26 in the 106/106 focused run. It is a CH66-transferred test/strategy threshold issue, not touched or weakened here, and is reported for follow-up in #63/#65. Exact results for the final head are linked on PR #357.
- **Hosted CH65 regression failure in the base** (`Regression shard 1/4`, `career-holdout` 1/5 vs required ≥2) is a pre-existing gate outside this candidate; `tests/career-holdout.test.js` passes locally (4/4). Not weakened or waived.
- **CH65 unresolved visual items remain:** default People shared portrait assets and 45% initials coverage, People A tall default, repeated hero/metric strips, CH59 History A large empty area, CH59 Economy rough ticks, sparse Legislature/Laws dead space, Chamber seating below initial 1440×900 viewport; portrait identity/coverage remains a dedicated follow-up.
- **CH56 overlays** still lack the production phase tracker (labels are corrected; layout unchanged). CH19/CH56 are comparison layers, not production screen replacements.
- **CH67 engine note:** `repealLaw` clears `it.blk`, so court provenance on a later-repealed provision is still lost; needs a separate simulation provenance audit.
- **CH66 public-pledge disclosure** is unit-covered only; no real-click pledge receipt is claimed (same limit as CH66).
- **CH67 historical receipt** `docs/ch67/verify.json` was produced on PR #354 head with output `dist/ChamberV845`; it is preserved unchanged as historical evidence. Standalone CH67 output is now `dist/ChamberV846`.
