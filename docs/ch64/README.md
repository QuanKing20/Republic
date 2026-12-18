# CH64 — Independent player-driven political functionality audit

Branch: `freebuff/chamber-player-outcome-audit-1218` · Base: `031f3eaf82a83f5495e0be6c433ed3b7f4ce0ad5` · Mission: #65 comment `7848818455`.
No production changes or merge.

## Contents

- [`USER-SUMMARY.md`](USER-SUMMARY.md) — spoiler-free summary of the player experience.
- [`EVIDENCE.md`](EVIDENCE.md) — technical evidence: build hashes, seeds, before/after state, actions, outcomes, findings, limitations.
- `journey-evidence.json` — raw snapshots/actions for J1 (organizer), J2 (legislator) and J3 (governor, labelled synthetic start).
- `order-probe-evidence.json` — raw evidence for the governor order + state-court follow-up.
- `shots/` — 29 screenshots (1440x900 JPEG) captured from the built offline package.

## Reproduce

From a checkout with the pinned build scripts and Playwright available:

```sh
# Build the offline package (from the task pins)
python tools/qa/comparison-v8_4_1/build.py
python tools/qa/comparison-v8_4_2/build.py
node tools/qa/ch61/build.js
python tools/qa/ch61/package.py

# Play the three journeys with real Chromium clicks
NODE_PATH="<path to node_modules with playwright>" node tools/qa/ch64/audit.cjs
# Resume/split:
NODE_PATH="..." node tools/qa/ch64/audit.cjs --only=J2,J3
NODE_PATH="..." node tools/qa/ch64/audit.cjs --only=J3 --out=journey-evidence-j3.json

# Governor executive order + state court follow-up
NODE_PATH="..." node tools/qa/ch64/order-probe.cjs
```

Entry used: `dist/ChamberV84Consolidated/Game/index.html` (local `file://`, `?ch42=off`).
`index.html` SHA-256 `68a3367e9bde8c6837baba04dec2ce65a2757a6c4f21b4b6b37a08d7c99403ea`.
Rebuilt ZIP SHA-256 `edcfaf5fdcc3a4d3bddc0d266626fc8c1d06953499e9d0d90e6e834ff6c4b379` (16,520,764 bytes; timestamp-dependent, differs from committed `docs/ch61/package.json`; that file was not modified).

## Scope and honesty notes

- All in-journey actions were real clicks/typing in the built offline package. Only the J3 governor start and the identical order-probe start use the labelled synthetic fixture documented in `EVIDENCE.md`; every decision after setup is real gameplay.
- Outcomes were not forced: the organizer lost the primary, the legislator's bill stalled for lack of pressing, and the governor's order was challenged and expired (case closed moot).
- No owner saves, no paid resources, no production code or merge. Evidence authored on one Windows machine with Node v26.14.0 and Playwright 1.65.2.
- Reporting receipts are posted on #63 and #65 with the final branch SHA after release.
