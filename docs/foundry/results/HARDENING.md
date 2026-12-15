# Foundry 04 hardening — evidence

Base: `f226f26173410c3bd4a6500df1f9a3903f2a217a` (review release; frozen Foundry #276 `26a7ae6a` is unchanged in history). Review that found the defects: `docs/foundry-review/REPORT.md` (PR #280). All numbers below are from this container (Linux, Node 22.23.5, 4 CPUs) unless marked hosted.

## Defect → correction → proof

| # | Defect found by the review | Correction | Proof |
|---|---|---|---|
| 1 | PNG inflate unbounded: 1 MiB file used 2.1 GiB | `maxOutputLength` from the header, 64 Mpx limit (`tools/qa/visual/png.js`) | peak RSS 2,120 MiB / 1.65 s → 46 MiB / 0.03 s on the same file (`bomb.png`, 1,019 KiB); test 1 |
| 2 | `verify` accepted invented evidence (V1, V2, V3) | `verify` replays the workflow from the plan and compares; `--offline` is labelled consistency-only; signature must be one complete token | V1 "Expected stable defect", V2 refused at manifest build, V3 "Reproduction differs at head 1280: fundY, fundBottom, funding above fold"; tests 2-4 |
| 3 | Scorer: claims ignored, no uncertainty, duplicate keys | completion needs every claim correct; task-clustered 95 % bootstrap interval; duplicate or reused digests refused; warnings for one base commit and fewer than 8 tasks; unreported tokens (0) excluded | S1, S2, S3, S4 flipped; tests 5-7 |
| 4 | Brief no better than stock | IDF-weighted ranking + file-name match, no injected lesson paths, honest NO SOURCE MATCH | below |
| 5 | Skills wrapped three fixed demos | ten task procedures with Inputs, Steps, Output; a test checks every command exists | test 15 |
| 6 | Windows: reserved names, GNU tar, python, stale lock | name check, relative tar, python/python3/py, 3 s lock wait, hosted matrix | hosted run below |
| 7 | Cost | brief 0.26 s/85 MiB → 0.11 s/58 MiB; output 1,304 → 1,029 chars | table below |
| 8 | Onboarding | `doctor`, `docs/foundry/ONBOARDING.md`, README/AGENTS updates, full-line errors with fixes | tests 11, 14 |

## Retrieval, fresh corpus (not used to design the ranker)

60 commits, ordered after the review's 60 (disjoint from them and from the 24 discovery cases); subject as query, expected = `src/*.js` files the commit changed; top 4; same tree. Raw rows: `docs/foundry/results/retrieval-holdout-2.json`. Reproduce: `OFFSET=60 node tools/foundry/eval/holdout.js WORKTREE out.json 60`.

| Arm | recall@4 | all expected | median ms |
|---|---:|---:|---:|
| literal counts | 0.206 | 0.150 | 10 |
| stock `tools/dev/brief` | 0.339 | 0.250 | 162 |
| frozen Foundry brief | 0.372 | 0.267 | 167 |
| **hardened brief** | **0.600** | **0.483** | **27** |

Hardened − frozen: +0.228, 95 % CI +0.094 … +0.367 (23 wins, 30 ties, 7 losses). Hardened − stock: +0.261, CI +0.128 … +0.392. On the design corpus the same code scores 0.553 (not independent). Limits: one repository, one snapshot, the ranker's design used cases the fresh block excludes but the same author's subject style; callers and load order are no longer in the brief (use `tools/dev/brief.js`), which this benchmark does not value.

## Resource use (3 runs each)

| Command | Before | After |
|---|---|---|
| `brief` | 0.26 s, 83-88 MiB | 0.11 s, 58 MiB |
| defect `verify` | 0.07 s (consistency) | 1.7 s, 143 MiB (reproduces); `--offline` 0.07 s |
| visual `verify` | 0.25 s | 14 s, Chromium (reproduces) |
| `skill NAME` | 0.03 s | 0.03 s |
| skill text, 10 files | 12,978 B | 15,972 B (+23 %: real steps instead of a fixed demo) |

## Hosted cross-platform run (`.github/workflows/foundry-portability.yml`, PR #282)

Windows, Ubuntu, macOS × Node 22, 24: doctor, `foundry.test.js` + `foundry-hardening.test.js`, brief, skills, defect demo with reproduction verify. Two real defects were found by the first runs and fixed in this PR: a CRLF-sensitive skill test, and a workflow step using `/dev/stderr`. Final result: see the checkpoint on #63/#65. Not covered on hosted Windows: visual demo (needs Chromium and axe), pack, screen readers.

## Negative controls on the hardened tree

`docs/foundry/results/negative-controls-hardened.json` (script `tools/foundry/eval/negative-controls.js`): V1-V7, S1-S4, W1, B1, B2 all held. E1 (error text) is informational.

## Not done

Lesson `rev` fields still cite release-marker commits; native `.claude/skills` installation; a Freebuff or local-model trial; visual demo, pack and screen readers on Windows. The frozen historical receipts (`election-proof`, `law-tested`) are bound to the old tool revision and are refused as stale by design; they were re-issued as new evidence in this run (`hd1`, `hv1`).
