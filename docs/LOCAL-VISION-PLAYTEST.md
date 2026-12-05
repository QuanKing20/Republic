# Local vision playtester — experimental, zero API credits

The pilot uses the local Ollama API at 127.0.0.1:11434 with an explicitly selected installed Qwen3-VL instruct model, and Playwright in a separate Chromium context. It does not use Codex, hosted AI, MCP or API keys. The script serves only the game index/src/assets on a random loopback port. The model receives a screenshot, current visible controls and recent action results and chooses one validated browser action per step. No shell, arbitrary code evaluation or game state injection is offered to the model. The browser is restricted to the game origin; no personal profile. Reports and traces stay local by default. Model observations are hypotheses, not verified defects or gameplay success.

## Run on Windows, after the active portrait generation finishes

Install Ollama from https://ollama.com/download/windows and open it. No paid account or cloud model is required. In a fresh PowerShell 5.1 window:

```powershell
ollama pull qwen3-vl:4b-instruct
$repo = "$HOME\Projects\Republic"
$pilot = "$HOME\Projects\Republic-LocalQA"
git -C $repo fetch origin chatgpt/local-vision-playtester
if ($LASTEXITCODE -ne 0) { throw "Fetch failed." }
if (!(Test-Path $pilot)) {
    git -C $repo worktree add --detach $pilot FETCH_HEAD
    if ($LASTEXITCODE -ne 0) { throw "Worktree creation failed." }
}
Set-Location $pilot
node tools/qa/local-vision-playtest.js --self-test
if ($LASTEXITCODE -ne 0) { throw "Self-test failed." }
npm.cmd install --no-save --no-package-lock playwright
if ($LASTEXITCODE -ne 0) { throw "Playwright installation failed." }
npx.cmd playwright install chromium
if ($LASTEXITCODE -ne 0) { throw "Chromium installation failed." }
node tools/qa/local-vision-playtest.js --steps=30
```

Use a new folder if the existing one is not the intended worktree; do not reset or delete work. Run with Node 22 (existing QA requirement). The console prints the evidence directory. It contains screenshots, numbered interface snapshots, report.json and a Playwright trace.zip. Inspect traces with npx.cmd playwright show-trace "<path-to-trace.zip>". Stop using Ctrl+C; abrupt stops may leave trace unfinished but the incrementally written report remains. No automatic publication of raw traces to the public repo. Review for private data before sharing, or share a sanitized summary. Do not modify the active artwork environment.

4B instruct is the initial memory-conservative pilot, not a claim that it is the best model. After it works, compare 8B instruct (ollama pull qwen3-vl:8b-instruct; node tools/qa/local-vision-playtest.js --model=qwen3-vl:8b-instruct --steps=30). Model disk sizes do not equal peak VRAM; inspect ollama ps, inference latency and real successful interactions. Avoid running inference on the same GPU as diffusion. No temperature override or new cooling pauses.

## Verification and next milestones

Exact committed source compiled and passed 10 isolated checks of arguments/actions and rejected paths with mocked Node imports. Actual Windows, Ollama, browser behavior, task completion rate and visual usefulness remain unverified. The built-in --self-test exercises the Node versions of these checks; this is not full integration coverage. If successful, add robust repeated-state/loop recovery, bounded context and screenshot selection, task coverage, reproducible evidence publishing after review and compare against the existing scripted QA. Keep normal regression/engine tests in existing GitHub infrastructure. No new paid dependencies, automatic merges, changes to game source or claims of unlimited GPT/Claude service access.

## Background operation (preferred)

Stop the old foreground pilot with Ctrl+C in its own terminal before upgrading. If the existing portrait job is active, let it finish before using GPU inference. No new installations are required if the original setup succeeded.

```powershell
Set-Location "$HOME\Projects\Republic-LocalQA"
git fetch origin chatgpt/local-vision-playtester
if ($LASTEXITCODE -ne 0) { throw "Fetch failed" }
git merge --ff-only FETCH_HEAD
if ($LASTEXITCODE -ne 0) { throw "Update failed; preserve local changes" }
node tools/qa/local-vision-playtest.js --self-test
if ($LASTEXITCODE -ne 0) { throw "Self-test failed" }
node tools/qa/local-vision-background.js start --steps=100
```

The browser is headless by default. The detached process can continue while the terminal closes, provided Windows is running, Ollama remains available and the machine does not sleep. It is a bounded job, not a permanent service or ChatGPT remote access. Monitor with `node tools/qa/local-vision-background.js status`; request a graceful stop with `node tools/qa/local-vision-background.js stop`. Logs, reports, screenshots and trace stay in LOCALAPPDATA/Republic/local-qa/run-*; no upload. Status includes actual completed actions and inference heartbeats every ten seconds. If local inference fails twice, the worker fails explicitly. If four browser actions fail consecutively, it stops rather than looping indefinitely. No automatic hardware temperature limits.

CI smoke test uses a mock Ollama server but a real headless browser and real worker process; it does not prove actual model intelligence or Windows GPU performance. Use actual local status evidence to diagnose remaining failures. No claim of error-free operation.

## Optional GitHub diagnostic reporting

Republic is public: enable only if comfortable publishing the **allowlisted** diagnostic snapshot. No screenshots, raw logs, model output, prompt text, names, saves, local paths, or credentials are sent. The publisher uses existing Git credentials, a temporary isolated Git repository and a fixed destination, refs/heads/qa-local-reports, without force pushing or modifying game branches. It publishes after the first action, roughly every 90 seconds at action boundaries, and when the run ends. Git errors leave evidence local. The report is latest.json; historical snapshots remain in Git history. To publish a completed old run once, run node tools/qa/local-vision-background.js publish. To enable reporting on a new run, use node tools/qa/local-vision-background.js start --steps=200 --publish. Omit --publish for private local-only runs. Stop as usual. ChatGPT can retrieve the report when asked; this is not direct screen access or a continuously connected conversation. Actual Git credential handling and remote push must be verified on the owner's machine.

## Coverage experiment (opt-in)

After this experiment is integrated, use the same isolated worktree and installed 4B model. Start the baseline with `node tools/qa/local-vision-background.js start --steps=200 --strategy=career --publish` and, only after it ends, the experiment with `node tools/qa/local-vision-background.js start --steps=200 --strategy=coverage --publish`. The default remains career. Both use guided seed 314; do not run together. Repeat each strategy at least three times if practical. Compare action count, distinct attempted handlers, handlers with observed state changes, dominant-family share, career quarter/office, errors and median inference latency. No assertion of improved live-model coverage until these experiments run. Coverage mode changes prompt ordering and supplies action-family counts; it does not override legal choices, bypass normal controls or prove that an observed UI change is a successful political outcome. The planner advisor in Claude's QA branch is complementary and should be evaluated separately before integration. Research reference: https://graphwalker.github.io/graphwalker-rs/ (model-based edge coverage) and https://ollama.com/blog/structured-outputs (schema-constrained local inference). No new dependency or API credits.
