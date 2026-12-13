# Quality assurance and diagnostics

Owner of this area: the QA session (`tools/qa/`, `tests/qa-diag.test.js`, `scripts/windows/`, `.github/workflows/qa.yml`). Defects found go to `docs/BACKLOG.md`; the QA tools never change gameplay code.

**Automated checks do not show that Republic is fun, fair or polished.** They find broken facts: impossible numbers, wrong totals, dangling references, crashes, unreproducible saves, clipped text, controls a keyboard cannot reach. A person must still play it (see "Human review" at the end).

> **New (Round 3):** the laboratory — planning agents, bottleneck analysis, performance regression, property tests, fix verification, resumable runs, provenance and a local dashboard — is described for the owner in [`docs/QA-LAB.md`](QA-LAB.md). On Windows, double-click the files in the `QA` folder.

## Run it

Needs Node.js 22 (the same as `npm test`). No installation for the simulation checks. The browser checks need Playwright once (`npm install --no-save playwright && npx playwright install chromium`; on Windows run `scripts\windows\setup-qa-tools.ps1`).

| Goal | Command | Time |
|---|---|---|
| Quick sanity check | `npm run qa` (= `node tools/qa/qa.js quick`) | 15–25 s |
| Pull-request validation (what GitHub runs) | `npm run test:qa` then `npm run qa` | about 1.5 min |
| Deeper integration: about 60 careers × 40 quarters, 11 strategies, determinism, save migrations, fuzz/soak, browser checks | `npm run qa:full` | 5–6 min with 4 workers |
| Long stress: 160-quarter careers, 200-quarter idle worlds, 30-quarter determinism, browser checks at 6 sizes | `npm run qa:long` | an hour or more |
| Verify the backlog against the newest code: full matrix plus browser audit, then one line per `known-issues.json` entry saying *reproduces* or *not seen* (candidates for removal) | `npm run qa:verify` | 6–8 min |
| Run and publish the report to GitHub (branch `qa-results`) | `npm run qa:publish`, or on Windows `scripts\windows\qa-publish.ps1 [quick|full|verify]` | quick + a few seconds |
| Only the browser checks | `npm run qa:gui` (add `--tab=Office`, `--width=420`) | about 1 min |
| Only the repository checks (syntax, module lists, forbidden calls, style terms, migrations) | `npm run qa:static` | 2 s |
| List every diagnostic | `node tools/qa/qa.js checks` | instant |
| Replay one finding | the command printed in its report card, e.g. `node tools/qa/qa.js repro --strategy=legislator --st=OH --pt=D --sd=101 --q=24 --check=leg.bill-state` (add `--save=file.json` to get a save you can import in the game) | seconds |

Useful options: `--jobs=N` (parallel workers; default is cores − 1), `--out=DIR`, `--seeds=N`, `--quarters=N`, `--strategies=a,b`, `--fail-on=critical|high|medium|low|never` (exit code 1 when a new finding is at least this severe; default `high`), `--gui` / `--no-gui`.

Output goes to `qa-report/<mode>/`: `report.html` (open in a browser), `REPORT.md`, `report.json`, and `gui/` screenshots. `qa-report/` is git-ignored.

Windows: `scripts\windows\qa.ps1 quick|pr|full|long|gui|verify|tests` runs the same commands and opens the HTML report; add `-Publish` to publish the result as well (`scripts\windows\qa-publish.ps1 full` is the one-command form).

**Publishing results.** `tools/qa/publish.js` builds the `qa-results` branch in a temporary git worktree (your folder is untouched), writes `runs/<mode>/REPORT.md`, `report.json`, `report.html` and up to 40 screenshots, keeps a one-row-per-mode `LATEST.md` (when, commit tested, counts, machine) and pushes. The branch holds only QA output, never game source, and the script refuses to publish a folder with unrecognised files. It uses only `git push` (no other service); if the repository is public the branch is public too, and the files contain game output only. ChatGPT and Claude read it with `git fetch origin qa-results` or on GitHub. `--dry-run` commits locally without pushing. GPU tools: `scripts\windows\check-gpu.ps1`.

## Natural careers, root causes and browser flows

- **`statesman` strategy** (natural, no state edits): a 45-year-old in a competitive seat answers the inbox and stories, files bills, negotiates through `talk`/`cvAct` (committee chair or floor leader first, then swing members; accept the fix, ask for a commitment, trade, thank), fundraises, buys ads and field work, and runs for a higher office only when it is legal, filing is open, ballot access is met (`balDrive`, fee) and `viab` is at least .65. It reports enacted bills, negotiations and the first quarter it was ready. A career is natural only if no state was edited; controlled scenarios (governor, president, congress, comeback) are labeled.
- **Root causes.** `tools/qa/diag/roots.js` maps findings to root causes (`RC-*`, each marked confirmed or suspected, with the source line). Reports group findings under "Root causes" and show "Backlog items against this run" (reproduces / not seen).
- **Browser flows** (`tools/qa/gui/gui.js`): every wizard step with Back/Continue, name persistence and each option group; typing in the drafting desk must keep focus; a negotiation conversation answered by clicking; a generic explorer that opens every `<details>`, clicks each distinct control once per tab and reports controls that change nothing (state, screen and message identical; already-active tabs and pills are skipped) in a normal career and in a labeled governor scenario. Native `confirm()` dialogs are accepted during exploration and counted.

## What a finding contains

Severity (critical = corrupts the world or crashes; high = wrong rules or visibly wrong facts; medium = inconsistency; low = polish), system, the observed problem, the expected behavior, the likely source location (`file:line`, resolved from the check's declared references), the exact repro command with seed, state, party and quarter, a recommended next action, how many times it occurred, and a screenshot for browser findings. Findings with the same check and the same digit-stripped key are merged and counted. Findings from controlled scenarios are labeled **controlled**.

## Known issues and CI

`tools/qa/known-issues.json` lists findings already triaged into `docs/BACKLOG.md` (`check`, optional `key` prefix, `id`; a `check` ending in `*` matches a family). Known findings are shown but do not fail the run; **a new finding at or above `--fail-on` does**, so a regression in anything already fixed (or any new defect) turns CI red. When you fix a backlog item, delete its entry; the check then guards the fix. A test (`tests/qa-diag.test.js`) fails if an entry points at an item missing from the backlog.

GitHub Actions (`.github/workflows/qa.yml`): every pull request runs the diagnostics regression tests and the quick inspection and uploads the report. The deep and long runs are started by hand (Actions → qa → Run workflow, choose `full` or `long`). The existing `tests` workflow (`npm test`) is unchanged.

## How the pieces work

- `tools/qa/diag/` – the diagnostic engine. A check is `define({ id, system, sev, title, src, expect, run(probe, R) })`; `R(key, actual)` reports. Checks only read: they get a probe of the game (`G`, `who`, `members`, `cmte`, …) and never change it. `sweep(game, opts)` runs them all; `heavy` checks (render, save/load) run less often because they cost more. Families: economy and federal ledger, elections and apportionment, people and positions (one person, one seat; term and age rules), executive and authority (level of government), legislature (bill procedure, roll calls, committees, duplicate bills, credit for enacted bills), memories and relationships (including memories of achievements that did not happen), references (people, inbox), display versus simulation (top bar, seat counts, placeholder text, render purity), polls, saves (round trip, corruption), integration, plus `static.js` for repository rules (syntax, module registration, forbidden APIs, migrations, retired terminology and spelling per `docs/STYLE.md`).
- `tools/qa/play/` – scripted careers. `bot.js` drives the game only through the same functions the buttons call (`inboxAct`, `sxDo`, `setRun`, `fund`, `tick`); `strategies.js` has 11 strategies (grassroots, climber, organizer, legislator, cautious, chaos, idle, and the **controlled** scenarios governor, president, congress, comeback, which edit state once to reach rare situations and are labeled); `aggregate.js` turns many careers into balance observations (election accessibility, win rates, progression, legislative success, repetition of inbox and news lines, systems that never fire); `determinism.js` replays a career twice and compares, checks that save-and-continue equals playing straight through, and loads synthetic old-version saves through every migration.
- `tools/qa/gui/gui.js` – the Playwright audit: every tab and drawer at several widths, console errors, broken images, clipped or overflowing text, contrast, tiny text and touch targets, missing accessible names, dialogs without role or focus handling, tab-key focus indicators, tooltips that do not appear, duplicate ids, nested dialogs, form controls. Animations are disabled while auditing. Failures save a screenshot.
- `tools/qa/pool.js` runs jobs in parallel child processes with a timeout, so one crashing career is reported as a finding and the rest still finish. Everything uses fixed seeds: the same command gives the same report (apart from timings).

## Add a check

1. Add a `define({...})` in `tools/qa/diag/checks-world.js` or `checks-systems.js` (or a rule in `static.js`). Cite `src: ["src/file.js:function"]`.
2. Add a test in `tests/qa-diag.test.js` with `expectFires(name, id, mutate, keyPart)`: the check must be quiet on a healthy game and must fire after you inject the defect. A check that cannot fail protects nothing.
3. Run `npm run qa`; triage anything new into `docs/BACKLOG.md` or fix the cause.

## Limits (honest list)

- Bots are simple scripts: they find broken states, not boredom. Win rates and repetition figures are signals; each is marked an observation, not a defect.
- Natural careers rarely leave the first office within 40 quarters (BL-011), so governor, president and Congress careers are reached by controlled scenarios. Their findings need confirmation in natural play.
- The checks encode the documented rules (`docs/research/`); a rule that is wrong in both the game and the documentation passes.
- The browser audit uses Chromium at fixed viewport sizes with animations off; it does not test touch gestures, other browsers or real screen readers (it checks names and roles, not what is announced).
- Contrast and clipping heuristics produce some false positives; review the screenshot before acting.
- The GPU/portrait tools could not be run on the QA session's machine (no GPU); see "Windows and GPU" below.

## Windows and GPU

Local setup assumed: Windows, Node.js 22, the repository cloned with Git, a Python venv with PyTorch (CUDA 12.8) for the RTX 5070 Laptop GPU.

```powershell
.\scripts\windows\setup-qa-tools.ps1     # once: Playwright + Chromium into this folder
.\scripts\windows\qa.ps1 quick           # simulation + diagnostics, opens the report
.\scripts\windows\qa.ps1 full -Jobs 8    # deeper pass with browser checks
.\scripts\windows\qa.ps1 gui             # browser checks only
.\scripts\windows\qa.ps1 tests           # the normal npm test
.\scripts\windows\check-gpu.ps1          # driver, venv, PyTorch, CUDA kernels, a test computation
.\scripts\windows\check-gpu.ps1 -Freeze  # also record the working package versions in tools\gpu\requirements-lock.txt
```

`check-gpu.ps1` detects existing environments. For security qualification, run `scripts/windows/setup-python-gpu.ps1` from a separate checkout. It requires x64 Python 3.12 and creates a fresh `.venv-gpu-candidate` using the CUDA 13.0 wheel lock. It never installs a driver, consumes a historical freeze, updates an existing environment or switches ComfyUI. Use `-Python .\.venv-gpu-candidate\Scripts\python.exe` with the check script to retest. Hardware readiness alone does not certify model or artwork parity.

The portrait pipeline (`tools/portraits_ai/`, `docs/research/portrait-ai.md`) belongs to the core developer. This QA work does not modify it and its checks do not need a GPU. `tools/gpu/verify_gpu.py` only reports whether the machine can compute on the GPU. If `gen.py` is changed to select CUDA, that change belongs to its owner; the QA suite will not be affected because portraits come from `lkPaint`/`lkSvg` (procedural) at run time, not from the generator.

## Human review still required

Every milestone: play from the player's seat (several parties and offices, a loss, a crisis, a long run), read the screens aloud for tone and wording, and look at the `qa-report/*/gui/` screenshots. Record what you find in `docs/BACKLOG.md` with a reproduction.
