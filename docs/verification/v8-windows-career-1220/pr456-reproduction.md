# PR #456 failed-hosted-test reproduction

## Pull request under investigation

- Repository: `QuanKing20/Republic`
- PR: #456 — “Fix independent NPC caucus creating fictitious player goodwill”
- Exact head: `204d07db76e36b5bef0cee787696a864fe91e1d1`
- Base: `chatgpt/tech-desktop-default-1219`
- Diff scope: `src/campaign.js` (3 additions, 1 deletion) and `tests/hourly-independent-caucus-memory.test.js` (11 additions).
- Gameplay change: in `caucus()`, removes the loop that called `remember(w,"help",1.2,"their caucus welcomed them",0)` for every caucus member when an independent joins a party caucus. The new regression test asserts that joining a caucus does not create player goodwill.
- Branch was not edited. Reproduction used a detached temporary worktree at the exact PR head.

## Hosted failures observed

The failing check set on PR #456 was:

| Check | Result | Job |
| --- | --- | --- |
| `test` (aggregate gate) | fail | https://github.com/QuanKing20/Republic/actions/runs/50662061295/job/156330164384 |
| `Regression shard 2/4` | fail | https://github.com/QuanKing20/Republic/actions/runs/50662061295/job/156326845472 |
| `Regression shard 4/4` | fail | https://github.com/QuanKing20/Republic/actions/runs/50662061295/job/156326845719 |

Other applicable checks passed (`quick`, `inventory`, `visual-atlas`, `real-interface`, `Studio, page, storage and server`, `In-game fault report and small-region calibration`). The `test` gate fails because a regression shard failed, not because of an independent test error.

Hosted shard 2/4 log excerpts:

```
not ok 61 - build layers after CH67, uses isolated output V846-CH70, refuses a missing base and leaves production and earlier overlays untouched
    +   'src/campaign.js',
not ok 62 - CH71 pins base CH68 and CH70, keeps earlier pins, and does not modify production layer sources
    production source differs from the documented CH69/CH74 runtime delta
    +   'src/campaign.js',
not ok 393 - the evidence was measured on this revision and rejected nothing
    src/campaign.js: src/campaign.js is not the file this evidence measured
# fail 3
```

## Exact local reproduction

Run from the repository root in Git Bash on Windows:

```bash
git worktree add --detach /tmp/repro456 204d07db76e36b5bef0cee787696a864fe91e1d1
cd /tmp/repro456

node --test tests/chamber-ch65-consolidated.test.js \
  tests/chamber-ch70-desktop.test.js \
  tests/chamber-ch71-combined.test.js \
  tests/chamber-ch73.test.js \
  tests/save-gov-integrity.test.js \
  tests/hourly-independent-caucus-memory.test.js

node --test --test-name-pattern "CH76 pins CH73 base" tests/chamber-ch76.test.js
```

Captured logs: [`repro-logs/repro456-*.log`](repro-logs/).

### Results

| Test | Local result | Exact failure |
| --- | --- | --- |
| `tests/chamber-ch65-consolidated.test.js` | 1 fail / 7 pass | `AssertionError: unexpected production change beyond CH66 + CH69/CH74: src/campaign.js` |
| `tests/chamber-ch70-desktop.test.js` | 1 fail / 5 pass | `AssertionError: unexpected CH70-base change beyond the documented CH69/CH74 runtime delta`; actual list contains extra `src/campaign.js` |
| `tests/chamber-ch71-combined.test.js` | 2 fail / 5 pass | `production source differs from the documented CH69/CH74 runtime delta`; second failure is only the absent local package ZIP `dist/Republic-CH71-Combined-CH70-1218.zip` in the detached worktree |
| `tests/chamber-ch73.test.js` | 2 fail / 6 pass | `production source differs from the documented CH69/CH74 runtime delta`; second failure is absent local `dist/ChamberV849/CH73-MANIFEST.json` in the detached worktree |
| `tests/save-gov-integrity.test.js` | 1 fail / 9 pass | `src/campaign.js is not the file this evidence measured`; actual git blob `45b33e0c6af280d23ee626cbd0dc54c6085543a6`, expected `3e717c91fbe1b42b921bcbd95f0d3e0f6f05eaf6` |
| `tests/chamber-ch76.test.js --test-name-pattern "CH76 pins CH73 base"` | 1 fail / 0 pass | `production source delta is not exactly the CH69/CH74 runtime set`; actual list contains extra `src/campaign.js` |
| `tests/hourly-independent-caucus-memory.test.js` (new gameplay test) | 4 pass / 0 fail | None — the gameplay change itself passes its regression test. |

The `src/campaign.js` blob in the PR (`45b33e0c…`) is not the historical blob recorded by the old CH73/CH76/save-integrity evidence (`3e717c91…`). The failure is therefore a source-delta/base mismatch, not a failure of the independent-caucus memory assertion.

## Root cause

The PR branch is based on `chatgpt/tech-desktop-default-1219` and changes the root `src/campaign.js`. The CH65/CH70/CH71/CH73/CH76 and save-integrity gates are package-era evidence checks that require the production source delta against their pinned bases to be exactly the recorded CH66 + CH69/CH74 runtime delta (16 files). Adding `src/campaign.js` violates those exact-delta assertions and invalidates the recorded `src/campaign.js` blob in save-integrity evidence.

This is expected when a gameplay fix is committed directly to an old-base branch: the package-era pins are intentionally immutable history.

## Recommended fix (without changing historical pins)

1. Do not merge root source changes into the old-base PR branch and do not rewrite CH65/CH70/CH71/CH73/CH76 pins or the save-integrity evidence pins. Keep #456’s historical branch untouched.
2. Stage only the reviewed gameplay hunk from `src/campaign.js` — removing the `remember(...)` loop in `caucus()` — plus `tests/hourly-independent-caucus-memory.test.js` onto a successor source/package branch whose base includes the current runtime and package evidence (for example the active V9/V10 successor lane, subject to that lane’s ownership claim).
3. Rebuild the successor package once with its supported build path so its manifest, package receipts and blob evidence match the new `src/campaign.js`; do not hand-edit evidence.
4. Re-run `tests/hourly-independent-caucus-memory.test.js`, the successor package gates, and the relevant regression shard.

The gameplay change is small and independently verified by its new test; it should not remain blocked solely because it was attached to an old-base package lineage.
