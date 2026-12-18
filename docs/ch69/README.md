# CH69 — Regression isolation and repair

- **Mission:** Republic #65 comment `7853780503` (CH69); intake #63 comment `7853780208`.
- **Branch:** `freebuff/ch69-regression-gates-1218`
- **Owner:** `fb2-ch69-regression-gates-1218`
- **Exact base:** `a0131f98988112475cf1d1e230192e51ea3d0f32` (#355)
- **Draft PR:** https://github.com/QuanKing20/Republic/pull/356 (base `freebuff/chamber-election-lifecycle-1218`, the #355 branch)
- **Status:** draft only; no production merge, no spending, no seed change, no threshold change, no historical receipt rewrite.

## What was reproduced

1. **Hosted career-holdout failure (#353 base `45343068927caf75cd3f88b5952b7fbe9fad7aa0`).** Run `50384583835`, shard 1 job `155451767739`, Node `v22.24.0`, failed `tests/career-holdout.test.js:43:10`:
   `passive and noisy play is not ejected from every office (1 of 5 hold one)`.
   The raw hosted job log is `logs/hosted-50384583835-shard1-job155451767739.log`.
   Prior CH26/CH49/CH62 records identified host-native `Math.pow` last-bit differences on Node 22 vs Node 26 as the simulation divergence; CH69 confirmed the same energy failure on Node 26 at baseline #353.
2. **M14b energy rate caps.** On baseline #353 and #355, Node 22 passed and Node 26 failed deterministically with
   `customers pay less meanwhile: 12.183093980053652 vs 12.182322983444283`.
   No CH66 change touched energy; the failure predates CH66. Portable power fixes both runtimes.
3. **CH61 raw byte/hash scope.** On base #355 a Windows checkout had CRLF in six pinned overlay files, so the raw-SHA-256 test failed even though the committed LF blobs match every expected hash. `.gitattributes` now marks those six files `-text`; the pinned blobs are unchanged.

## Fixes, in separate commits

- `5efcc226f09942786827542d9f74ee06b762c2cc` — `src/util.js` now carries the qualified CH23/CH49 double-double `rPower`; all executable `Math.pow` and `**` gameplay sites use it; `src/story.js` and `src/exec.js` no longer call `rnd()` inside sort comparators (`rPickTop`, `rShuffle`). Save format and old saves are unchanged.
- `6b14365260df4ab118ffba9d768d0449923220e5` — regenerated `QA/screenshots/save-integrity/gov.json` and the current governor screenshot through `tools/qa/save/gov-integrity.js`; `rejects: []`, `maxDiff: 0`. This also heals the stale `src/sim.js` blob left by CH66.
- `22b63e0ff05f85d0211ec7a8bc1a0cfe225719b7` — `.gitattributes` keeps the six pinned CH61 overlay files byte-exact LF on every checkout.

## Verification summary

- Career-holdout: Node 22.24.0 and Node 26.14.0 both pass 4/4; both hold 2 of 5 at Q64; all five Q64 snapshots are byte-identical across the two runtimes (`holdout-after.json`).
- M14b rate caps: Node 22 and Node 26 both pass after the portable math fix.
- Local exact CI shard 1 command with Node 22.24.0: exit 0, 242 files total, shard 1 = 56 files, **425 tests: 416 pass, 0 fail, 9 skipped**, 204.8 s (`logs/shard1-node22-exact-ci.log`).
- CH66 focused 10-file suite: **130/130 pass** on Node 26 (`logs/ch66-focused-130-node26.log`); executable math/save subset 61/61 pass.
- CH61 test: 10/10 pass; six committed LF blobs still match expected SHA-256 pins.
- Save-integrity test: 10/10 pass; executive-optin tests 22/22 pass.
- Hosted full shards: the draft PR is published; CI result is recorded in the PR and final receipt when available. No local full-suite claim is made.

Details are in `EVIDENCE.md`; machine-readable figures are in `receipts.json`; raw logs are under `logs/`.
