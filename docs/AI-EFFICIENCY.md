# Federalis AI efficiency on Windows

The tools are opt-in. Usage records are local to each Windows user and lane. The hosted simulation pilot is separate from the existing acceptance path. Workflow evidence is advisory and cannot authorize a merge.

## Local usage and reports

Open PowerShell in the efficiency checkout. Use `node --version` first. Node 22 is used in the hosted workflow and Node 26.14.0 was used for the Windows tool checks. Python with SQLite FTS5 is needed only for the existing knowledge adapter.

| Lane | What to record | Source |
|---|---|---|
| Claude 1 and Claude 2 | Per-request API wait, input/output/cache tokens, provider USD estimate, error events, observed retry errors and tool execution | Opt-in Claude OTLP logs. The status line displays cumulative wall time and API wait, with last-request cache fields clearly marked. |
| Work | Actual observed credits, allowance percentage or elapsed wall time | **Usage & billing → Analytics** in ChatGPT Desktop. Record disjoint credits periods, or record separate allowance snapshots. Personal Analytics availability depends on the account. The documented API usage export covers API usage, and no supported personal Work usage API or personal Work usage export was verified. |
| Freebuff | Observed dashboard token counts, execution duration and errors where available | Account dashboard and CLI diagnostics. Installed CLI help exposes login, doctor and interactive entry points. Enter numeric observations explicitly. |
| Ollama | Wall, backend, load, prompt evaluation, generation time and reported tokens | Loopback API response fields. `--record` opts in to saving the benchmark's numeric measurements. |

```powershell
node tools/efficiency/usage.js report work
node tools/efficiency/usage.js report freebuff
node tools/efficiency/usage.js report claude1
node tools/efficiency/usage.js report claude2
node tools/efficiency/usage.js report local
node tools/efficiency/usage.js test local tests/efficiency-privacy.test.js
```

For a real dashboard observation, replace the interactive entry below with the number displayed by that provider. Use **one** field per distinct kind of observation when the time windows differ. The test command records runtime and error status while showing standard test output in the current terminal.

```powershell
$actualCredits = [double](Read-Host 'Enter credits actually used in one disjoint Work period')
@{billing='subscription'; credits=$actualCredits} | ConvertTo-Json -Compress | node tools/efficiency/usage.js manual work
$actualFreebuffTokens = [long](Read-Host 'Enter the actual total tokens for one disjoint Freebuff period')
@{billing='free'; totalTokens=$actualFreebuffTokens} | ConvertTo-Json -Compress | node tools/efficiency/usage.js manual freebuff
```

Local records are under `%LOCALAPPDATA%\Federalis\Efficiency\usage-v1\<lane>`. Each observation carries a UTC day, provider, source and billing class. Only allowlisted finite numeric metrics are accepted. The writer stores no prompts, transcripts, paths, names, session IDs, request IDs or free-form strings. The report groups by source and billing class with counts and ranges and keeps missing metrics absent. Percentage observations are not added. A Claude USD figure is a list-price estimate. Use `billedApiUsd` only for actual `api` billing. Manual credits are in provider credits. Inference, wall, API wait, tools and tests can overlap. Claude API wait includes transport and queue time. Ollama reports generation and prompt evaluation separately. A retry count is an observed failed attempt beyond attempt one and gives a lower bound. When all parts are reported, Claude total tokens include uncached input, output, reads and writes.

Thirty UTC calendar days are retained, including the current day. The loopback receiver sweeps hourly while running. The CLI prunes on use, and `node tools/efficiency/usage.js prune work` explicitly sweeps a lane. When nothing runs, pruning resumes on next use. Each record is written in a separate file. Exact OTLP payload replay is suppressed in the receiver's bounded in-memory cache, so a restart can count an exported event again. Manual imports require distinct non-overlapping periods.

Sources: [Claude monitoring](https://code.claude.com/docs/en/monitoring-usage), [Claude statusline fields](https://code.claude.com/docs/en/statusline), [Work Personal Analytics](https://help.openai.com/en/articles/20001478-reviewing-work-and-codex-usage-and-using-personal-analytics-in-chatgpt-desktop), [API Usage export](https://help.openai.com/en/articles/20001072-exporting-monthly-usage-details-from-the-api-usage-dashboard), [Freebuff CLI](https://docs.freebuff.page/cli/), [Freebuff dashboard command](https://github.com/CodebuffAI/freebuff/blob/main/cli/src/commands/command-registry.ts), [Ollama generate](https://docs.ollama.com/api/generate).

### Claude Code opt-in for the next new session

Wait for the current lane to reach its own safe checkpoint. Use a fresh PowerShell window for the receiver and a second fresh PowerShell window for the new Claude session. This version uses Claude Code's documented HTTP/JSON OpenTelemetry logs export. The local HTTP endpoint discards raw content and resource attributes before writing. Keep the port local. Choose `unknown` if the billing mode is uncertain.

```powershell
Set-Location 'C:\Users\dquan\.codex\worktrees\federalis-ai-efficiency\Federalis'
node tools/efficiency/usage.js serve claude1 4318 subscription
```

Use lane `claude2` and port `4319` for a separate session. Run the following from the same checkout in the second window, substituting the matching port. The settings file is per launch. Keep existing provider settings and hooks under review with `/status` and `/hooks`. The telemetry receiver has no exporter to a third party.

```powershell
Set-Location 'C:\Users\dquan\.codex\worktrees\federalis-ai-efficiency\Federalis'
$repo = (Get-Location).Path
$lane = 'claude1'
$port = 4318
$env:CLAUDE_CODE_ENABLE_TELEMETRY='1'
$env:OTEL_LOGS_EXPORTER='otlp'
$env:OTEL_METRICS_EXPORTER='none'
$env:OTEL_TRACES_EXPORTER='none'
$env:OTEL_EXPORTER_OTLP_LOGS_PROTOCOL='http/json'
$env:OTEL_EXPORTER_OTLP_LOGS_ENDPOINT="http://127.0.0.1:$port/v1/logs"
$env:OTEL_LOG_USER_PROMPTS='0'
$env:OTEL_LOG_ASSISTANT_RESPONSES='0'
$env:OTEL_LOG_TOOL_DETAILS='0'
$env:OTEL_LOG_TOOL_CONTENT='0'
$env:OTEL_LOG_RAW_API_BODIES='0'
$env:OTEL_EXPORTER_OTLP_HEADERS=''
$env:OTEL_EXPORTER_OTLP_LOGS_HEADERS=''
$settings = Join-Path $env:TEMP ("Federalis Claude $lane " + [Guid]::NewGuid() + '.json')
$script = Join-Path $repo 'tools/efficiency/usage.js'
$body = @{statusLine=@{type='command';command=('node "{0}" statusline' -f ($script -replace '\\','/'))}} | ConvertTo-Json
[IO.File]::WriteAllText($settings,$body)
claude --settings $settings
```

Run the first smoke during normal authorized work and confirm numeric events with `node tools/efficiency/usage.js report claude1` after the export interval. Close the fresh shell to leave its temporary environment. The current install was checked with `claude --version`. An actual provider prompt was deferred to avoid consuming a new session or interfering with either Claude lane. The local receiver is exercised with a synthetic documented OTLP envelope.

## Compact evidence and raw logs

Supply a UTF-8 text log already captured by Node or GitHub, a new directory outside Git, the producing commit and tree, and the original process exit code. Keep the raw file private if the source captured terminal output with sensitive data.

```powershell
$sha = git rev-parse HEAD
$tree = git rev-parse 'HEAD^{tree}'
$inputLog = Join-Path $env:TEMP 'federalis-test-raw.log'
$artifact = Join-Path $env:TEMP ('Federalis compact ' + [Guid]::NewGuid())
node --test tests/efficiency-privacy.test.js 2>&1 | Out-File -Encoding utf8 $inputLog
$code = $LASTEXITCODE
node tools/efficiency/compact-log.js $inputLog $artifact $sha $tree $code
```

`raw.log` preserves bytes with a SHA-256, byte count and line count. `compact.json` includes matched categories, test totals, selected error classes and exact raw line references. It reports unclassified lines and recognized lines beyond the display limit. Look up arbitrary failure text at its original line. Pass `--report` for a QA `report.json`. This retains `raw.json`, verifies report commit and findings count, and indexes each finding by severity and original array position. Invalid UTF-8 fails safely after the input has been retained.

## Coordination, retrieval and routing

The scoped context command uses the existing independently reviewed startup pilot and knowledge index. Run it on demand by lane and subject. The registry may lag the public ledgers. At the pilot read, revision 67 still listed INT-145 as blocked even though #145 had merged to staging. Verify exact live PR and job evidence before acting.

```powershell
$coord = 'C:\Users\dquan\.codex\worktrees\federalis-efficiency-context\Federalis'
$kb = 'C:\Users\dquan\.codex\worktrees\federalis-efficiency-knowledge\Federalis'
$db = Join-Path $env:LOCALAPPDATA 'Federalis\Efficiency\knowledge.sqlite3'
python "$kb/tools/qa/federalis-knowledge.py" --repo (Get-Location).Path --db $db refresh ("--ref=" + (git rev-parse HEAD)) --code
node tools/efficiency/context.js work ci $coord $kb $db lexical
```

The checkout pins are [startup pilot](https://github.com/QuanKing20/Federalis/commit/9bb788076d54ab42b732fc5fe80cfa8e4575abec) and [knowledge index](https://github.com/QuanKing20/Federalis/pull/109). Use `claude1`, `claude2`, `work`, or `freebuff` and `ci`, `simulation`, `desktop`, or `retrieval`. The adapter uses per-lane caches and caps the returned brief. It uses the registry only for a read. Keep the optional hook in its temporary pilot until a new Claude session can exercise it safely. Follow the [pilot runbook](https://github.com/QuanKing20/Federalis/blob/9bb788076d54ab42b732fc5fe80cfa8e4575abec/docs/COORDINATION-SESSION-PILOT.md), using a fresh root outside Git and an explicit lane binding. Hook lifecycle observations are advisory. A finished turn carries no authority to change registry or acceptance state.

| Work | Route |
|---|---|
| Exact checks, test counts, case inventory, evidence, formatting | Git, deterministic tooling and existing repository selectors. Start with `rg -n 'symbol' src tests tools` and follow definition and call sites. |
| Local code navigation | Use existing editor language intelligence when installed. Claude Code official code-intelligence plugins need a locally available language server and work in terminal sessions. Verify install and scope in the new session. No TypeScript language-server executable was found on PATH for this checkout. |
| Bounded localization, screenshot reading, schema extraction | Local model only when its matched workload passes answer checks. Check against the source before writing a production change. |
| Cross-system design, saves, evidence policy, obscure bugs, or uncertain findings | The assigned reasoning-capable developer lane and an independent reviewer. Retain the required depth of research, tests and proof. |
| Art generation and curation | Reuse approved inputs and the existing ComfyUI/Kaggle pipeline. Query the existing local queue before using GPU inference. Kaggle capacity and accepted job states require live verification. No submissions are part of the efficiency benchmark. |

Lexical and symbol lookup are the default. Use the verified existing embedding cache via `semantic` only after a holdout demonstrates a useful recall gain on your scoped corpus. Changes to embedding model, corpus or query policy invalidate matching cached entries in the existing adapter. [Claude code intelligence](https://code.claude.com/docs/en/plugins/code-intelligence) · [ComfyUI queue and history API](https://docs.comfy.org/development/comfyui-server/comms_routes) · [Federalis Kaggle pilot](https://github.com/QuanKing20/Federalis/pull/120) · [Kaggle CLI](https://github.com/Kaggle/kaggle-api)

On the Windows code-inclusive eight-question holdout (2,017 committed passages), lexical retrieval hit 3/8 at rank six (MRR 0.192). The full-corpus EmbeddingGemma run returned HTTP 400, and the larger installed EmbeddingGemma variant returned HTTP 413. Neither produced a complete ranking. The scoped command keeps lexical retrieval as its default and returns it with an explicit error if an optional semantic supplement cannot run. The tiny three-for-three retrieval probe below does not establish a full-repository gain.

## Repeatable Ollama comparison

Use an idle GPU and the existing model tags. The script queries `/api/tags`, uses loopback only, and exits early if an Ollama model is loaded. It never pulls a model. Run one benchmark at a time. A 4,096-token context and fixed seed are used for short structured fixtures. Reasoning settings for production remain workload-specific.

```powershell
$ollama = "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe"
& $ollama list
& $ollama ps
node tools/efficiency/ollama.js 3
```

Append `--record` to opt in to numeric local telemetry. The benchmark report does not save model answers, prompts or screenshot bytes. Counts, timing and model digests are in [the measured Windows results](research/ai-efficiency-ollama-windows.json). Sampled VRAM is whole-GPU use, and the Ollama working set is reported separately by `/api/ps`. The matrix used three structured text tasks, one tracked Federalis desktop screenshot, and a three-item retrieval ranking probe for EmbeddingGemma. Each result was scored against fixed expected fields. Vision results are three repeats of the same screenshot.

| Installed model | Valid schema | Correct | Median wall ms | Max wall ms | Peak sampled MiB |
|---|---:|---:|---:|---:|---:|
| Qwen3-VL 8B | 12/12 | 12/12 | 678 | 11,917 | 7,597 |
| Qwen3.5 9B | 12/12 | 9/12 | 695 | 10,778 | 7,602 |
| MiMo 9B | 12/12 | 6/12 | 474 | 10,329 | 7,593 |
| EmbeddingGemma | 3/3 | 3/3 | 1,137 | 24,989 | 2,194 |

Ollama 0.40.21, RTX 5070 Laptop GPU (8,151 MiB), Windows. The largest times include cold starts. This small sample supports Qwen3-VL as a pilot for these specific bounded tasks and EmbeddingGemma for retrieval experiments. Measure additional held-out tasks, independently score answers, report cold and warm samples separately, use the same source revision/digests and fixtures, and record failures and missing values. Work/Claude subscription savings need actual paired usage measurements and equivalent quality. None have been measured. [Structured outputs](https://docs.ollama.com/capabilities/structured-outputs) · [Ollama running models](https://docs.ollama.com/api/ps) · [Ollama embed](https://docs.ollama.com/api/embed)

## Hosted simulation benchmark

The [baseline job](https://github.com/QuanKing20/Federalis/actions/runs/47939733169/job/147049776972) took **72m52s**, including runner setup and artifacts. The baseline reports 4,243s for careers/scenarios, 23.1s for fuzz/soak, 83.1s for properties and 1.5s for static checks, with 104 careers, 4,160 quarters and five other cases. The job checked out combined commit `cd9729c66fa3351b4e60458741bea70470156bed`, tree `e1eb4e59fd7aea50be9ce917b4231d0c215f1b12`, game hash `934a8fee9abe512e`, Node 22.23.5. The pilot uses the same Node version, fixed property seed, full runner plan and acceptance severity. [Hosted pilot](https://github.com/QuanKing20/Federalis/actions/runs/47965610028).

[Claude 2's #150](https://github.com/QuanKing20/Federalis/pull/150) was inspected at `d637c127611b458f7947044396f7bde56f77a1f4`; its regression test sharding report covers 1,338 cases with digest `e41e83df72b86940` for 1/2/4/8 shards at 541/302/182/115s on its four-core environment. Those timings are for Node regression tests. The simulation pilot reuses the integration gate's canonical QA plan and result store. It assigns longest expected cases first, using observed planner timings for the initial estimate. A later timing profile can provide measurements for every case without changing membership. Assembly verifies the exact commit, tree, Node version, run attempt, property seed, plan, result hashes and case coverage, then executes static, fuzz/soak, properties and rewind checks. The existing integrated acceptance triggers use the four-runner path by default. The `integrated-simulation` check requires the selected path to succeed and the other path to be skipped. Dispatch `mode=integrated` to run the original single-runner command, or set the repository Actions variable `FEDERALIS_SEQUENTIAL_QA` to `true` before starting a new workflow run to select it for integrated pull-request and push checks. A failed parallel check stays failed.

The four-shard pilot finished in **22m41s** from first shard start through assembly, **50m11s shorter** than the 72m52s baseline. The five pilot jobs used **67m19s** total runner time. All 109 artifacts were checked for unique case keys, exact proof and SHA-256. The comparison found identical coverage, findings, replay checks, career metrics and funnel after excluding the measured `plan.trialMs` field. The baseline used an Intel Xeon and the pilot assembly used an AMD EPYC, so this is one standard-runner observation. It does not isolate hardware from the effect of sharding. [Assembly job](https://github.com/QuanKing20/Federalis/actions/runs/47965610028/job/147148117396) · [Machine-readable comparison](research/ai-efficiency-simulation.json).

The cold schedule had 2,175–3,626 case-seconds per runner. An offline replay on the same measured case weights assigned 2,820–2,850 case-seconds per runner without changing the case digest. This is a projected balance of assigned work. The hosted pilot used its original schedule. To evaluate a calibrated schedule later, use the pilot's `distributed-proof.json` as `--timings` in both preparation and assembly. It carries all 109 measured case weights. Keep raw reports and run another experiment only when the new schedule or environment warrants it.

Choose the `distributed` mode in the existing `qa.yml` only for an isolated benchmark. Verify repository visibility and zero-cost standard runner eligibility. Read branch/commit and active QA state first, dispatch once, then monitor that run. Keep the exact branch SHA fixed until artifacts are collected. A full retry needs all four shards under one attempt. Inspect failing shard logs for worker details. Recent GitHub retention rules apply to the artifacts. [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage)

```powershell
gh run list -R QuanKing20/Federalis -w qa.yml -b codex/ai-efficiency --limit 10
gh run view 47965610028 -R QuanKing20/Federalis --json status,conclusion,jobs,url
```

Compare baseline and pilot artifacts using `node tools/efficiency/compare-simulation.js BASE_REPORT PILOT_REPORT PROOF_JSON WALL_SECONDS` after verifying the runner timestamps, proof tree and linked artifacts directly. Wall time is earliest case-job start through assembly completion. Record total runner time and queue effects separately.

## Event reporting rollout

`workflow-evidence.yml` listens to named workflow completions and uses a default-branch checkout. It reads GitHub run and job metadata with actions and contents read permissions. It compares the current workflow stream with the prior run or attempt. A state transition produces a summary with exact SHA, attempt, raw job pointers and failing step names. Replays or unchanged prior results need no external comment, and the workflow holds no issue, check or content write scope. It never checks out PR code or reads PR-controlled artifacts in the reporting job. PR execution remains in separate workflows.

Both existing hourly automations were live when inspected, **Federalis Development Sprint** and **Federalis Diagnostics Review**. Keep both schedules while the reporter is in review. After independent review and default-branch adoption, observe one exact success, failure then recovery, a repeated identical result and an attempt rerun. Confirm summaries and read-only permissions. The Development Sprint also handles judgment and implementation, and Diagnostics Review handles stale or absent scheduled work and local publishing. Those functions require their own verified coverage before any scope reduction. Use a separate explicit approval to update an existing automation. [GitHub workflow completion and security](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run)
