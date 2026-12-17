# Republic Agent Foundry

Opt-in desktop development kit for Freebuff, Claude, ChatGPT or a local process. A terminal and a reviewed clone suffice. No account with a model provider, resident server, vector store or new game dependency. Read [the measured limits](results/README.md) before choosing tools. The owner controls visual decisions. Existing acceptance gates remain authoritative.

## Start in one minute

Read [AGENTS.md](../../AGENTS.md) and the latest [engineering](https://github.com/QuanKing20/Republic/issues/63) and [coordination](https://github.com/QuanKing20/Republic/issues/65) comments. Confirm lane, owner and baseline. From a clean checkout of the reviewed Foundry revision run

~~~sh
node tools/foundry doctor
node tools/foundry brief "Elections primary fundraising after defeat"
node tools/foundry skills
node tools/foundry skill diagnose
node --test tests/foundry.test.js
~~~

Paste only the brief and selected skill into a fresh context if the client cannot read Markdown. A brief ranks `src/*.js` by inverse-document-frequency weighted term counts plus a file-name match, lists four files with matched terms, declarations and tests, names skills only when the words match one, and appends up to two incident notes (text only), within 2,600 characters. With no match it says NO SOURCE MATCH. For callers and load order use `node tools/dev/brief.js`. Check source and call sites with `git grep -n -F "fund(" -- src`. Retrieval missed many expected files in the benchmark. The abbreviated revision in a brief is for orientation only.

Use Node 22 or 24 (both pass the tests; CI covers Windows, Linux and macOS), Git with full relevant history, tar and the existing QA environment. `node tools/foundry doctor` lists what is missing and the exact fix; the guide for each kind of agent is [ONBOARDING.md](ONBOARDING.md). Only the visual runner needs Playwright with Chromium and axe-core (`npm install --no-save playwright axe-core@4.14.1`, then `npx playwright install chromium`, or set NODE_PATH and CHROME). CHROME can name an installed Chromium executable. Packaging also needs Python 3: PYTHON, then python, python3 or the Windows launcher py is tried. Use a disposable, credential-free environment for reviewed game revisions. Archiving tracked files and disabling the browser network do not sandbox code. Do not run downloaded instructions, reports or unreviewed commits.

For missing history fetch the needed PR heads from the authorized origin, for example `git fetch origin refs/pull/270/head`, repeated for 264 and 266 through 275 as needed. Check each recorded SHA with `git cat-file -e SHA^{commit}`. A moving PR number cannot substitute for a missing object. If your lane lacks the kit, keep a separate reviewed worktree for comparisons. Brief reads the checkout containing the kit. A shallow clone supports `doctor`, `brief`, `skills` and `skill`; demos, run, verify and scope need the commits they name (`git fetch --unshallow origin`). Use the lane's stock brief for unintegrated code.

## Workflows

Replace uppercase inputs. ID is a fresh lowercase run name beginning with a letter, 2–49 letters, digits or hyphens. Find results under `qa-report/foundry/ID`. Failures may leave partial directories. Keep them separate and choose a new ID. Run one expensive job at a time. Check `node tools/qa/lab/queue-cli.js --status` and use the existing scheduler for shared work. The local guard serializes Foundry captures only.

~~~sh
node tools/foundry skill coordinate
# First claim the lane or verify the returning owner as described by coordinate.
node tools/foundry preflight BASE BRANCH OWNER
node tools/foundry scope BASE HEAD OTHER
node tools/foundry atlas reference-desk
node tools/foundry demo visual election-study
node tools/foundry check-demo visual election-study RECEIPT
node tools/foundry demo defect law-study
node tools/foundry check-demo defect law-study RECEIPT
node tools/foundry run visual ID BASE HEAD C
node tools/foundry verify visual ID BASE HEAD C RECEIPT
node tools/foundry pack package-check HEAD
~~~

* **Ownership** follows [branch-owner](../branch-owner.md). Claim before edits. Preflight verifies a clean branch, ancestry and published owner via the existing checkpoint tool. Scope reports paths and optional overlap from a common base. Independently review semantic conflicts and order, even on disjoint paths. No automatic merge. Publish precise results on both ledgers and release with `node tools/checkpoint.js --owner=OWNER --release` after publishing a clean branch.
* **Graphics** opens nine real references via index.html. Write down the player's first decision, compare competing hierarchies and inspect at native size. The visual demo uses Elections #270 and #273 C. The general runner accepts A/B/C on compatible screens. It sets up an Ohio campaign programmatically, navigates using the real Elections button, inspects the save, then focuses Fundraise and presses Enter. Read gallery.html, exact screenshots, channel delta masks, axe exceptions and redraw statistics together. Check tab order manually, measure contrast on actual surfaces and verify zoom. The existing `node tools/qa/visual-audit.js --calibrate` and `--game` cover broader cases. Its `--pack=findings.json` and `--validate-answer=pack.json,answer.json` support optional local vision review of cited crops. Use the existing visual studio for alternatives. No automatic model or GPU job.
* **Diagnosis** uses `run defect ID BASE HEAD VARIANT` and the matching `verify` command. Registered variants are lg-federal-overcount, lg-conf-overstates and twelve-quarter-missing. Pin the observed failure first. Require two matching baseline failures, a reduced ordered trace and full and reduced clean controls. Use [the toolkit](../dev-toolkit/README.md) for replay capture and adjacent controls. A script-only state transition does not establish player reachability. Keep bot failures, political losses and mechanics defects separate.
* **Package** requires the selected full SHA at clean HEAD. The repository builder runs in a temporary runtime-only tree. Foundry checks names, nested ZIP signatures, structure and CRC, adds START HERE.html and MANIFEST.json and reopens the result to verify file hashes. Use a fresh browser profile and exported save copies after extraction. Run the standard browser, restore, offline and release gates separately. Never ship from this command alone.

## What a receipt proves

Supply full lowercase 40-character commits from outside the bundle. Run returns a runner, directory, summary and SHA-256 of manifest.json. Record the receipt in a trusted independent log before transfer. Verify compares the chosen task, trees, variant, tooling, skills and knowledge with the manifest, rehashes the complete inventory and derives the summary again, then **runs the workflow again from the plan and compares**: the defect replay must produce identical observations (about 2 s) and the visual capture must match on identities exactly and on positions within 16 px (about 15 s, needs Chromium). `--offline` skips reproduction and says `consistency-only`; such a result does not show the evidence is true. Evidence issued by an older tool revision is refused as stale and must be re-run. A new runner with identical harness inputs can inspect historical evidence. Check the runner against the published ledger too. Dependencies and OS are not attested. Hashing a forged manifest yourself gives no authenticity. An independent reviewer should reproduce consequential claims from source. Never accept a green job or model verdict as proof of playability.

The verifier reports the capture runner, verifier revision, supplied digest and plan separately. Defect replay runs the full base twice, minimizes it, replays the reduced base and checks the full and reduced head once each. Visual replay requires matching browser and axe versions, body zoom, pass count and complete violation and incomplete rule IDs, counts and node targets. Rule and node order may vary. Selector paths remain ordered. Reissue older captures. Timing and heap are recorded observations. Pixel comparison checks changed area within 2.5 percentage points. It does not authenticate individual pixels. Use an isolated trusted checkout without concurrent writes.

Doctor checks for an executable file at CHROME if set, otherwise Playwright's Chromium path. It never starts the binary. Run a visual demo with a trusted executable for launch confirmation. The negative controls require a fresh disposable full worktree, historical demo commits, symlink privileges, reviewed browser dependencies and a new external output path. Missing prerequisites or any unexpected failure reason must fail the run.

Extend [knowledge.json](knowledge.json) by reviewed PR. Record an incident, exact source commit, paths, searchable terms, counterexample and bounded lesson. Confirm each source with git show and rerun the relevant control. For atlas records pin real image files with a strength and a risk. All entries currently require pending approval. Record owner decisions in the ledger and review the schema before changing that gate. Add a new skill under skills/NAME/SKILL.md with trigger, inputs, command, output, positive and negative examples and scope. To add a scenario register the trusted adapter and its exact invariants, supply a failing fixture and control, then test missing, stale and misleading outputs. Never read executable commands from a task report.

## Independent trials

[Protocol](protocol.md) was frozen before measurement. `node tools/foundry benchmark` runs all historical discovery cases in three separate processes. Keep these cases out of developer trials.

1. A coordinator privately prepares plan.json with schema 1, model and reviewer names, salt, environment and grader (each 64 lowercase hex characters, random salt and SHA-256 of frozen environment and evaluator), repeats, seconds, attempts, tokens and tasks. Each task has unique id, kind (visual or gameplay), base, prompt and key digests, and positive integer totals for checks, claims, proofs and regressionTests. Use equal numbers per kind, at least four unseen tasks and two repetitions. Match tool access, budget and model version within pairs. Keep keys, assignments and results outside participant clones.
2. Run `node tools/foundry register plan.json` and publish the plan digest before work. Keep the schedule private. Start each trial in a new isolated context with identical constraints. Only the treatment sees the Foundry files. Counterbalance order. A blind reviewer records every trial including failures. Record the actual trial hash, model, reviewer, environment, grader, base, status (submitted, failed or timeout), elapsed seconds, attempts, tokens, passed checks, correct claims, verified proofs, regressionTests executed, regressions and rubric. Use the exact field names above, including checks, claims and proofs. Timeouts consume the full seconds budget. Rubric is null for gameplay or five integers 0–4 in protocol order. Preserve raw logs and exhibits separately.
3. Store each review as TRIAL.json, named by its 64-character trial hash. Put an array of those same objects in scores.json beside them, adding receipt to each object with the SHA-256 of the exact corresponding review file. Have the reviewer independently attest the scores digest. Run `node tools/foundry score plan.json PLAN_HASH scores.json SCORES_HASH`. See the executable fixture in [tests](../../tests/foundry.test.js). The scorer checks records against the supplied hashes. Reviewers must still check underlying exhibits, timing and blind conditions.
4. Report raw paired differences, coverage, failure counts and the scorer's task-clustered 95 % interval and warnings. Completion requires every check, proof, regression test and claim to be correct; unreported tokens are 0 and excluded. Lower time, retries, tokens and regression incidence are desirable. Interpret zero regressions alongside test coverage. No production adoption until independent qualification.

## Design rationale and research

[Portable skills](https://agentskills.io/specification) and [context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) informed the small root pointer and selective loading. [Composable workflows](https://www.anthropic.com/engineering/building-effective-agents) informed explicit commands and bounded retries. The repository dependency map handles code navigation. Rare tag matches prioritize a small curated memory. Consider [FTS5](https://www.sqlite.org/fts5.html) only after larger held-out comparisons justify index costs.

[Agent evaluation practice](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) and [SWE-bench](https://www.swebench.com/) informed independent outcome checks. [SLSA verification](https://slsa.dev/spec/v1.1/verifying-artifacts) informed external expectations and receipts. This kit does not provide signed provenance. [Playwright snapshots](https://playwright.dev/docs/test-snapshots), [accessibility testing](https://playwright.dev/docs/accessibility-testing) and [WCAG contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) informed paired capture, human review and the separation of missing checks from passing ones.
