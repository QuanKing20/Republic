# Agent Foundry — independent qualification (Foundry 03)

Reviewer: Claude (Sonnet 5.5), not the author of the Foundry. Reviewed target: `26a7ae6a3edd20a307e16b17b6e05e200f7c895a` (#276, released), unchanged. Nothing under `tools/foundry`, `skills`, `tests`, `docs/foundry`, `src` or any workflow was modified. Everything added is under `docs/foundry-review/`.

## Verdict

**Conditional pass for an opt-in trial of the read-only commands. Block any claim that the Foundry improves retrieval, and block treating `verify` or `score` output as proof of anything beyond internal consistency.**

| Area | Result | Basis |
|---|---|---|
| Reported tests and demos | **Reproduced** | 9/9 and 53/53 pass; both demos, both published receipts, all four diff masks and the benchmark reproduce (observed) |
| Safety of the tools | **Good, one local DoS** | argument arrays only, no `shell`, strict IDs, lstat on evidence; PNG decompression is unbounded (V7) |
| Retrieval value | **No measured benefit** | fresh 60-case holdout: Foundry = stock brief (Δ 0.000, 58 ties). A trivial IDF ranker gains +0.25 recall@4 |
| Verifier | **Attests consistency, not truth** | invented evidence passes (V1, V2, V3) |
| Scorer | **Defective for its stated purpose** | completion ignores claim accuracy, no uncertainty, weak plan checks |
| Skills | **Template wrappers around three fixed demos** | do not generalise; thin triggers |
| Windows | see "Windows" below | |
| Claude / Freebuff / local AI | **Claude: usable (one session, anecdotal). Freebuff and local models: not tested** | see "Agent usability" |

Observed = I ran it. Inferred = I reasoned from code or documentation and did not run it.

## Environment

Linux 6.18 x86_64 container, 4 CPUs, 16 GB. **Node v22.23.5** (the README asks for Node 24; every command and test also passed on 22). Git with the full history (`git fetch --unshallow` was required before `checkpoint --claim` would work). Playwright 1.63.0, Chromium 158.0.8127.88 (the published run used Playwright 1.62.1, Chromium 158.0.8127.0), axe-core 4.14.1 installed from npm into a scratch directory because the repository does not declare it. All runs were from a clean detached worktree of the exact reviewed commit. The demos refuse to run in a tree with untracked files, so they cannot be run from the review branch itself.

## 1. Reproduction of Astra's results (observed)

| Claim | Reproduced result |
|---|---|
| 9/9 Foundry tests | 9 pass, 0 fail, 0 skipped |
| 53 focused checks | 53 pass, 0 fail, 0 skipped, 30.8 s |
| `check-demo` on the published `law-tested` receipt `e7cfe15e…` | accepted |
| `check-demo` on the published `election-proof` receipt `e324d125…` | accepted |
| Fresh defect demo, new ID | same signature `SIG:lg-context-counts-federal(2 of 2)`, same reduced trace `new-game, enact-federal-laws`; `observations.json` byte-identical to the published one; 2.0 s, 147 MB RSS |
| Fresh visual demo, new ID | accepted by its own verifier, 14.3 s, 241 MB RSS. Layout identical to the published run at 1440, 1920, 2560. At 1280 poll top and fund bottom are 7 px lower (949→277 vs 942→270) on a different Chromium build. Save hash identical (`8f42513c…`). Render timings are ~35 % faster here; heap −0.9 %. Direction and the 10 % flags agree |
| Diff masks | recomputed independently with Pillow from the published base/head PNGs: all four match the published masks pixel for pixel; changed percentages 18.03, 26.06, 27.67, 27.47 |
| 1280 fund button below the fold | 690 vs fold 649 in the published run, 697 in mine |
| Discovery benchmark | all 72 case results (files, recall, chars) identical to `discovery.json`; summary 29.86 / 22.92 / 24.31 % recall@4. Peak RSS differs by machine: Foundry +7.9 MB over stock here (155 → 163 MB) versus +18.5 MB reported |
| ZIP | 588 entries, 14.7 MB, 0.9 s; two builds give the same SHA-256 `a9eb456b…` (build is deterministic) |

The reproduced facts are real. What they establish is limited, as the README says: one fixture, one screen, one historical defect.

## 2. Retrieval (observed, holdout fixed before running)

Corpus: 60 commits not in the 24-case discovery set and not cited by any lesson, same rule as `tasks.json` (no merges, 1–3 `src/*.js` files, ≤14 files, files still present, subject 22–160 chars), ordered by SHA-256 of the commit id. Query is the commit subject; expected files are the `src` files the commit changed; top 4; all arms read the same tree. Script `tools/holdout.js`, raw rows `holdout-retrieval.json`. Seeded paired bootstrap, 95 % CI. The IDF arm was written after I had read the README's weak literal baseline but before it touched either corpus; the ablation without the file-name bonus is reported so that bonus is not what carries the result.

| Arm | recall@4 | all expected | any hit | median ms/query | chars |
|---|---:|---:|---:|---:|---:|
| literal occurrence (stock `bench-brief`) | 0.200 | 0.133 | 0.283 | 11 | – |
| stock `tools/dev/brief` | 0.303 | 0.217 | 0.383 | 162 | 1202 |
| **Foundry brief** | **0.303** | 0.217 | 0.383 | 160 | 1388 |
| IDF-weighted occurrence, no name bonus | 0.519 | 0.400 | 0.633 | 11 | – |
| IDF-weighted occurrence + file-name match | 0.553 | 0.433 | 0.667 | 11 | – |
| reciprocal-rank fusion of IDF and stock | 0.417 | 0.300 | 0.550 | 176 | – |

Paired differences in recall@4:

| Pair | mean Δ | 95 % CI | W / T / L |
|---|---:|---|---|
| Foundry − stock | 0.000 | −0.017 … 0.017 | 1 / 58 / 1 |
| Foundry − literal | +0.103 | −0.025 … 0.231 | 15 / 37 / 8 |
| IDF − Foundry | +0.250 | +0.128 … +0.372 | 24 / 32 / 4 |
| IDF (no bonus) − Foundry | +0.217 | +0.083 … +0.344 | 23 / 32 / 5 |
| RRF − IDF | −0.136 | −0.261 … −0.019 | 6 / 38 / 16 |

Conclusions:

1. **The Foundry layer adds nothing measurable over the stock brief** (58 of 60 ties). On the original 24 cases its +1.4 point over stock is one file: the "elimination" lesson hard-codes `src/career.js, src/hq.js` into slots 3–4 for any campaign-flavoured query. It helped 2 cases (h6, h19) and hurt 2 (h16, h18 lose a correct `candidacy.js`); Foundry still lists `career.js` and `hq.js` for queries where they are not the answer (h4, h8, h10, h17, h20).
2. **Most of the weakness is the ranker.** Raw occurrence counting rewards common words. Weighting terms by inverse document frequency raises recall@4 from 0.20 to 0.52 (0.55 with a file-name match) in 11 ms with no dependency map. On the original 24 cases it gives 0.52 against 0.30/0.23/0.24 (`discovery-rerun.json`; that rerun also reproduces the published literal, stock and Foundry numbers exactly).
3. **Rank fusion with the stock brief is harmful here**: it lowers IDF alone from 0.553 to 0.417. Do not adopt "literal + stock + curated rank fusion" as proposed in the coordinator's successor plan without testing against IDF alone.
4. Caveat: 60 subjects from one repository, one snapshot, and 7 of 60 subjects name an expected module outright. Absolute numbers will move; the ordering Foundry = stock < IDF is large against its CI.
5. Cost of the brief is 0.24 s and ~89 MB per call because the dependency map is rebuilt every time (stock brief: 0.24 s, 85 MB). `skills` and `skill NAME` cost 0.03 s, 42 MB. `brief` returns skills even for a query with no matching vocabulary (`zzzz qqqq xxxx` → files none, skills `discover, coordinate, design`, no "no match" signal).
6. Lesson traceability: all 6 lessons and all 7 skill-cited commits point to empty release-marker commits (0 files changed), so `git show REV` shows nothing. `git show REV:path` works. The "theme" lesson names `src/proto.css`, which does not exist at the reviewed commit.

## 3. Evidence verification — negative controls (observed)

`tools/negative-controls.js`, results in `negative-controls.json`. "Gap" means the toolkit accepted or mishandled the input.

| # | Attack | Result |
|---|---|---|
| V1 | Defect evidence invented without running anything, for an arbitrary commit pair, fake 20-hex `sources`, receipt computed by me | **accepted** by `verify` |
| V2 | Signature `SIG:lg-context-counts-federal(999 of 0) arbitrary trailing text` | **accepted** (prefix match only) |
| V3 | Visual evidence: change `fundY`/`fundBottom` so the 1280 funding action sits above the fold, screenshots untouched, regenerate summary, gallery and receipt | **accepted**; the verifier now reports `fundingVisible [true,true]` while the screenshot shows otherwise. An inconsistent edit (bottom above top) is rejected, a consistent one is not |
| V4 | Edit `observations.json` after the receipt | rejected |
| V5 | Evidence file replaced by a symlink | rejected |
| V6 | Evidence directory is a symlink | rejected |
| V7 | PNG with a matching IHDR whose IDAT inflates to 1 GiB (input about 1 MiB; ratio ~1000×) | **decoded in memory first**: peak RSS 2.07 GiB, 1.6 s, then "data length does not match". The 20 MiB evidence cap allows roughly 20 GiB. `png.decode` calls `inflateSync` with no `maxOutputLength` |
| S1 | Every claim wrong (`claims` 0 of 4), all checks, proofs and regression tests complete | **completion = 1**, accuracy = 0 |
| S2 | Uncertainty in the scorer output | none: only mean Δ and win/tie/loss; 4 tasks × 2 repeats are counted as 8 independent pairs |
| S3 | All tasks register the same evaluator-key digest | accepted |
| S4 | All tasks share one base commit | accepted silently |
| W1 | `id()`/`file()` accept `con`, `nul`, `aux`, `prn`, `com1`, `lpt1`, `NUL`, `con.json`, `aux.png` | accepted (Windows reserved names) |

What this means. The README says a receipt does not prove authenticity; that is accurate. The more important finding is structural: `verify` re-derives a summary from the observations, so it detects *editing after the fact* but not *invention*. A defect receipt could have been produced in seconds without replaying anything, and replaying takes only 2 s. The `sources` field (a hash of the executed source) is recorded but never compared with the trees named in the plan, though it is cheap to recompute.

Checks that held (unit tests plus mine): SHA, branch, option injection and path escape; unsafe and nested ZIP members; stale task or head; missing, forged, extra and relabelled evidence files; screenshot dimensions; non-images; control characters and oversize in `brief`. All subprocess calls use argument arrays. `snapshot()` rejects links and submodules.

Reliability findings (observed):

* **Stale lock.** A capture lock left by a dead process (pid 999999) makes the *first* retry fail with "Another capture holds the local lock", although the lock was reclaimed; the second retry succeeds. `acquire()` is called with `waitMs 0`, and after reclaiming it returns instead of looping to create the lock. A killed capture also leaves a partial evidence directory and one `/tmp/rep-foundry-*` directory.
* Missing history is reported as raw `Command failed: git rev-parse --verify e496023…^{commit}` in a shallow clone. `brief` and `skills` work in a shallow clone, the demos do not.
* `register`/`score` file arguments are limited to `[A-Za-z0-9_.-]` names (no spaces).
* Axe-core and Playwright are not declared anywhere in the repository; the visual commands fail on a clean checkout until they are installed.

## 4. Skills (observed: files and commands; inferred: discovery)

Ten skills, 1.2–1.3 KB each (~330 tokens), valid names matching directories, descriptions 63–82 characters. Four of them (`diagnose`, `measure`, `play`, `review`) end in a literal `node tools/foundry demo …` command. The `demo` command can only run **two fixed fixtures**: the #270→#273 Elections fundraising comparison and the historical `lg-federal-overcount` replay (three registered defect variants in total). So `play`, `measure` and `review` (three differently named IDs) run the same Elections capture, and `diagnose` the same one defect, whatever the task is. The other commands in the skills are placeholders (`BASE HEAD`, `NAME`) that fail until filled in. The triggers ("Use when investigating a regression. Republic desktop development only.") carry little vocabulary for an automatic matcher; the knowledge file's tags do the matching only inside `brief`. The skills live in a root `skills/` directory. Claude Code's documented skill locations are `.claude/skills/` and plugins (inferred, not tested here), so the skills are reachable through `AGENTS.md` and `node tools/foundry skill NAME`, not through native skill discovery.

## 5. Agent usability

* **Claude (observed, one session, mine).** `brief`, `skills`, `skill`, `scope`, `pack`, `demo`, `check-demo` worked on the first call from the README text. Friction: shallow history; Node 24 stated but 22 works; first-line-only errors such as `Expected an available exact commit` or `Invalid task ID` name no argument and no fix; the unknown-command error prints only the first line of the help text. `CLAUDE.md` carries a pointer to `AGENTS.md`, so Claude Code sessions are directed to it. This is an anecdote from the reviewing agent, not a trial.
* **Freebuff (not tested).** No Freebuff access here. `AGENTS.md` is the file such agents read (inferred). Requirements that a weaker agent may miss: exact 40-hex SHAs for six commands, a fresh lowercase run ID, an external receipt, a clean tree with no untracked files.
* **Local models (not tested).** No model was run. Context cost is small: `AGENTS.md` ≈ 885 tokens, README ≈ 2.7 k, one skill ≈ 330, one brief ≈ 310 (1,242 characters). Output is JSON or plain text. The brief is the same quality as the stock brief (section 2), so a local model gains nothing from the Foundry layer over `tools/dev/brief.js`.

## 6. Windows

See `windows-results.md`. The probe (`windows/probe.js`) runs the commands on a real Windows machine and compares byte hashes with `linux-reference.json`. If that file is absent or says "not run", Windows compatibility is **unverified**; the only evidence is inference from the code: reserved device names are accepted as IDs (W1), `snapshot()` calls `tar` from PATH with Windows paths (GNU tar from Git for Windows treats `C:` as a remote host), and `pack` defaults to the executable `python`.

## 7. Unnecessary complexity and what to measure instead

* The Foundry is about 460 lines of code plus 10 skills and 9 atlas images. Only `brief`, `skills`, `skill`, `scope`, `preflight`, `pack` apply to arbitrary work. `demo`, `run`, `verify`, `check-demo` are hard-wired to the Elections `.elw`/`fund()` screen and three replay variants; `atlas` copies nine fixed images; `benchmark` replays one historical corpus.
* `preflight` wraps `checkpoint --verify`; `scope` is `git diff --name-only` plus an overlap; `pack` wraps `tools/package.js` and `package-acceptance`. These are thin and harmless; their value is unmeasured.
* `register`/`score` are untested against a real trial and have the defects in S1–S4.

## 8. Recommendations (precise, for a separate successor; the frozen tool is untouched)

Priority order; each has a measurable acceptance test.

1. **Replace the ranker, drop the lesson injection.** In `tools/dev/depmap.js search` (or in `knowledge.brief`) rank files by IDF-weighted term frequency with a file-name bonus, use the dependency map only to annotate and expand after ranking, and remove the hard-coded lesson paths from the file slots (keep lesson *notes* as text). Acceptance: on `docs/foundry-review/holdout-retrieval.json`'s corpus recall@4 ≥ 0.50 and not below stock on any frozen second corpus; report with paired CI. Do not use RRF with the stock brief.
2. **Make `verify` re-execute.** For defect receipts re-run the replay (2 s) and require equal `repeated`, `steps` and `sources`; at minimum recompute `srcHash` for `plan.base`/`plan.head` and compare with `rows.sources`. For visual receipts re-capture (14 s) and compare the layout numbers within a tolerance and the save hash exactly. Acceptance: V1, V2 and V3 in `negative-controls.js` flip to "held".
3. **Bound PNG decoding.** `zlib.inflateSync(buf, {maxOutputLength: (stride+1)*h})` in `tools/qa/visual/png.js`. Acceptance: V7 peak RSS below 100 MB.
4. **Scorer.** Add claim accuracy to the primary endpoint (or a second gate that must also pass), report a task-clustered bootstrap CI, reject duplicate keys and single-base plans. Acceptance: S1, S2, S3, S4 flip.
5. **Windows.** Reject Windows reserved names in `id()`/`file()`; call `tar` with `--force-local` or use an absolute system `tar`; try `python`, `python3`, `py` in `pack`. Acceptance: the probe's reserved-name and tar checks pass.
6. **Lock.** `acquire(label, {waitMs: 3000})` in `evidence.run`, and a message that names the owner pid when held.
7. **Skills.** Turn each skill into a task procedure with its own inputs and a failing-example; keep at most one demo command per skill and label it as a demo; add `.claude/skills` entries only if native discovery is wanted. Make error messages name the argument and the fix, and print the full usage on an unknown command.
8. **Onboarding.** Declare Playwright and axe-core versions in a `tools/foundry/README` install step; say Node 22 or 24; say a shallow clone supports `brief`/`skills` only; add a `--help` per command.
9. **Evidence for lessons.** Cite the content commit or PR merge commit, not the release marker.

## 9. Not done, and why

No Freebuff or local-model trial (not available here, and the protocol requires an independent coordinator and sealed tasks). No cross-agent A/B trial (explicitly out of scope). Packaging was not run through the browser/offline gates. No screen-reader, long-career or Windows-GPU testing. The retrieval holdout is one repository and 60 cases. No spending, mobile, engine, GPU, merge or release.

## 10. Reproduce

```sh
git worktree add --detach /tmp/rv-wt 26a7ae6a3edd20a307e16b17b6e05e200f7c895a    # clean, full history
cd /tmp/rv-wt
node --test --test-concurrency=1 tests/foundry.test.js tests/toolkit-foundation.test.js tests/qa-visual-core.test.js tests/qa-package-acceptance.test.js tests/qa-secret-scan.test.js
node tools/foundry demo defect NEWID && node tools/foundry check-demo defect NEWID RECEIPT
NODE_PATH=<dir with playwright and axe-core> node tools/foundry demo visual NEWID2          # needs Chromium
node tools/foundry benchmark
node <review-branch>/docs/foundry-review/tools/holdout.js /tmp/rv-wt out.json 60
node <review-branch>/docs/foundry-review/tools/negative-controls.js /tmp/rv-wt out.json     # writes only under qa-report/
node <review-branch>/docs/foundry-review/windows/probe.js out.json                         # on Windows
```

Machine-readable results: `results.json`. Raw data: `holdout-retrieval.json`, `discovery-rerun.json`, `negative-controls.json`, `linux-reference.json`.
