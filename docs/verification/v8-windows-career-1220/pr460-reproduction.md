# PR #460 failed-hosted-test reproduction

## Pull request under investigation

- Repository: `QuanKing20/Republic`
- PR: #460 — “HOURLY — Preserve deferred court ruling follow-ups”
- Exact head: `34f7958dda5d565b43e7bcceaa30ddb7b1c249fb`
- Base: `chatgpt/tech-desktop-default-1219`
- Diff scope: `src/stories.js` (6 additions, 2 deletions) and `tests/hourly-court-story-selection.test.js` (18 additions).
- Gameplay change: moves `X.seen["c"+L.id]=1` out of `STY.crt.scan()` and into `STY.crt.mk()`, so an unselected court-ruling follow-up remains eligible instead of being marked seen during scanning. The new regression test covers deferral and selection.
- Branch was not edited. Reproduction used a detached temporary worktree at the exact PR head.

## Hosted failures observed

The failing check set on PR #460 was:

| Check | Result | Job |
| --- | --- | --- |
| `test` (aggregate gate) | fail | https://github.com/QuanKing20/Republic/actions/runs/50667861324/job/156348394007 |
| `Regression shard 3/4` | fail | https://github.com/QuanKing20/Republic/actions/runs/50667861324/job/156344944378 |
| `Regression shard 4/4` | fail | https://github.com/QuanKing20/Republic/actions/runs/50667861324/job/156344944042 |

Other applicable checks passed (`quick`, `inventory`, `real-interface`, `visual-atlas`, `Studio, page, storage and server`, `In-game fault report and small-region calibration`). The `test` gate fails because a regression shard failed.

Hosted regression log excerpt (shard 4/4):

```
CH76 build rejected: production source differs from CH69/CH74 delta for src/stories.js (sha 6d981b153dbfad67596620b105758e7a98884567143900da9f838faa4417ad6a, bytes 91655)
PACKAGE GATE: ... tools/qa/ch76/build.js --force exited 1
```

## Exact local reproduction

Run from the repository root in Git Bash on Windows:

```bash
git worktree add --detach /tmp/repro460 34f7958dda5d565b43e7bcceaa30ddb7b1c249fb
cd /tmp/repro460

node --test tests/chamber-ch65-consolidated.test.js \
  tests/chamber-ch70-desktop.test.js \
  tests/chamber-ch71-combined.test.js \
  tests/chamber-ch73.test.js \
  tests/hourly-court-story-selection.test.js

node --test --test-name-pattern "CH76 pins CH73 base" tests/chamber-ch76.test.js

# Exact CH76 build requires built layers; without local dist/ChamberV849 it fails closed:
node tools/qa/ch76/build.js --force
```

Captured logs: [`repro-logs/repro460-*.log`](repro-logs/).

### Results

| Test | Local result | Exact failure |
| --- | --- | --- |
| `tests/chamber-ch65-consolidated.test.js` | 2 pass / 0 fail | None |
| `tests/chamber-ch70-desktop.test.js` | 1 pass / 0 fail | None |
| `tests/chamber-ch71-combined.test.js` | 1 pass / 0 fail | None |
| `tests/chamber-ch73.test.js` | 1 pass / 0 fail | None |
| `tests/hourly-court-story-selection.test.js` (new gameplay test) | 5 pass / 0 fail | None — deferred follow-up behavior, save/reload and scheduler cases pass. |
| `tests/chamber-ch76.test.js --test-name-pattern "CH76 pins CH73 base"` | 1 fail / 0 pass | `AssertionError: runtime blob differs from donor: src/stories.js`; actual `6d981b153dbfad67596620b105758e7a98884567143900da9f838faa4417ad6a`, expected `394c2c94869be35cb7170cdd0706fd51bd8ed53af0b2784164a7ff292dc06e19` |
| `node tools/qa/ch76/build.js --force` in detached worktree | fail closed | `CH76 build rejected: Build the CH73 layer first (CH65 -> CH68 -> CH71 -> CH73, then node tools/qa/ch76/build.js --force)`; local `dist/ChamberV849` was absent. Hosted log provides the exact blob mismatch at the same `src/stories.js` file. |

The PR’s `src/stories.js` is valid for the gameplay fix and its own 5 tests pass, but its blob differs from the CH73/CH76 pinned donor blob expected by the old package lineage.

## Root cause

`src/stories.js` is part of the recorded CH69/CH74 runtime delta and is pinned by the CH76 package build (`394c2c94…`). The PR edits `src/stories.js` directly on an old-base branch, so CH76’s strict donor-delta check sees `6d981b15…` (91,655 bytes) and rejects the build. Shards 3/4 and 4/4 fail because the package gate cannot reproduce the historical layer from the modified source.

The failure is a package-pin/documentation mismatch, not a broken court follow-up rule.

## Recommended fix (without changing historical pins)

1. Leave PR #460 and its historical pins untouched; do not patch CH76 or replace the recorded donor blob in old evidence.
2. Compose only the reviewed `src/stories.js` gameplay hunk (moving the `seen` assignment from `scan()` to `mk()`) plus `tests/hourly-court-story-selection.test.js` onto a successor package/current-runtime branch with a new, regenerated package build and evidence.
3. Rebuild the CH76/successor package with its supported build chain from the correct base (do not hand-edit layer manifests or SHAs).
4. Re-run `tests/hourly-court-story-selection.test.js`, `tests/chamber-ch76.test.js`, and the successor package gate.

The two gameplay fixes (#456 and #460) are independent, small, and each passes its own new regression tests; staging them together on a successor source/package branch should let both ship without rewriting historical evidence. An independent review on issue #63 also reached the same recommendation (leave historical pins untouched and stage only the gameplay hunks with tests on a successor).
