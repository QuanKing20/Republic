# TECH-CACHE-1219 — guarded local test reuse and bounded queue

Isolated successor to draft #406, exact base `188b7c82dee91d35205f192871d8835a9b1c04dd`. No game, save, portrait, production branch, release gate, or hosted workflow changes. Developer-only implementation in the existing tools.

## Defects demonstrated and corrected

- Previous cache key reused a pass across environment and checkout changes, ignored module bytes and Git-normalized raw byte changes. It accepted future-dated success records and published a result under the pre-run key even if a test changed files. Runtime and exact worker count were absent.
- A nested `NODE_TEST_CONTEXT` marker could cause a new Node test suite to execute zero files and exit successfully. A signaled generic command could also become exit 0.
- The advertised `--wait` returned immediately for a live owner. The correction uses bounded monotonic polling and an exclusive stale-recovery mutex to prevent two new-version reclaimers moving one another's new live lock. A live owner is never stolen; an orphaned recovery mutex fails closed.
- #406's hosted regression shard 2, job 155952404169 / run 50542219998, failed its previous prose/QA-image assertion. That assertion is now split: unreferenced prose can still skip the local suite, but unclassified QA image evidence forces the full selection. Additionally, direct test references to prose (e.g. the existing test that reads docs/RESOURCES.md) select those tests; an unreadable reference inventory falls back to all. This remains a heuristic, not complete dependency discovery.

## Implementation

Cache schema v2 uses full SHA-256 over length-framed inputs, including checkout realpath, runtime/platform, inherited environment, exact executed command, Git index/diff, all tracked raw file bytes plus a bounded inventory of ignored and untracked files. Old cache records cannot be reused. Only valid non-future passing receipts within the TTL are reusable. A hit is rechecked; a new pass is published only when pre/post observations match. Cache writes use an exclusive temporary file then rename. The runner acquires the lock before cache/selection and measures available resources after waiting; duplicate overlapping runs serialize and may reuse the first exact pass. No-cache requests skip fingerprinting.

Only runner-generated untracked lock/cache/log files are omitted; other ignored files are inspected. No environment values are written to the receipt. Inventory errors, symlinks/gitlinks, unmerged or hidden Git index flags, unsupported paths, input budget or file-read failures disable reuse rather than guessing. Tracked cap: 20,000 files, 1.5 GiB total, 16 MiB/file; extra cap: 4,096 files, 64 MiB total, 8 MiB/file. The exact #406 tree contained 5,023 blobs totaling 817,808,880 bytes, largest 2,107,317 bytes; the tracked budget is sized to cover that tree. Over-budget repositories still execute tests normally. A local cache is not a proof of determinism for external services, clock/randomness, dependencies outside the checkout, or mutations that change and revert between snapshots. Concurrent legacy-version tools do not participate in the new stale-recovery mutex. Windows behavior and full hosted regression gates are not yet qualified.

## Local verification

Exact GitHub blob contents for the existing guard/runner/selector/tests and required support files were materialized and tested in a partial checkout; full clone was blocked by executor TLS validation. No TLS bypass. Both arms execute the same 23 new real disposable Git/Node fixture controls plus existing devselect/devtools/selector tests (candidate adds one QA-image policy assertion).
- Base: 44 accepted / 22 failed, total 66.
- Candidate: 67/67, including all 23 new controls and existing applicable focused tests.
- Actual nested command, real cache failure/mutation, real lock queue and concurrent single-run reuse, direct prose references, and signaled subprocess verified. The stale recovery concurrency case is a positive stress control, not a proof for every possible scheduler/crash.

Reproduce in a full checkout:
```
node --test tests/dev-cache-integrity.test.js tests/dev-selector-failclosed.test.js tests/devtools.test.js tests/devselect.test.js
```
For the synthetic inventory benchmark (previous guard.js must be from exact #406):
```
node tools/dev/cache-benchmark.cjs /path/to/previous/guard.js
```
The sparse 5,000-file, 819,200,000-byte synthetic inventory, three warmed alternating samples on Linux Node v24.24.0, gave 16 ms baseline vs 869 ms candidate median per fingerprint. The stronger checks have a real cost (~1.7 s for two median scans on this fixture); this is not a laptop/production or whole-suite speed benchmark. Its purpose is to make minute-scale valid test reuse safer, not claim that fingerprinting itself is faster. Exact-hosted and independent integration acceptance are pending. See receipts.json.
