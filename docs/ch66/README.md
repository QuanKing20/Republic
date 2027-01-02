# CH66 — Election lifecycle and campaign honesty corrections

Branch: `freebuff/chamber-election-lifecycle-1218` · Base: `6ae48a93daba03af8f0d0cbf11e1a2269aa6c9fc` · Mission: Federalis #65 comment `7850945087`.
No production merge. Scoped source corrections and an unpinned `hq.js` override keep the pinned CH61/CH19/CH56 comparison overlays untouched.

## Contents

- [`USER-SUMMARY.md`](USER-SUMMARY.md) — plain-language player summary.
- [`EVIDENCE.md`](EVIDENCE.md) — defects, fixes, seeds, real-click receipts, overlay findings, test/build results and limitations.
- `receipts.json` — raw play receipts (state snapshots, action log, UI text, overlay comparisons, old-save import). Large raw save strings are stored as byte count + SHA-256; everything else is verbatim.
- `shots/` — 19 screenshots (1440×900 JPEG) captured from the built offline package.

## Reproduce

From the worktree with the pinned build scripts and Playwright available:

```sh
rm -rf dist/ChamberV841 dist/ChamberV842 dist/ChamberV84Consolidated
python tools/qa/comparison-v8_4_1/build.py
python tools/qa/comparison-v8_4_2/build.py
node tools/qa/ch61/build.js
python tools/qa/ch61/package.py
git checkout -- docs/ch61/package.json

NODE_PATH="<path to node_modules with playwright>" node tools/qa/ch66/audit.cjs
# Subsets: --only=negative | incumbent | withdraw | overlays | oldsave
node --test tests/ch66-election-lifecycle.test.js tests/campaign-lifecycle.test.js \
  tests/career-coverage.test.js tests/election-lost-primary.test.js tests/m11.test.js \
  tests/m6.test.js tests/grassroots.test.js tests/calendar.test.js tests/audit4.test.js tests/primary.test.js
```

Entry used: `dist/ChamberV84Consolidated/Game/index.html` (local `file://`), SHA-256 `68a3367e9bde8c6837baba04dec2ce65a2757a6c4f21b4b6b37a08d7c99403ea`.
Rebuilt internal ZIP: `dist/Federalis-Chamber-Consolidated-Internal-1218.zip`, 16,523,377 bytes, SHA-256 `5af093e8023151c510d01adebf85de27c636af71c2266d12c928ecef08a4fcb2` (timestamp-dependent; `docs/ch61/package.json` was restored and not modified).
Browser: Playwright 1.65.2 Chromium headless, offline, viewport 1440×900, `?ch42=off` appended to every route.

## Scope and honesty notes

- All played journeys use the built offline package and real Chromium clicks. The incumbent journey uses the game's normal incumbent start for seed 202 (California Democrat, sitting State Representative); no synthetic state injection was used in any CH66 journey.
- Seeds: 101 (Ohio Democrat organizer, loss and next-cycle re-entry), 202 (California Democrat incumbent), 303 (Ohio Democrat withdrawal and same-cycle re-entry).
- No production merge, no spending, no new dependencies, no edit to pinned `src/screens.js`, `src/office.js`, `src/career.js` or the CH19/CH56 overlay files.
- The public-policy pledge disclosure is covered by unit tests; the seed-101 real-click path did not generate an inbox public-policy pledge, so no real-click pledge receipt is claimed (see `EVIDENCE.md`).
- Reporting receipts are posted on #63 and #65 with the final branch SHA after release.
