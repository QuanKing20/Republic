# TECH-CODEC — isolated save-performance study, December 19, 2026

**Status: experimental; DO NOT promote.** Pinned CH102 archive (Library artifact Republic-CH102-Design-Portrait-Comparison.zip), SHA-256 `07b510b3917944d7958f41faba60e0e1b19d5384abae9e5e0d454bb6aa60fe5d`, CH102 branch head ddf871fbdab6ac5d7dd37981ed7746d8098346c6. This branch publishes the reproducible implementation and receipts, not edits to the production game, personal saves, assets, or launch defaults. The lab builder produces an isolated copy whose only changed input member is Game/src/pack.js; it adds a separate build receipt. The original CH102 manifest intentionally remains the original input manifest, not a manifest for deployment.

## What changed and why

Profiling the Texas seed 19 disposable six-year fixture found synchronous save 151.5 ms, simulation tick 61.8 ms, packText 86.8 ms, pkLz 65 ms. The codec experiment preserves RPP1 token layout, decoder bounds and checksum while using a 4-byte multiplicative hash, a 6-entry search chain (old: 12), and native strict UTF-8 decoding with legacy fallback on malformed inputs. Flag `techcodec=1` explicitly enables both; without it the old output matches byte for byte in the tested corpus. No storage migration. Optimizer exploration rejected word-at-a-time matching and smaller hash chains which worsened latency or compression. Native decoding by itself merits a separately qualified follow-up.

### Fresh-browser holdout (not the tuning corpus)

Four seeded fixtures at 1440x900, isolated browser contexts, one click per arm; component measurements use nine interleaved repetitions per case. Times are elapsed milliseconds; lower is better. Percentage reductions in component latency are medians of per-case reductions (midpoint for four cases).

| Fixture | Pack reduction | Unpack reduction | Packed characters reduction | Save section old → fast | Entire quarter call old → fast |
|---|---:|---:|---:|---:|---:|
| FL 53 Q12 | 21.2% | 42.3% | 2.6% | 79.2 → 82.0 | 180.9 → 247.1 |
| CA 71 Q40 | 16.5% | 37.8% | 2.7% | 123.2 → 105.3 | 208.9 → 267.8 |
| NY 91 Q100 | 15.9% | 30.7% | 2.2% | 195.5 → 146.8 | 276.7 → 307.5 |
| NH 123 Q32 | 15.6% | 42.9% | 2.1% | 174.3 → 174.1 | 284.1 → 356.4 |
| Median | 16.2% | 40.1% | 2.4% | — | — |

Failed the preselected 20% pack / decode improvement gate; slower end-to-end in all four single-click samples. Measurement order and fixture warmup may affect whole-click measurements; no claim of end-to-end improvement. Do not override this gate or use training means to qualify. Exact save-state parity and old/new decode/real Continue parity passed across the four fixtures. Compatibility included 65,792 one/two-byte sequences, 5,000 seeded byte arrays, 8 unusual Unicode packed strings, 11 disposable career-save strings and 88 corrupted streams. Gate accepted the real evidence and rejected 12 deliberately invalid copies. It validates hashes and receipt structure, not cryptographic provenance of browser observations; an independent rerun and hosted regression are still required. These are synthetic careers advanced with tick(1), not natural gameplay or owner saves.

## Reproduce

Inside an empty scratch directory (not the source checkout), put the exact CH102 archive in input/. Requires Python 3, Node 24, Playwright and an installed Chromium (set CHROMIUM_EXECUTABLE to its path; scripts fall back to /tmp/chromium). Make Playwright resolvable to the scripts, e.g. set NODE_PATH to the checkout's node_modules. Do not use the user's live game profile or origin. In the commands below set LAB to the absolute path to this repository's tools/qa/tech-codec folder.

```sh
mkdir -p exact
python "$LAB/build.py" input/Republic-CH102-Design-Portrait-Comparison.zip candidate
python -m zipfile -e input/Republic-CH102-Design-Portrait-Comparison.zip exact
node "$LAB/profile.cjs"
node "$LAB/corpus.cjs"
python "$LAB/experiment.py"
node "$LAB/micro-direct.cjs"
python "$LAB/hash-experiment.py"
node "$LAB/hash-micro.cjs"
node "$LAB/compat.cjs"
node "$LAB/browser.cjs"
node "$LAB/gate.cjs" exact/Republic-CH76-Qualified-Combined-1219 candidate input/Republic-CH102-Design-Portrait-Comparison.zip browser.json compat.json > gate.json
```

The raw synthetic save strings stay in scratch; only scripts and aggregate receipts are checked in. The receipts in docs/tech-codec are from this lab run; browser timings will vary. The candidate uses the normal CH102 launcher query plus `&techcodec=1`, but only for controlled testing on an isolated origin. Do not use it as an upgrade installer.

## Next engineering priorities

1. Split native decoding from the hash/chain change and qualify on actual load/Continue durations, not just decoding. Use balanced randomized paired browser runs, fresh contexts, repeat each real quarter action with the same seeded snapshot, and report p50/p95 along with per-component duration. Include a real player choice, election, save/continue and long-career case; monitor errors, memory, deterministic save state, and visual gates. Both p50 and p95 end-to-end must not regress before considering a default.
2. Integrate with existing TECH-SAVE transaction work (#393), not a second independent save pipeline. Explore a worker-backed serialized immutable snapshot with a bounded queue, transaction version fences, exact legacy compatibility, last-known-good fallback, crash/reload/close/back-to-back writes, storage quota and recovery tests. Worker transfer and structured-clone costs must be benchmarked, and the compatibility migration must retain rollback. Do not switch storage on the live build without qualification.
3. Add measured development-cycle improvement next: deterministic fixture fingerprints and impact-mapped validation, never skip broad hosted regression for integration. Record baseline and candidate wall time, cache hits, invalidation negative controls, and compare every required gate. Preserve existing portrait and gameplay gates.
4. Audit render long tasks (browser tracing + explicit component spans) after each quarter; optimize only proved repeated work, using candidate-only flag and exact state and visual parity checks. This should precede speculative engine replacement.

No extra costs or paid services. No release approval, production merge, or hosted regression claim.
