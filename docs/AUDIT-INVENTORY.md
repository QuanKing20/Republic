# Audit inventory (development infrastructure)

Started 2026-12-06 by Freebuff. This is a living record of what has actually been reviewed, measured or changed in this
sprint, with the evidence for each row. It is not a completion claim for the game: gameplay systems are tracked in
`docs/COMPLETION.md`.

Revisions referenced:

| Branch | Head | Purpose |
|---|---|---|
| `chatgpt/integrated-alpha` | `764280a` | integration candidate this audit was run against |
| `freebuff/alpha-automation` | `04739a4` | dev tooling reconciled onto alpha (PR #102) |
| `freebuff/electoral-competition` | `de8b44e` | electoral port with before/after careers (PR #105) |

## Reviewed and verified

| Area | Finding | Evidence |
|---|---|---|
| Test worker planning | The planner capped at 4 workers whenever ComfyUI was open. On the alpha suite 4 workers take 162.9 s, 8 take 111.9 s and 15 take 115.5 s at +0.9 GB, so the cap was leaving 27% of local suite time unused. Reserve 2560 -> 2048 MB, art cap 4 -> 8, local default 8. | `node tools/dev/bench.js --workers=4,8,15`; end-to-end `run.js test` 95 files, 118.4 s, 1,744 MB; PR #102 CI green |
| Missing measurements | A failed memory probe produced a fallback estimate, which could allow a run on an unknown machine. It now runs one worker and says why. | `tests/devtools.test.js` (33 pass) |
| Duplicate runs | Lock, dead-owner reclaim and tree fingerprint already existed and were re-verified on the new base. Two different edits to an already-modified file do not share a cached pass. | `tests/devtools.test.js` fingerprint/lock/race tests |
| Changed-file testing | A local selector now maps changes to tests, failing closed for shared or unmapped files. Leave-one-out accuracy over the last 250 commits: 97.4% recall (38/39), 0 silently skipped. | `node tools/dev/select.js --evaluate`; `tests/devselect.test.js` |
| Failure classification | TAP failures are grouped as oom / missing-module / timeout / assertion / crash with a stack source and one-file repro. No name-based guessing. | `tests/devselect.test.js` triage cases |
| Full regression | Alpha suite green on the automation branch and on the electoral branch. Hosted gates green on PR #102. | 881 tests alpha; 865 tests electoral; PR #102 checks all pass |
| Electoral competition | Alpha (and PR #73) lacked `recruitSeat`, `willRun`, `natTide`, `incHold`. Ported and measured; see PR #105. | career audit 5/12 -> 10/12 and 4/15 -> 11/14; browser seed 12 wins 2030/2032/2036 |
| Latent duplicate bill (BL-004) | The shifted election sequence exposed a second-chamber twin surviving after a first-chamber amendment. Fixed at the companion rule. | `tests/dupbill.test.js` 4/4; full alpha suite 865/865 |
| Hardware baseline | Ultra 9 285H, 16 threads, 15,805 MB, RTX 5070 Laptop 8,151 MB, ComfyUI 0.47.0 resident (about 5 GB system RAM), Ollama holding no models. | `nvidia-smi`, ComfyUI `/system_stats`, `tools/dev/probe.js` |
| GPU coordination | Lease logic is evidence-based: idle ComfyUI is free, an unreadable queue is busy, loaded Ollama models block, only models loaded during the lease are unloaded. Re-verified; not exercised end-to-end with a real art batch this session. | `tests/devtools.test.js` GPU cases |
| CI | `tests` runs four duration-balanced shards with a coverage verify step; no shard changes made. Hosted run for PR #102: all four pass (2m52s / 2m55s / 2m5s / 1m57s). | GitHub Actions run 47663561128 |
| Scripts | 52 `tools/*.js` and 18 `tools/qa/*.js`; this sprint added `tools/dev/select.js` and `tools/dev/triage.js` and reconciled `tools/dev/*` onto alpha. No duplicate launcher was created; `qa-lab.ps1` carries the tasks. | `package.json`, `scripts/windows/qa-lab.ps1` |
| Assets | 535 files / 15 MB under `assets/`; untouched. `qa/` screenshots are generated QA material, not game assets. | `find assets -type f` |
| Dependencies | No `node_modules` or lockfile in the repository; the game has no build step and no runtime dependency. Local Node 26.14.0; CI pins Node 22. Playwright is available locally for browser QA. | `package.json`, `git ls-tree` |
| Browser heap over a long career | 120 quarters: 9.2 -> 19.1 MB peak. 240 quarters (60 years): 10.8 -> 24.6 MB peak, 64 KB/quarter, with the rate falling from 92 KB/quarter over the first 120. No page errors. The world keeps growing (bills, records, people), so this is bounded retention, not proof of a leak; nothing suggests runaway growth at 60 years. | `node tools/qa/lab/heap-probe.js --q=240 --every=20` |

## Not measured / outstanding

- **Browser heap attribution**: the long-career probe shows bounded growth, but it does not separate live world state from
  retained garbage. A fixed-state loop (same quarter, GC, many renders) would be needed to call it leak-free.
- **GPU lease end-to-end**: the unit rules pass, but this session did not run an actual ComfyUI batch under the lease.
- **CI shard balance**: the existing four-shard plan was not re-measured; PR #102's shard times are recorded above and
  the plan file is unchanged.
- **Hosted-runner worker counts**: local measurements are for this laptop. No claim is made that 8 is optimal on the
  4-core GitHub runner; CI keeps its own concurrency.
- **PR #73 overlap**: `chatgpt/election-integration-next` also edits the electoral area but lacks the model changes.
  Reconcile with PR #105 rather than merging two contest models.
- **Browser driver artefact**: `career-browser.js` recorded four stale clicks on a bill whose state changed mid-click.
  No page error occurred; this is a driver retry artefact, not a game defect, and is reported as such.
- **PR #72 / #74**: both are superseded. #72's dev tooling is re-applied in #102 on the exact alpha base; #74's People
  directory behaviour is implemented more broadly by ChatGPT's #100 (full-chamber live search), with no CSS-only rule
  needed because #100 replaces the grid contents instead of toggling `[hidden]`.
- **Superseded local branches**: `freebuff/dev-resources`, `freebuff/people-depth` and the older storage branches remain
  on the remote for their review history. Nothing was deleted. The current bases are `chatgpt/integrated-alpha` and
  `freebuff/political-intelligence`.

## How to reproduce this inventory

```powershell
node tools/dev/bench.js --workers=4,8,15
node tools/dev/plan.js
node tools/dev/select.js --evaluate
node --test tests/devselect.test.js tests/devtools.test.js
node tools/qa/lab/career-audit.js --strategies=grassroots,strategist-citizen --st=OH --pt=D --seeds=3,8,12 --q=40
node tools/qa/play/career-browser.js --st=OH --pt=D --sd=12 --start=citizen --q=44
```
