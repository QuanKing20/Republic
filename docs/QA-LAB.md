# The QA laboratory (owner's guide)

The laboratory is the part of Republic's QA that **thinks**: it plays careers with a planning agent, measures where careers get stuck, times the simulation, tests rules with thousands of generated inputs, remembers every result by commit, and tells you which fixes really worked. It lives in `tools/qa/lab/` and never edits the game (`src/`), never touches the portrait pipeline (`portraits_ai`, the Python environment, GPU jobs).

## What you do (Windows)

Open the **`QA`** folder in the Republic folder and double-click:

| File | What it does | Time |
|---|---|---|
| `1 Check my PC.cmd` | Says whether Node, Git, memory, disk, GitHub and the last report are fine, and what to do if not. | 5 s |
| `2 Quick QA (15 s).cmd` | Fast health check; opens the report. | ~10 s |
| `3 Full QA (about 10 min).cmd` | Everything: careers, planning agents, random-input tests, speed test, browser checks. | ~10 min |
| `4 Full QA and publish.cmd` | Same, then publishes the result to GitHub (branch `qa-results`) and verifies it arrived. | ~10 min |
| `5 Long run (resumes if stopped).cmd` | Hours-long simulation. **If the window is closed or the PC restarts, double-click it again: it continues** instead of starting over. | hours |
| `6 Did the fixes work.cmd` | Plays enough careers of the right kinds and says VERIFIED / STILL PRESENT / INCONCLUSIVE for every known issue. | ~10 min |
| `7 Random-input tests.cmd` | Property tests (generated inputs, shrunk to the smallest failing case). | ~1 min |
| `8 Speed test.cmd` | Quarters per second, memory, the slowest game functions, regression against earlier runs. | ~1 min |
| `9 Compare with earlier commits.cmd` | What changed between two tested commits (new, resolved, speed). | 5 s |
| `Dashboard.cmd` | Opens the local dashboard in the browser (see below). | - |
| `Publish latest report.cmd` | Publishes the newest report; refuses a stale one and says why. | 10 s |

If something is wrong, the window tells you in plain words what to do. Everything also works from a terminal: `node tools/qa/qa.js <command>` (`quick full long fixes props perf compare doctor dashboard`). The launchers run in the Windows PowerShell 5.1 that ships with Windows; `static.launcher` fails the build if anyone adds PowerShell-7-only syntax.

## The dashboard

`Dashboard.cmd` starts a small page on **your own computer only** (`http://127.0.0.1:8765/`; no internet, nothing to install). It shows live CPU, memory, GPU and portrait-job load; the newest reports with a green "matches code" or amber **STALE** badge; history by commit; speed; career bottlenecks; fix verdicts; the "is this PC ready" list; and buttons to run, stop and publish. Only the fixed task list can run; buttons need the page's secret token; foreign hosts and path tricks are refused (tested).

## What each instrument does

- **Planning agent** (`strategy planner`, `lab/planner.js`). Instead of a fixed script it chooses a goal (an office worth the wait), plans the steps (age, filing window, signatures, viability, declaring) and **tries each candidate action in a rewound copy of the game** (`lab/fork.js`, an exact deep copy, verified on every run by `lab.fork-inexact`), then keeps the action that left the career best off. The real career only ever receives the chosen interface action, so it stays natural (no state edits, same inputs a person has). Costs about 1.5 s per quarter, so it runs on 2 seeds in `full`, 3 in `long`.
  - *Round 4 (measured).* The planner's "declared" fact used to be a constant `false`, so a candidate who had already filed was re-planned from scratch every quarter; it now follows the real campaign and a declared candidate keeps its goal (`tests/qa-lab.test.js`, "declared fact"). It also reads the game's readiness checklist (`ready(k).items`: laws enacted, colleagues who back you, standing with party leaders) and reserves one schedule slot a quarter to build whichever is missing by talking to colleagues about live bills (`invest`). Natural results with no state edits (`/tmp` evaluation, 72 quarters): Ohio Republican citizen → State House q23 → U.S. House q39 → **Governor q47**; Texas Republican organizer → State House q15 → U.S. House q47; Ohio Democratic citizen (minority party) → State House q10 → U.S. House q31. Remaining limit: in these runs the ally count and party standing rise briefly and then fall back to 0 (cause not yet isolated: relationship decay vs. votes against the party), so the presidency (needs 10 allies, 10 standing, a national profile) is still not reached naturally (BL-100 stays open).
- **Career bottleneck analysis** (`lab/funnel.js`, "Career bottlenecks" in the report). Every quarter, for every office the player could move to, the single binding obstacle: `AGE`, `RESIDENCY`, `TERM_LIMIT`, `ELIGIBILITY`, `WINDOW` (waiting for the election/filing window), `SIGNATURES`, `FILING_FEE`, `OTHER_REQUIREMENT`, `VIABILITY` (can run but would likely lose) or `NONE`. It counts these over natural careers, so a design discussion starts from "45% of climbing time is spent below the minimum age" instead of a feeling.
- **Performance** (`lab/perf.js`). Fixed scenarios, quarters per second, 95th-percentile quarter, memory, save size growth, and an inspector CPU profile ("where the time goes"). Raw speed depends on the PC, so it is also normalized by a fixed benchmark. A regression is flagged only against **at least three earlier runs on the same machine** (20 % tolerance) and is never silenced by editing a threshold.
- **Resource governor** (`lab/resources.js`). Every few seconds, the number of parallel workers follows free RAM (700 MB each, 1.5 GB kept free), CPU load of other programs (QA's own workers are not counted against it), and GPU/portrait jobs: while a portrait generation (python running `portraits_ai`, `gen.py`, diffusers, ... or a busy NVIDIA GPU) is running, QA uses at most a third of the cores at below-normal priority. It only reads; it never stops or changes the portrait job. `--jobs=N` overrides it.
- **Resumable jobs** (`lab/jobstore.js`). Every finished job is saved immediately, stamped with a hash of the game and QA source. `--resume` reuses only results from identical code; a stale result is never reused.
- **Property tests** (`lab/props.js`). Rules that must hold for *any* input: any state/party/independent/seed/start/seat/ideology/name/action mix plays without exceptions or serious inconsistencies; save→load→save is identical; every sentence of a bill is understood or reported; `esc()` leaves no raw markup. Inputs come from a seeded generator (`--seed=N` reproduces them). A failure is **shrunk** to the smallest input; `--record` keeps it in `tools/qa/corpus/props.json`, which every run replays first, so a fixed defect cannot silently return. Property failures use the normal triage (`known-issues.json`).
- **Fix verification** (`lab/witness.js`). "The finding did not appear" is meaningless if the run never played the kind of career that produced it. For each backlog item the table lists the careers that can trigger it and how many are needed. Verdicts: `STILL PRESENT`, `VERIFIED` (enough suitable careers ran clean), `INCONCLUSIVE` (too little exposure, run `fixes`), `NOT TESTABLE` (needs browser checks or a person). Only VERIFIED items should be removed from `tools/qa/known-issues.json`.
- **History** (`lab/history.js`). Each run leaves a small summary in `qa-report/history/` named by commit; publishing copies them to the `qa-results` branch, so `compare` (and the dashboard trend) works across machines.

## Provenance, stale reports and publishing

Every report records the commit, whether the tree had uncommitted changes, a hash of the game source and of the QA tools, the machine (CPU, cores, RAM, Node), the command, and the start/finish times. **Publishing refuses (exit 4) a report whose hashes no longer match the files on disk, that has no provenance, or that is over 24 hours old.** After pushing it asks GitHub (`git ls-remote`) whether the new commit is really there (exit 5 if not) and retries failed pushes (exit 6 if all fail); the result is written to `qa-report/publish-status.json` and shown by `doctor` and the dashboard. Nothing is ever lost on a failure: the report stays in `qa-report/`.

All QA output is under `qa-report/` (git-ignored) and the `qa-results` branch; nothing is written to `main`, `src/` or the portrait folders.

## Rules the laboratory keeps

1. A natural career is never edited: agents act only through the game's interface functions; what-if trials run in a copy that is discarded. Controlled scenarios are labelled and reported separately.
2. A check is never weakened to make a build pass; known issues are listed individually with an id and removed only on verification.
3. Free, local tools only (Node, Playwright, `git`, `nvidia-smi` if present).
4. Unseeded randomness is forbidden in QA code; every run can be replayed from the seeds in the report.

## For developers

Add a property: append to `PROPS` in `lab/props.js` (`gen`, `shrinks`, `test` returning `null` or a failure string). Add a fix witness: one line in `WIT` in `lab/witness.js`. Add a performance scenario: `SCENARIOS` in `lab/perf.js`. Tests: `tests/qa-lab.test.js`.


## Portrait-library rendering (`qa.js portraits`)

`node tools/qa/qa.js portraits [--ids=300] [--lib=DIR] [--missing=N]` copies the game to a temporary folder, builds a **synthetic** library (default 300 identities x 5 age stages = 1,500 real webp files, 12 MB, drawn with canvas; it says nothing about the art) or uses `--lib` (a folder with `index.js` and the images, e.g. a curated release), and measures every main screen with painted portraits ON and OFF: `render()` time, time until the visible faces are loaded and decoded, broken images, scroll frame times (p95), long tasks, heap. It never reads or changes the artwork engine; lazy images below the fold and inside closed `<details>` are not waited for.

Measured here (headless Chromium, 1440x900, file://, 300 identities): painted portraits are **cheaper** than the drawn SVG faces to render (People: 27 ms vs 117-140 ms; Executive 11-15 vs 35-39), every screen settles within about 50 ms, scroll p95 stays at 17-28 ms (about 60 fps), no long tasks, 16 MB heap, 34 faces on the busiest screen. The library size does not matter to the page because only the images on screen are fetched. Limits (fail the run): render over 400 ms, settle over 4 s, any broken image, a task over 400 ms. Local files only: a real network or very large images would change the settle time, not the render time.

`--missing=N` deletes N files from the copy first: it shows that a missing file leaves a **broken image** instead of falling back to the drawn face (BL-035, ChatGPT's area).


## Browser QA: triage of the 85 graphical findings (round 4)

Re-run of `qa.js gui` (full: 1440/1024/768/420 px) after the check engine fixes: **85 -> 16 findings**, none suppressed. How the 69 went:

| Group | Count | Verdict | What changed |
|---|---|---|---|
| "No accessible name" on controls inside the collapsed handbook (`<details>` closed) | ~47 | **False positive** (not rendered, not focusable) | Elements that are not rendered (`checkVisibility`, closed `<details>`) are no longer audited. A second pass that opens the sections and audits them is still open (coverage gap). |
| Accessible names read from `textContent` only | several | **False positive** | The name is now computed like a browser: `aria-labelledby`, `aria-label`, text of children (incl. `img alt`, svg `title`), `title`, value. |
| The same horizontal overflow reported up to 3 times per screen | ~6 | **Redundant** | One grouped finding per screen with the widest offender. |
| Tooltip "showed nothing" at 1440 px (JOB APPROVAL chip) | 3 | **Harness artifact** | The pointer sat still while the page redrew; the check now moves the pointer away and retries once before reporting. Gone at 1440. |
| Tooltip at 420 px on the first top-bar chip (3 screens) | 3 | **Open, not reproduced by hand**: hovering the same chip at 420 px shows the tip (box 92,52 to 412,150). Kept as a finding until the cause is known. |
| 10 px labels (`small`, `.tag`, `.kick`) | 8 groups (hundreds of elements) | **Real, low** (BL-017). PR #42 raises them to 11 px in `ui3.css`; re-measure after it merges. |
| Duplicate SVG ids from the same person drawn twice on a screen (gradients/clip paths) | 2 | **Real, low**: the later copy's gradient points at the first one; harmless while identical, a defect if two drawings ever differ. |
| Focus ring missing on the Elections `button.k` | 1 | **Real, medium** (keyboard users cannot see where they are). |
| 340x22 px age slider in the wizard at 420 px | 1 | **Real, low** (touch target). |

Findings carry the element's HTML and up to five samples so a developer can find them without the screenshot. Not covered by the engine: contrast (use `tools/contrast.js`), screenshots are not judged for beauty, nested dialogs beyond the ones scripted in `dialogs()`, and the CI-only Executive overflow at 420 px (432 px wide in CI, not reproduced here).
