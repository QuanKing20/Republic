# Integration series for #141 `ff5dc4f` (claude-qa, Dec 7)

Five commits on top of the exact head `ff5dc4f35913d70005dae8bf3b960ea395cff35c`; **no change to `src/`, `index.html` or `assets/`**. Apply with `git am qa-review/patches/integration-on-ff5dc4f/*.patch` (verified: applies cleanly, resulting tree identical to the tested tree).
This supersedes the separate `codeql-4-on-ff5dc4f.patch` and `test-times-for-ff5dc4f.json` (same content, now commits 1 and 4). I did not push to #141 and did not touch `main`; applying it is the integration lane's call.

| # | Commit | What | Why it belongs in the alpha candidate |
|---|---|---|---|
| 1 | Security: bind the data of four QA tools | the four CodeQL results left on `ff5dc4f` (`planner.js:19`, `sim-achievable.js:20`, `sim-profile.js:14`, `sim-verify.js:78`) | closes the last open scanning results without suppression; 55 on `89c3ee7` -> 4 -> 0 expected |
| 2 | QA: decimal-forms property and a seeded regression corpus | new differential property `parser-decimal-forms`, a real corpus case, `REPUBLIC_QA_CORPUS` override, `tests/qa-props-replay.test.js` | the corpus did not exist, so its replay test iterated nothing; mutation-checked against the parser fix `7ce301a` (the property replay and `dupbill` both fail without it) |
| 3 | Tests: same-seed, save round-trip, 40-year | compare the whole world, loaded state, premise asserted | three tests that compared one state / one field / nothing |
| 4 | CI: refit shard durations | `tools/ci/test-times.json` from the four hosted shard logs | hosted shards were 109/150/166/**337 s**; the old assignment put 814 s of work in one shard; predicted critical path 163 s (floor: `govterms.test.js`, 159 s) |
| 5 | Migration check | `determinism.js migrations` reports a version it could not test and returns what it tested; `tests/qa-migrations.test.js` | the check silently skipped versions and no test ran it; mutation-checked (a throwing strip step fails the test) |

## Verification of the combined tree (`13b13ab`, `git am` copy `2727fa4`, identical tree)

| Check | Result |
|---|---|
| Full regression | **1162 / 1162** (was 1159; +3 new tests), exit 0 |
| `secret-scan --history` | 0 findings, 2 excused (the documented fixture) |
| Shipped game bytes | `node tools/package.js`: all 587 packaged files byte-identical to the unmodified `ff5dc4f` package (sha256 of every file compared). Saves, artwork and gameplay code are unchanged by construction |
| Offline boot (`file://`, network off) | Chromium, Firefox, WebKit: 0 errors, 0 broken images |
| Long-career storage | 18/18 (3 browsers x localStorage/IndexedDB x 200/400/800 quarters) |
| Keyboard, 100% and 200% text | 834 stops each, 0 defects, 0 page errors |
| **Migrated saves** | six genuine saves written by the game at historical commits (`e95bb49` v8, `2fa028e` v9, `5b8d758` v10; Ohio/D/4 and Texas/R/9, 24 quarters each, 1.2 to 1.9 M characters) all load on the combined tree, play 40 more quarters, stay finite, re-save as v11 and the re-save reloads byte-identical; the same six import through the packaged build in Chromium, Firefox and WebKit (18 imports, 8 quarters each, 0 page errors) |

Scripts: `tools/gen-old.js <worktree> <outdir>` (run in a detached worktree of an old commit), `tools/load-old.js <combined worktree> <saves dir>`, `tools/old-browser.js <packaged dir> <saves dir>`. The saves themselves are not committed (10 MB); they regenerate in seconds.

`save-lifespan.js` and `keyboard-audit.js` (used for the storage and keyboard rows) are on branch `claude/elegant-johnson-wlx0tc` under `tools/qa/`; they are not part of this series because #141 already runs its own storage and keyboard checks and neither tool has a regression test yet.

## Not applied, and why
- The 86 other historical commits on PR #110 (review ledger, batches 001-030, tooling): not release changes; they stay on #110 and are not proposed for the alpha candidate.
- `govterms.test.js` split: one test aggregates a maximum across three seeds, so splitting it would change what it proves.
