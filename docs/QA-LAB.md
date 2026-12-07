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

**Missing-file recovery, measured separately (Round 6).** The benchmark used to keep every `<img>` it found and count any with width 0 as broken, so an image the game had already replaced with the drawn face (PR #46, `pfRecover`) was still reported as broken. It now reports three things apart: *broken still visible* (the image is still in the page and failed: always a defect), *recovered* (an image that failed and was replaced; `svg.pf-fallback` count shown next to it), and *failed requests* (expected only for files the run deleted with `--missing`; any other failed request and any page error or console error is a finding). `--game=DIR` measures another checkout (for example a worktree of a pull request) without touching the repository. Measured with 120 identities and 40 files removed, 3 screens: current main shows 3 broken images still visible and "4 images failed and no drawn fallback appeared"; PR #46 shows 0 visible broken, 4 recovered and 4 drawn fallbacks, 0 page errors, no long tasks.

For the real curated catalog the same command applies (`--lib=DIR`) and also reports: cold People screen over 3 reloads, scroll p95, JS heap, decoded image memory on the busiest screen (width x height x 4 bytes of every visible image), the smallest source-pixels-per-displayed-pixel ratio (below 1 the face is upscaled and looks soft), and a save/load round trip (size, save ms, load+render ms, same portrait identity afterwards). With the synthetic 300-identity library: 34 faces on People, 24 MB decoded, 7.4 source px per displayed px, save 920 KB / 7 ms, load+render 21 ms, identity kept.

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


## Natural careers beyond the legislature: why the presidency is not reached (round 5, current main with PR #42)

Planner agents (`planner-citizen` Ohio Republican seed 3, `planner-organizer` Texas Republican seed 5, 72-100 quarters, no state edits, deterministic) on the engine after PR #42:

| Career | Path | Where it stalls |
|---|---|---|
| Citizen, OH/R | lost State House races 2028 and 2032, **State House q32** (won 2034), ran for U.S. House 2038 and lost (q47) | out of office from q47 to q100; its re-run campaigns never leave the primary phase |
| Organizer, TX/R | **State House q16 -> U.S. House q40** -> lost q48 -> State House q52 -> lost q56 -> State House q64 -> **U.S. House q72** | in and out of office; approval 23-36 |

The earlier "Ohio citizen reaches Governor at q47" result was measured on the engine **before** PR #42; the strategic challengers added there are the likely reason it no longer repeats (not proven: the two engines also differ in other ways). A different world, not a better or worse agent: the agent code is unchanged.

Presidency requirements (`NEED.pres`: 9 years in office, 3 laws, 10 colleagues who back you, standing 10 with party leaders, governor or senator or a national profile, 35 national recognition) against what these careers reached:

1. **Elections are lost at every rung** (about one in two): each defeat resets "years in public office" and drops the career back a rung. Approval while in office was 23-43. Raising the weight of job approval in the agent's what-if utility from 0.06 to 0.2 changed nothing (trajectories identical), so approval is not what the agent's trials can move in one quarter; the agent also declares for higher office at viability 0.65 without looking at its own standing in the race.
2. **Relationships do not accumulate.** Standing is the sum of dated memories that halve every 6-12 quarters (`HL` in office.js); a meeting adds about 2-3 points and an ally needs 8. The only action that creates memories with colleagues is negotiating a bill, and the negotiation list contains swing and opposing members, never supporters. Allies peaked at 4 of the 10 needed; standing with party leaders never exceeded 3 of 10.
3. **Laws: 1 enacted in 60-100 quarters** (3 needed).
4. **The chain is long**: a president must first have been governor or senator (`hi2`); neither was reached, so no run for president was ever legal in practice.

What would change the picture (for Claude 1 to judge as design, not a QA call): a way to work with supportive colleagues (co-sponsoring, endorsements) that creates lasting memories; the rate at which an unaided newcomer wins a first seat; and whether a loss should cost all accumulated years. For QA: the agent should read the poll before declaring and spend more than one slot a quarter on relationships; neither is done yet. No career was manipulated; BL-100 stays open.


## CI critical path, measured (PR #44; `tools/ci/shard.js`)

Longest regression shard job on standard public runners (4 vCPU, 3 test files at a time per shard), complete suite each time:

| Configuration | Longest shard | Run wall time | Notes |
|---|---|---|---|
| Original, one runner, serial | 1,020 s | – | baseline from PR #40 |
| Four runners, hash sharding (PR #40) | 382 s | – | one file (`m14b`) decided the path |
| Duration-balanced, `m14b` split in 4 files | 321 s | – | first balanced run; recorded times were from the old layout |
| + one slow test per file, shared world cache, times refit from run 1 | 184 s | 192 s | shard 4 carried 440 s of contended work |
| + times refit from run 2 and `qa-diag` fixture restore | 168 s | 198 s | shard 1 held the heaviest six files |
| + times refit from run 3 | **115 s** (86 / 114 / 111 / 115) | **147 s** | measured on commit d05d3e4 |

So 1,020 s -> 382 s -> **115 s** (-70% against the four-runner baseline, -89% against the original). The predicted 145 s was a prediction and not reached by its own model: file durations recorded under one shard layout do not carry over to another (three files compete for four cores, and a file that runs alone is about 2.5x faster than the same file beside others); a refit from the latest logs (`node tools/ci/shard.js ingest <shard logs>`) was needed twice. Remaining spread between shards is 29 s; each further refit has diminishing value, and sharding does not change what any test checks (72 files, every file in exactly one shard, verified by `shard.js verify` and `tests/ci-shard.test.js`; the 15 tests and 80 assertions of the old `m14b` file are all still present, split across files).

Separately from scheduling, two test files were made cheaper without changing what they assert: the energy tests share one simulated world per (law, seed) instead of re-simulating the same 100 quarters (cached and uncached runs are identical, `tests/m14b-fixture.test.js`), and `qa-diag` restores a saved healthy world into a fresh game context instead of replaying 14 quarters for each of 60 injections (about 80 s to 18 s). Engine speed is a different question: see BL-034 (autosave once per multi-quarter advance in PR #42 cut the cost of `nq(4)` by about 10-20% per quarter, measured; one-quarter advances are unchanged).

## Round 6-7: independent verification, reload equivalence, player-facing profile, unreachable controls

**Law ledger, re-tested on merged main** (`law.ledger-null`, `tools/qa/diag/checks-world.js`). The check now uses the fields a signed law really carries (`pt`, `o0`, `bv`, 40 yes-voters) after 12 quarters of history, and counts consequences as well as verdicts. Results (controlled: an entry or a $0.05 wage law added to fresh worlds; labeled as such): an entry with no provisions is judged "Working" in 7 of 12 worlds with an evidence score of 0 everywhere, 30-40 colleagues per world remember "voted for it, and it worked", and `mdVuln` falls by 0.08; a real $0.05 wage law is "Working" in 3 of 5 worlds; a $3 and a $0.05 wage law enacted together get identical verdicts; the older `grpJudge` path prints "Labor Federation credits you with delivering / Chamber of Commerce concedes it worked" for the $0.05 law in 3 of 4 worlds and moves group relations by up to 11 points, because the group stance is not scaled by the size of the provision and the 6-quarter review has no noise band. Filed as BL-036 (updated).

**Reload equivalence** (`node tools/qa/qa.js reload --strategy=climber --st=PA --pt=D --sd=271 --q=48 --more=16`, `lab/reload.js`). The roundtrip check asks whether a save is identical; this asks whether a player who saves, quits and loads *continues the same career*. One snapshot (`lab/fork.js`), two futures (continue / reload then continue), nothing but "advance" in both, so the only difference is the reload; the career is played once. It reports the first quarter where something a player can see differs (headlines, inbox, laws, approval, cash, cabinet, election winners) and the first quarter where stored state differs, with the load-time differences kept apart. On ChatGPT's documented PA / D / 271 natural governor (q47): 32 stored fields differ at load, 21 more one quarter later, nothing player-visible over 60 quarters. Cause and proposal: BL-038 (`RC-exec-stub-copy`). A controlled, labeled regression in `tests/qa-lab.test.js` proves the tool sees a partial copy of the player as governor and stays quiet for a consistent game.

**Relationship collapse and the presidency** (BL-039). Same careers, only the promise options changed (never pledge to constituents or groups, decline vote trades): broken promises 13/28/13 -> 0/0/0, party standing -2.3/-6/-5 -> -2/+3.5/+0.5, and TX / R / seed 9 reached the presidency naturally by quarter 64. Scripted players that accept every request are a strategy weakness; the world-wide gossip about any broken promise (12% of every chamber, -3 each) is the mechanic that turns it into total collapse. The QA planner now keeps promise discipline (`lab/planner.js`): it does not make a promise it cannot keep (a vote when it holds no vote, an act-on-it pledge it will not follow up), which a one-quarter trial cannot learn because the cost arrives six quarters later.

**Player-facing profile** (`node tools/qa/qa.js profile --q=120`, `gui/profile.js`; real Chromium, file://). Per quarter it times tick, autosave and render separately, every 20 quarters each tab's render, a save and a load, the save size, DOM nodes and the heap after a forced garbage collection. Idle OH career, 120 quarters: a quarter takes 110 ms at q1-40, 141 ms at q41-80 and 160 ms at q81-120 (p95 281 ms): tick 37 ms (flat), render 31 ms (flat), autosave 39 -> 71 -> 92 ms. By the end the autosave is the largest part of a quarter (45% of all time). The slowest tab is People (130 ms at q120, 1,395 people in the pool); every other tab is under 40 ms; a load of a 4.8 MB save takes 63 ms plus a 26 ms render. The JS heap after a forced collection grows from 14 MB (q1) to 29, 51, 64 MB at q20, q60, q100 (about 30 MB per 100 quarters, no leak-like jump; it follows the pool of retired people). The save grows 3.3 MB per 100 quarters, reaches the browser's localStorage limit at about q132 and silently stops autosaving (BL-040).

**Unreachable controls** (`gui.unreachable`, `gui/gui.js`). ChatGPT's real screenshot showed the fixed bottom bar cutting off "Advance a year" at 420 px although `document.scrollWidth` reported no overflow. The audit now tests real element boxes: the fraction of a control inside the window (a fixed or sticky bar cannot be scrolled sideways), clipping by any ancestor that hides overflow, and `elementFromPoint` at five points, re-tested after scrolling the control to the middle of the window so a control that is only under a sticky bar for a moment is not reported. Before every graphical run an HTML fixture with a known cut-off bar, a covered button and a clipped button proves the audit still sees them (and stays quiet about reachable ones), so the check cannot silently stop working. On the real game: 420 px "Advance a year" 85% visible, 360 px 20% (BL-041).

**Combined main, measured (c7b435c = PR #44 + PR #45; run 47482759613).** 72 test files, 710 tests, each file in exactly one of four shards (`shard.js verify`). Shard times 101.2 s (80 tests), 105.6 s (242), 107.0 s (304) and 113.2 s (84): the slowest is **113 s** (workflow wall time 2 min 20 s including set-up), against 384 s for PR #45 alone (before sharding was merged) and the 382 s / 1020 s baselines. No refit of `test-times.json` is needed (a refit would move less than 10 s). One test failed on that run, not because of sharding: `props: a career in any legal starting configuration plays` in shard 2 found the high-severity `law.ledger-null` finding on the merged ledger (BL-036). The props test now treats a defect that is already triaged in the backlog for a whole check as known (`known-issues.json` entry without a key), so a *new* high finding still fails it.

**Planner promise discipline, measured (16 careers: OH/PA/TX/CA x D/R x seeds 1-2, 48 quarters, same seeds, old vs new planner).** Broken promises 209 -> 0; party-leader standing average -1.56 -> +1.13; peak office reached: governor or higher 8 of 16 in both versions, U.S. Senate 2 -> 4, average peak rung 2.13 -> 2.25. Individual careers move both ways (the trajectory is chaotic: any changed decision changes every later random draw), so the honest reading is: the relationship collapse is fixed in the agent, the presidency is **not** reached by this planner either way (peak is the U.S. Senate), and Republican careers in these four states still stall at the legislature (1 of 8 reach a federal seat in both versions). Open for the next round (R6-3): the planner still declares without reading polls, opposition or funds, and Republican careers need their own diagnosis (agent vs district lean vs party standing).

## Round 8: hybrid playtesting, the planner advisor (`tools/qa/lab/advisor.js`)

**Problem.** ChatGPT's local vision playtester (`tools/qa/local-vision-playtest.js`, a local Ollama vision model driving the real page) reads a screen well but repeats choices that change nothing, tries offices the character is legally barred from, and takes inbox options that bind the player to promises they cannot keep (BL-039). The game already answers all three: `avail`, `legal`, `eligP`, `ready`, `viab` for every office, and the option ids of every open inbox item. The GOAP planner (`lab/planner.js`) already turns those answers into a goal and a route.

**Interface (one module, no model, no browser, no scheduler).**

| Piece | What it does |
|---|---|
| `ADVISOR_PAGE` | A string for `page.evaluate` (or `g.run` in the node harness). Returns one JSON readout: office, slots, cash, window, campaign, every office's availability / legality / eligibility text / readiness items / viability, and the open inbox items with option ids and locks. Read-only (the tests compare the saved game and the random stream before and after). |
| `advise(raw, {history})` | Pure function. Classifies each office as `held`, `closed` (age, term limit, residency, eligibility: effort cannot fix it), `far` (beyond the next ladder step; the first missing readiness item is named), `wait` (election not open; quarters counted from the game's own sentence), `work` (fee, signatures, other requirement, viability below 65%) or `ready`; picks the goal and route with the planner's own `goalOf`/`plan`; recommends an option for every open inbox item (binding pledges avoided with the reason); lists next actions in the interface's own words ("Raise money", "Hold town halls", "Prepare", "Advance a quarter"). |
| `vet(advice, proposal)` | Checks one proposal from a model, `{kind:"declare",k}`, `{kind:"answer",id,option}`, `{kind:"fund"}` ... and returns `{ok}` or `{ok:false, why, instead}` with the game's own reason. This is the deterministic gate in front of the model's choice. |
| `render(advice)` | A compact prompt block (about 600-900 characters): what is closed (do not try), what is reachable, the best route, each open item with the recommended option, the useful actions. |
| `History` | Ineffective-repeat guard. `record(kind, fingerprintBefore, fingerprintAfter)`; after two unchanged tries `stale(kind)` is true and the action is shown as `[skip: no effect]` and refused by `vet`. ChatGPT's `fingerprint()` can be passed unchanged. |

**Division of labour.** Deterministic code decides everything the rules decide (legality, windows, readiness, binding promises, repeats). The language model keeps what rules cannot: reading an unfamiliar screen, choosing between legitimately open options (which bill, which group, which colleague), judging whether a page looks right, and exploring. Nothing here replaces `observe`, `choicesFor`, `blockedActions` or `recoveryChoice`; the advisor adds a second, game-aware opinion and a veto, so the model's prompt can say "State Senate is closed because you must be 25" instead of rediscovering it by clicking.

**Honesty rule.** The advisor reads game internals that the player also sees on the Run tab and in the inbox, but a run that used it is *assisted*. The vision report should carry `advisor: true` and the strategy label; assisted and unassisted runs are not compared as if they were the same experiment.

**Commands.** `node tools/qa/qa.js advise --st=TX --pt=R --sd=9 --q=40` prints the prompt block for a natural career; `--json` adds the full advice; `node tools/qa/qa.js advise --bench` measures it over six natural careers (see the table in the round 8 results).

### Round 8-9 results (main b90b553, measured; every number reproducible with the command beside it)

**Natural presidency on the latest engine.** TX / R / seed 9 with the promise-disciplined script (`/tmp`-free: `ip-lib` from the independent playtest, `NOPLEDGE`): State Representative, U.S. Representative, Governor, a lost first presidential bid (Wendy Hart wins), re-elected Governor, then two presidential terms (`G.me.pt = 2`) by quarter 72. With the promising script the same seed ends as a former official. The old engine (c7b435c) gives the same two outcomes, so this difference is strategy, not the PR #48 relationship engine.

**Strategy matrix, 24 careers each (OH/PA/TX/CA x D/R x seeds 1-3, 64 quarters, `peak` 0..5 = seat..President).**

| Player | Presidents | Mean peak | Broken / kept promises | Allies (rel >= 8) | Party standing |
|---|---|---|---|---|---|
| Promising script, main b90b553 | 2 | 2.04 | 17.7 / 11.3 | 4.5 | -1.1 |
| Disciplined script, main b90b553 | 5 | 2.92 | 0 / 0 | 5.3 | +1.6 |
| Promising script, before PR #48 (c7b435c) | 2 | 2.42 | 17.7 / 11.9 | 3.9 | -2.1 |
| Disciplined script, before PR #48 | 4 | 2.88 | 0 / 0 | 11.3 | +1.8 |
| Networker (QA strategy, fixed), main | 1 | 2.25 | 23.8 / 22.7 | 2.7 | -0.3 |
| Planner with what-if rollouts, main (10 of 16 careers finished) | 0 | 1.5 | 0 / 5.7 | 1.2 | +0.6 |

Reading: the promise discipline moves 3 more careers to the presidency and 0.9 rungs on either engine, so most of the difference is strategy. The relationship engine changes the promising script slightly (2.42 to 2.04) and leaves the disciplined one where it was, but halves the allies a disciplined career holds (11.3 to 5.3). With 24 careers per row a one-career difference is noise; the planner row is partial and is not a verdict on the planner. The networker's 41 exceptions are BL-045.

**Tooling corrections made this round (they invalidate nothing published before, but change what the QA players are).** The scripted `climber` zeroed the player's `age0` every fourth quarter, which made the player a child and closed every office on age; it never left its seat before and does not now (peak 0 in 16 of 16 careers either way), but the advisor bench first reported 81% of office readouts as "closed" because of it. The networker called `i` inside a page expression (`i is not defined`), so its relationship actions never ran in the first matrix. The first long-career run reported a visible reload divergence at quarter 400 that was my own harness restoring a damaged-save test by parsing JSON (plain copies of the player, the BL-038 shape); damaged saves are now tried on a disposable copy and the divergence is gone (`qa.js longcareer --q=400`: 0 stored fields differ, nothing visible over 8 quarters).

**Long career (`node tools/qa/qa.js longcareer --q=400`, OH / D / 42, climber).** The save grows from 0.9 MB (q1) to 2.1 MB (q20), 5.1 MB (q120), 7.3 MB (q200) and 12.4 MB (q400): 26 KB a quarter late, 42 KB early. The retired-people pool is half of it (6.3 MB, 4,369 people at q400, 11 a quarter) and none of it is ever dropped. Quarter time rises from 99 ms (q40) to 228 ms (q200) and 369 ms (q400); heap from 56 MB to 395 MB; reload from 79 ms to 411 ms. With a 5 MB browser quota (simulated, labelled) the first autosave fails at quarter 119, the player is told once, and the stored save is 11 quarters behind at q129, 41 at q159, 101 at q219; a manual save then repeats the message and Export still works. Damaged saves (12 kinds) are refused and leave the career untouched; older saves (v10, v9, v8, v7 with the fields their migrations add taken out) load and play; a save with no version number is read as version 1 and its migration empties the people pool (4,369 to 81: BL-046). BL-040 stands, now measured to q400.

**Committee rosters (BL-042).** `stepCommittee` resolves roster ids through `who()`, which falls back to the retired-people pool, so a departed member could vote. In 2,457 committee decisions over 8 natural careers none did (`tools/qa/lab/committee-probe.js`); the stale roster shows only in the Legislature tab and in the swing and coalition counts for up to two quarters.

**Graphical audit at 360 and 420 px (`qa.js gui --quick --width=N`).** The audit used to report every control behind an open dialog, the election-night page or a help drawer as unreachable. It now ignores controls beneath an open modal, judges a clip only on the axis that cannot scroll, and tells identical shared SVG ids (low) from different definitions under one id (medium). What remains at 360 px that is real: "Advance a year" is 20% visible (box 341 to 433) on every screen, the wizard's step-6 button is cut at the edge, the Office page is 370 px wide and the Chamber table 373 px (both scroll sideways). At 420 px "Advance a year" is 85% visible on every screen. These are BL-041.

**Hybrid playtesting.** `qa.js advise` prints what the planner advisor would put in a vision prompt; `qa.js advise --bench` measures it; `qa.js hybrid` scores a local vision report (`origin/qa-local-reports:latest.json`) in five separate parts: autonomous model decisions, scripted assistance, gameplay outcome against reference careers, interface coverage, visual defects. Reference careers (`tools/qa/lab/hybrid-refs.json`, regenerate with `qa.js hybrid --refs`): a citizen who only advances never holds a seat in 60 quarters (0 of 6); the existing grassroots script first holds one at quarters 15, 23, 15, 23, 10, 31; a citizen who follows the advisor at 15, 31, 15, 15, 29, 15 and still holds one at quarter 60 in 6 of 6 careers. The advisor agent uses only game entry points (`balDrive`, `fund`, `setRun`, `inboxAct`, story options); no state is edited. Integration for the vision worker: `A.suggestControls(advice, observe().controls)` maps each recommendation to a control id, `A.vet(advice, proposal)` vetoes closed offices and binding promises, `A.History` flags repeats; a run that uses them must say so in its report (`advisor: {used, vetoes, followed}`) so assisted and unassisted runs are never compared as one experiment.

## Round 10: semantic interaction contracts, visual approval and mandatory browser checks (issue #53)

**Why.** A recent local AI report said "200 actions, 80 candidate selections, 0 failures". That measures clicking, not correctness. PR #52's original defect (a Neutral portrait could be shown as any presentation) produced no click failure at all: every button worked and the wrong face was on screen. The contract laboratory (`tools/qa/contracts`) therefore judges *what the player sees against what the game must do*, in a real browser, and reports three things separately: which controls were really exercised, whether the visible result matched the expectation, and whether the picture matches a human-approved baseline.

**Run it** (needs `npm install --no-save playwright fast-check@4` and `npx playwright install chromium` once; the command fails, it never skips, when any of these is missing):

| Command | What it does |
|---|---|
| `node tools/qa/qa.js contracts` | Every contract against this checkout, writes `tools/qa/contracts/out/REPORT.md` + `ledger.json`, then applies the gate (exit code 1 = gate failed). |
| `node tools/qa/qa.js contracts --mutants` | Also the mutation proof: 21 deliberately injected defects, each must turn a contract red (about 20 minutes). |
| `node tools/qa/qa.js contracts --grep=CR-203` | One contract. Add `--seed=N --runs=N` for the model-based sequences (default seed 20260101). |
| `node tools/qa/qa.js contracts --reproduce-pr52=DIR` | The original portrait defect: run the filter-workflow reproduction against a checkout of the old PR #52 revision; it must fail there. |
| `node tools/qa/qa.js contracts --inventory [--start=organizer\|citizen]` | Whole-game control inventory (observations with denominators; not a gate). |
| `node tools/qa/contracts/approve.js` | List visual baselines and write `baselines/review.html` (double-click it to look at the pictures). |
| `node tools/qa/contracts/approve.js --all --by "Your Name"` | Approve baselines **after looking at them**. Only a person does this. |
| `node tools/qa/qa.js contracts --update-visual` | Rewrite changed baseline images (local only; never in CI). The new images are unapproved until approved again. |

**Design.**
1. *A contract is one sentence of the requirement* (`[CR-203] gallery: Next and Previous reach every page and show each identity exactly once @semantic`). Its expectation comes from the written requirement (PR #52 text, `docs/STYLE.md`) and from read-only facts (the portrait catalog, `G`, saved text), never from the game's own matching code.
2. *Execution, semantics and visuals are separate columns.* A green line that executed no control is rejected by the gate. Blocked and untested contracts are listed separately and fail the gate; nothing is hidden in a pass rate.
3. *Mutation proof* (`lib/mutants.js`): each defect rewrites one source file as the page loads it (the checkout is never modified). The correct text must occur exactly once or the defect is reported BROKEN. A defect is KILLED only when a contract that was green on the unmodified game turns red. Two defects first written turned out to be unobservable (the saved "last character" already restores the same state) and were replaced by observable ones; the proof reported them as survivors, which is how they were found.
4. *Model-based sequences* (fast-check 4): random command sequences over the creator (pick, page, continue, back, rename, age, save, reload) check invariants after each step; counterexamples shrink and go into `corpus/creator-sequences.json`. Measured: random search alone found a seeded defect only at run 113, while the targeted contracts found it at once, so the corpus and the contracts are primary and the random search is a supplement. `props.js` (existing property tests) stays for the simulation.
5. *Visual regression* uses Playwright `toHaveScreenshot` on a pinned browser (1280×800, DPR 1, fixed clock, dark scheme, no animation). Baselines are per platform (`-linux.png`); a missing baseline is a failure; pictures that did not load are a separate failure, never an approvable "difference". The manifest `baselines/approved.json` stores the SHA-256 of each approved image with the approver's name; `--require-visual` fails on any unapproved or edited image. **No image in the repository is approved yet** (the nine candidates were generated by this session and are waiting for the owner or ChatGPT to look at `baselines/review.html`).
6. *Whole-game inventory* (`inventory.js`): every visible interactive control on every screen, nested panels one level deep, is classified verified / exercised-only / failed / blocked / untested / sampled-equivalent / navigation-seen-elsewhere. The state is restored through the game's own Load between controls. The denominator "handlers named in the markup" (119 in `src/`) is printed next to "handlers this run executed" (28 on an office start). Observations from the inventory are **unconfirmed** until reproduced by a contract: tooltip findings were checked by hand and were false positives of the first version (the check is now two hovers on a fresh screen).
7. *Vision missions* (`missions.json`, `missions.js`): the contract for ChatGPT's local Qwen worker. Missions name areas without a contract; the report schema demands an expectation written before acting, an observation after, and before/after screenshots. A "verified" claim needs three evidenced steps; repeated no-change steps become "stuck". The scoring never counts actions. The worker itself stays ChatGPT's.
8. *CI*: `.github/workflows/qa-contracts.yml` on a free public runner: installs Playwright and fast-check without touching `package.json`, installs Chromium (missing browser = failed job), runs the contracts and the gate, publishes `REPORT.md` as the job summary and uploads ledger, traces and screenshots. "Run workflow" with `mutants` adds the mutation proof.

**Results on PR #52 head d87e6b3** (portrait-first creator; `/tmp/preg` worktree):

| Measure | Result |
|---|---|
| Contracts | 66: 57 semantic/layout/model contracts (48 verified, 9 failed, 0 blocked) and 9 visual contracts (pass against candidate baselines that nobody has approved yet) |
| Original defect (old PR #52 filter workflow) | detected by CR-021 and CR-030 on the old head, and by CR-011/CR-030 on the defect branch; the redesign removes the filter workflow, so the portrait-first contracts cover the same requirement ("Neutral shows only Neutral") through CR-290 |
| Injected defects | **21 of 21 detected** (`node tools/qa/qa.js contracts --mutants`, 4 workers, about 20 min); 0 survived, 0 broken. Two earlier defects survived and were found to be unobservable; they were replaced, not excused. |
| Real findings (red contracts) | six, entered as BL-047 … BL-052 |
| The gate on this head | **FAIL**, correctly: 9 red contracts, 9 unapproved baselines. It also failed once on the laboratory itself (CR-401 passed without exercising a control) and was fixed |

**What this does not show.** Contracts verify what they assert; 66 contracts are about the creator, the menu, saves and setup. Everything after the first game screen is covered only by the older instruments and the inventory's observations. The next contracts should follow the player's route: first office tabs, drafting, the first campaign, the first inbox decision (`missions.json` M-101 … M-105 list them). The tooltip check in BL-015 was repeated on four tabs with a real hover and the tooltip appeared each time; BL-015 was not reproduced in this round.

**The full QA run on PR #52 (run 47496686155, "deep" job, 105 findings) read against the contracts.** Most of the 87 new findings are noise from the older `tools/qa` that branch carries, not defects of the game:
- 76 × `gui.unreachable` in the Guide and Save and load dialogs: that copy of `gui.js` does not treat an open dialog as modal (fixed in PR #54).
- `play.exception: relationships: i is not defined` (112 occurrences, networker strategy): reproduced on that head, and the cause is the old strategy snippet, not the game; this checkout's `strategies.js` interpolates the quarter (`${i}`) and does not throw.
- 3 × `gui.image` (`unique05c`, `cast196c`, `cast253b`): the three files exist and load; PR #52 made portraits `loading="lazy"`, and the audit judged pictures the browser had not fetched yet. `tools/qa/gui/gui.js` now loads lazy pictures and waits before judging (not reproduced locally, so listed as a probable false positive).
None of these overlaps the six real findings above, which the contracts found and the full run did not. The reverse also holds: the contracts say nothing about the 18 known findings in that run.
