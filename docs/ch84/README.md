# CH84 — Interruption-Safe Packaging

Mission: #65 comment `7870578549`, review #63 comment `7870278639`. Branch `freebuff/ch84-package-isolation-1219`, exact base #368 CH76-F `8ab5ce3eaed8ce81fb5a3a187956b23f7c9f1d7c`. Status: **INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE. No production merge, gameplay/graphics/package selection change or spending.**

## Problem

The CH76 package gate (`tools/qa/ch76/ci-package-gate.js`) temporarily replaced the 16 corrected runtime files in the live checkout with pinned CH73 blobs, ran the historical build, and restored the branch sources in `finally`. A forced termination (`SIGKILL`) in that window left the live checkout silently stale (reproduced by the independent review: 16 changed files after kill). Packaged ZIPs could also differ between Windows and Linux.

## Implementation

- `tools/qa/ch76/isolate.js`: creates a disposable detached `git worktree` under the OS temp directory with a PID marker (`republic-ch76-hist-*`), forces a canonical LF checkout (`-c core.autocrlf=false -c core.eol=lf`), and fails closed if any historically raw-hashed input contains CRLF. `cleanupStale()` removes only dead-owner scratch worktrees for this repository (live runs are skipped), prunes worktree metadata and deletes the scratch directory; `createScratch()` always cleans up on setup failure and exposes idempotent `cleanup()`. On `blob:none` partial clones, `ensureBaseTreeBlobs()` explicitly fetches the base-CH73 blobs of paths changed since CH73 (bounded, fail-closed) so the full base worktree checkout needs no lazy fetch; the 140 recorded pinned blobs stay unchanged.
- `tools/qa/ch76/ci-package-gate.js --prepare` now:
  1. unshallows/checks ancestry and runs the fail-closed pin preflight in `ROOT`;
  2. removes stale scratch worktrees left by an interrupted run;
  3. builds the frozen `CH65 -> CH68 -> CH71 -> CH73` historical chain in the scratch worktree at exact base CH73 `0083e09e…`;
  4. verifies the generated CH71/CH73 ZIPs against the committed receipts (`docs/ch71/package.json`, `docs/ch73/package.json`) byte-for-byte;
  5. overlays the 16 corrected CH69/CH74 runtime files only inside the scratch tree, runs `tools/qa/ch76/build.js --force`, verifies the generated CH76 manifest equals `docs/ch76/manifest.json`, packages CH76 and verifies the ZIP against `docs/ch76/package.json`;
  6. publishes generated `dist/` outputs to `ROOT/dist` only after all checks pass, then verifies all three receipts with `--check` logic.
  `finally` removes the scratch worktree on error; `SIGINT`/`SIGTERM` also clean up. The live checkout's `src/`, `docs/` and other tracked files are never written.
- `tools/qa/ch76/posix_package_runner.py`: runs the **unmodified pinned** CH71/CH73 `package.py` scripts while supplying canonical POSIX relative-path ordering (`sorted(..., key=p.as_posix())`). `tools/qa/ch76/package.py` uses the same ordering key. No pin or assertion is relaxed.
- `.gitattributes`: keeps LF on every checkout for `tools/qa/comparison-v8_4_2/*` through `comparison-v8_4_5/*`, whose historical Python builders hash raw `read_bytes()`.
- Test-only failpoints: env `CH76_GATE_TEST_FAIL=<stage>` throws and `CH76_GATE_TEST_HOLD=<stage>` pauses after writing `CH76_GATE_TEST_MARKER`; off unless explicitly set. Stages: `scratch-created`, `historical-built`, `ch76-built`, `published`.
- New dedicated workflow `.github/workflows/ch84-interrupt-safe-packages.yml` runs preflight, isolated prepare, `--check`, `tools/qa/ch84/proof.js`, artifact upload and the focused CH84/CH76 descendant test suite. Existing CH76 workflow, `test.yml` gate and historical pins/builders are unchanged.

## Windows hash mismatch — root cause and correction

- Historical builders `comparison-v8_4_2..5/build.py` record SHA-256 of raw bytes of `chamber-ch58/59/63/67` files and `ch52-status-patch.py`. A Windows checkout with `core.autocrlf=true` (this repo's local default) turned those files into CRLF, producing different hashes in `CH58.json`, `CH59.json`, `CH63*.json`, their inherited copies and `PACKAGE-SHA256SUMS.txt` (7 entries, same sizes, different SHA-256). This was **not** a pin mismatch.
- Even after LF checkout, Windows `pathlib.WindowsPath` sorts paths case-insensitively (`Game/assets/...` before `Game/HOW_TO_PLAY.txt`) while POSIX sorts case-sensitively, changing ZIP entry and checksum line order.
- Fix: LF-forced scratch worktree + LF `.gitattributes` + POSIX ordering shim for the pinned historical packagers. No pins were changed or weakened.
- Result on Windows (verified against the extracted hosted artifact from run `50509001366` / `50507769252`): all three ZIPs are **byte-for-byte and entry-for-entry identical to hosted Linux**:

| Package | Bytes | SHA-256 | Entries | Inventory digest |
| --- | ---: | --- | ---: | --- |
| CH71 | 18,815,862 | `f215b48279fda16c6f511c7856b43ecb7d31691794c8b3ab57df4f00865bb882` | 728 | `88dc665d…` |
| CH73 | 18,856,735 | `02f51942d46f196ccc5335596faf6e5bffaf28e4b28fe770bd1c1e183cd0d382` | 733 | `bae16916…` |
| CH76 | 18,876,051 | `5acdad87d2bb5f076a004947677ee7809102274fdd145532ceabbf38ed6d2408` | 735 | `d5f00eae…` |

- `docs/ch73/package.json` previously recorded the CRLF-affected local Windows hash `c781ac8d…`; it now records the canonical hosted hash `02f51942…` (same bytes/entries). The old value remains in git history and the historical note is kept in `docs/ch73/README.md`.

## Proof (`docs/ch84/evidence.json`)

Command: `HOSTED_DIR=<extracted hosted artifact dist> node tools/qa/ch84/proof.js`.

- **Deliberate failure** at `scratch-created`: exit 1, failpoint reported, scratch dirs `[]`, scratch worktrees `[]`, tracked files unchanged. Exact local timings are in `docs/ch84/evidence.json` (about 14 s per gate invocation with pin preflight).
- **Forced SIGKILL** at `historical-built` (after historical chain/package verification, before CH76 overlay): scratch `src/util.js` LF SHA-256 `34fd1d12…` equals base CH73 blob while live `src/util.js` stays corrected `c200f5bd…`; live tracked hashes unchanged while paused and after kill; scratch worktree remains listed and isolated.
- **Recovery**: next `ci-package-gate.js --prepare` logs `PACKAGE-GATE CLEANUP: removed 1 stale scratch worktree(s)`, exits 0; scratch dirs/worktrees `[]`; tracked digest and `git status` unchanged; `--check` exit 0.
- Tracked-file digest over 4,641 indexed files is identical before/after all checks (baseline `6520597b…`), including all 16 runtime sources.
- Package inventory/hash comparison against the extracted hosted artifact: CH71/CH73/CH76 `byteEqual true`, `entriesEqual true`, identical inventory digests above.
- Timings include pin preflight on each gate invocation (about 14 s local); the scratch worktree add/remove overhead is small compared with the historical build. Hosted timings are recorded in the PR/receipts after the exact-head workflow run.

## Tests run locally

- New `tests/chamber-ch84.test.js`: 4/4 pass (static isolation guards, retained pins/CH76 gates, proof evidence, synthetic SIGKILL isolation/cleanup with real worktree). Includes live-owner skip and CRLF fail-closed guard.
- Existing focused CH76/CH73/CH71 package tests: 25/25 pass together with CH84.
- Focused workflow suite (CH84 + CH76 descendant + CH73/71/70/68/67/65/63/59/61 + CH66 lifecycle, campaign, save, election, M6, holdout, M14b, productivity, nominee): see PR receipt.
- `tools/qa/ch73/ci-package-gate.js --check` and `tools/qa/ch76/ci-package-gate.js --check` pass against the rebuilt canonical ZIPs.

## Limits

- Scratch worktrees are local temporary directories; an interrupted run always leaves them until the next prepare (never the live checkout), and dead-owner cleanup is verified. Live-owner concurrent runs are skipped, not deleted.
- Proof uses a test-only hold failpoint to place the SIGKILL deterministically; the isolation itself does not depend on the failpoint.
- Windows run is local (Node 26, Python 3.15, Chromium not needed); hosted verification is Linux. No mobile/browser interaction change was made.
- Historical CH73 receipt hash corrected from the old Windows CRLF value to the canonical hosted value; package bytes and all commit pins are unchanged relative to the hosted artifact.
