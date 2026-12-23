# CH146 save and performance evidence

Branch: `freebuff/ch146-save-performance-1222`  
Base pin: `aa9614abc6947886206272fddb882d678404b88d` (#600)  
Candidate package: `desktop-preview/` (actual packaged desktop launcher, `desktop.cjs --no-open`, origin `http://127.0.0.1:47725`, `storage=idb&saveworker=1&tfui=1...`)  
After inventory pin: `8bec4904435e83e459e0104193a645a4b8e40e491d58cf87d099b41ab7fc2046` (`inventoryPinValid: true` in all after benchmark receipts)  
Before inventory pin: `05e02e35d19002cbaa9e9152ec874af4e59a0e5f543471087ad35d8dc793cba9`

## Scope result

- Investigated save corruption, storage failures, memory growth and unnecessary processing on the packaged desktop build.
- No save corruption or data-loss defect was confirmed on the base package: all four reliability scenarios pass before and after the change (`reliability-base.json`, `reliability-after.json`).
- Implemented only confirmed processing reductions in the packaged desktop save paths:
  1. `desktop-preview/src/save-store.js`: added `readBatch` / `peekBatch` (one readonly IDB connection/transaction for all four slots with the same per-slot validation, observation and pending-read semantics). `readBatch` keeps `requireObserved` behavior; `peekBatch` never grants overwrite permission.
  2. `desktop-preview/src/save-browser.js`: startup and archive refresh use the batch reads when present, with the old per-slot paths kept as fallback. Startup keeps the busy paint set by `main.js` instead of painting the menu, then busy, then menu again. `Continue` refreshes the archive quietly and lets `saveBrowserLoad` own the busy paint; error/changed-archive paths still render their notices.
  3. `desktop-preview/src/main.js`: set the initial save-browser busy state before the first `render()` so startup paints two screens instead of three.
  4. `desktop-preview/tools/runtime-profile/inventory.json` and `launch.cjs`: repinned only the changed served files (`src/main.js`, `src/save-browser.js`, `src/save-store.js`) and the inventory SHA.
- No career logic, CSS, art, save schema, RNG, save-worker format, autosave frequency or IDB `durability:"strict"` was changed.

Changed source files and SHA-256:

| File | SHA-256 |
| --- | --- |
| `desktop-preview/src/main.js` | `355cb835ad92c074a614ed08872931127b2b0d1c23f21feb658e37d6a4fca903` |
| `desktop-preview/src/save-browser.js` | `bc57494e103d80e2b0b26c09e5166e982630ed101d7d59cfcef1c61674729c08` |
| `desktop-preview/src/save-store.js` | `adce5db52f2984c8d7f6deabe59bf566ef896e1d96c7b8429d4fcbd4f4f0b8ef` |
| `desktop-preview/tools/runtime-profile/inventory.json` | `8bec4904435e83e459e0104193a645a4b8e40e491d58cf87d099b41ab7fc2046` |
| `desktop-preview/tools/runtime-profile/launch.cjs` | `90561c464bab025b14e0d8ff0a3a74a2c6cd9e542699d461c40cc030facf3177` |

Only those three served `src` files and the two runtime-profile pin files differ from base; `index.html`, `sim.js`, `save-worker.js`, `pack.js`, `menu.js`, `ui.js`, `office.js`, `util.js` are byte-identical (see `afterPackage` / `basePackage` in `benchmark-summary.json`).

## Benchmark method

`candidate-qa/ch146-save-performance.cjs` launches the real packaged desktop launcher with a fresh Chromium persistent profile per invocation, viewport 1440x900, fixed clock `2026-12-19T14:00:00Z`, `--enable-precise-memory-info`. It measures cold startup, 15-tab navigation with real rail buttons, 12 fixed-seed quarters (OH/D/sd42) via the real `nq(1)` button, reload + Continue, JS heap after GC via CDP `Runtime.getHeapUsage`, IDB open counts, save payload and save hash. Quarter 12 reload is compared byte-for-byte by SHA-256.

Base and after invocations were interleaved in three pairs (`base-1`, `after-1`, `base-2`, `after-2`, `base-3`, `after-3`), each invocation `--runs=1`; medians below are 3-run medians over the three base and three after runs. Host timing noise is about ±5–10%, so small end-to-end deltas are reported as observed only. Deterministic operation-count and output differences are independent of noise.

Reproduce (from the CH146 worktree; `NODE_PATH` points at the existing Playwright install):

```sh
export NODE_PATH="C:/Users/dquan/Projects/Republic/node_modules"
node candidate-qa/ch146-save-performance.cjs desktop-preview --runs=3 --label=after --out=after.json
node candidate-qa/ch146-save-reliability.cjs desktop-preview --out=reliability-after.json
```

The base runs used the identical `desktop-preview/` payload from the CH145 worktree at the shared base pin, verified by its `05e02e35...` inventory pin.

## 3-run medians (interleaved base vs after)

| Metric | Base | After | Delta |
| --- | ---: | ---: | ---: |
| Cold startup to ready (ms) | 297.22 | 293.16 | -1.4% |
| Reload to menu ready (ms) | 226.50 | 220.26 | -2.8% |
| Continue to loaded career (ms) | 159.00 | 144.00 | -9.4% |
| Cold IDB opens | 4 | 1 | -75% |
| Reload IDB opens | 4 | 1 | -75% |
| Continue IDB opens | 5 | 2 | -60% |
| Total IDB opens to Q12 | 17 | 14 | -3 (-17.6%) |
| Tab navigation total sync (15 tabs, ms) | 162 | 160 | noise |
| Tab navigation worst sync (ms) | 22 | 17 | noise |
| Tab navigation total painted (ms) | 699 | 703 | noise |
| Tab navigation worst painted (ms) | 86 | 84 | noise |
| 12-quarter wall total (ms) | 1467 | 1482 | +1% noise |
| 12-quarter sync total (ms) | 568 | 592 | noise |
| 12-quarter save total (ms) | 733 | 748 | noise |
| 12-quarter tick total (ms) | 362 | 371 | noise |
| 12-quarter render total (ms) | 312 | 319 | noise |
| Quarter worst wall (ms) | 156 | 162 | noise |
| Quarter worst save (ms) | 83 | 83 | unchanged |
| Heap start (MB) | 4.48 | 4.48 | unchanged |
| Heap end after Q12 GC (MB) | 14.85 | 14.86 | unchanged |
| Heap delta (MB) | 10.37 | 10.38 | unchanged |
| DOM nodes at Q12 | 521 | 521 | unchanged |
| Q12 plain save chars | 1,800,839 | 1,800,839 | unchanged |
| Q12 stored chars | 1,800,839 | 1,800,839 | unchanged |
| Q12 RNG `R` | 1569776679 | 1569776679 | unchanged |
| Q12 save SHA-256 | `abb23cbed204c9097f7b0aeef4a8b3ccff8d426ef4c943936492b2b2d71eb7fd` | same | exact |
| Reload + Continue Q12 exact | true | true | exact |
| Console/page errors | 0 | 0 | exact |

Notes:
- IDB open count is a deterministic wrapper count: cold 4→1, reload 4→1, Continue 5→2, total 17→14. Summed per-open latency is noisy (base 64 ms vs after 79.4 ms median) and is not claimed as an improvement.
- Continue telemetry in the browser probe also showed fewer in-page renders: base `saveBrowserRefreshArchive` + archive final render + load busy render + load final render (4 paints) vs after quiet refresh + load busy + load final (2 paints). Startup paints busy then menu (2) instead of menu, busy, menu (3).
- No memory leak was found in the 12-quarter sample: the 10.37 MB heap delta and 1.8 MB save payload match real simulation state growth (`S`, `USH`, `pool`, bills/done/al) with no accidental duplication or safe pruning candidate identified. Packed vs plain storage was already plain JSON on base; schema was preserved.

## Reliability scenarios

`candidate-qa/ch146-save-reliability.cjs` (real packaged desktop, fresh profile per scenario) passes on base and after:

| Scenario | Result | Coverage |
| --- | --- | --- |
| `deterministic` | PASS base + after | Q6→Q12 replay byte-identical, reload+Continue Q12 exact, fresh profile same Q12 hash, no errors |
| `quotaAndAbort` | PASS base + after | Injected `QuotaExceededError` reported, beforeunload guarded, previous Q1 record preserved byte-for-byte, reload loads Q1, retry Q2 deterministic revision 2 with notice cleared, aborted transaction rejected/empty, error text preserved |
| `corruptOlderLegacy` | PASS base + after | Legacy plain localStorage slot loads exact; corrupted IDB and corrupted packed legacy slots marked bad/refused without changing live career; v10 migrates to v11 + `cau` array; cross-tab legacy and IDB conflicts refused with newer record retained; no errors |
| `storageUnavailable` | PASS base + after | With `indexedDB` undefined: ready with 4 slot errors, career advances, failure reported, exportable, no errors |

## Evidence files and hashes

| File | SHA-256 |
| --- | --- |
| `candidate-qa/ch146-save-performance.cjs` | `4d594f208253c07e6c499652b5f94a555099550f23dd40acca89a7e097a6617d` |
| `candidate-qa/ch146-save-reliability.cjs` | `b054e5b31638b9effaa7e0f1a1059c967326fd6681f70e83b0e98ee67756229e` |
| `benchmark-summary.json` | `1436ba0cb88ea7a46db748a57e06c8105621669196276c2ffdbc149e236fb449` |
| `benchmark-base-1.json` | `5f9e9ae8da8c0d417885f1b9adc194bf05cbcb999b4f67892da166ddfd98a64c` |
| `benchmark-base-2.json` | `da4130b51b27525eef6a31570d3164e5e62113fc3c5776765a3630d727cc3ebe` |
| `benchmark-base-3.json` | `8f3dee63cbe8b99bfe415ed7d3e349d555f5b185ddde6790be2286d1956d45b0` |
| `benchmark-after-1.json` | `e222ff70125cf37eb89af4fc23a7f533be4b555f516fc9b8a428fc69fdf90bdb` |
| `benchmark-after-2.json` | `cd0d330926a44155bcb28b547710484227e7386afab23a0ab08384ea55cb2142` |
| `benchmark-after-3.json` | `47714119e874b3df83c79d610b9189fd09e550a00343f79749456e3a07f3669e` |
| `reliability-base.json` | `646d148b6cb60ecdbe181ce8765faa88b4e62292b1ac6ff2465b119527318a00` |
| `reliability-after.json` | `5cbc8a36e768dccc8bc1c7673bdb25c99d5b4d51762b9f8f6f47629164f9a27a` |

## Holds and migration notes

- Canonical root `src/` and overlays were not edited; the newer save store/worker behavior and these startup/Continue processing reductions exist only in `desktop-preview/`. Reconciling them into the canonical root is a separate migration owned by the desktop-preview/canonical reconciliation work; do not treat this branch as production source.
- Freebuff 1 owns CSS/layout/UI readability; Claude 1 owns career causality and canonical reconciliation. No files in their scopes were touched.
- Production was not merged or deployed. Branch is draft PR only.
- Deliberately not changed: IDB `durability:"strict"`, save format/schema, pruning, autosave frequency on `nq`, worker serialization. Continue still re-reads the chosen slot after the refresh (2 IDB opens); collapsing that to one authorized read remains a possible follow-up if needed, but the current patch keeps the existing observation/conflict rules simple.
