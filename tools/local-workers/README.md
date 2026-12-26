# Republic local workers

Extract all files to a folder. Start Install.cmd once under your normal Windows account. The installer requires Node 22 or newer, Git for Windows, GitHub CLI already authenticated as QuanKing20 with repository read and issue write access, Chrome or Edge, and npm connectivity for playwright-core 1.57.0. It does not download browsers or models. If the preflight fails, check the displayed reason. Use Status.cmd to inspect progress. Pause.cmd, Resume.cmd and Remove.cmd control scheduling. Remove keeps the reports. To clear private local data after removing the task, remove only %LOCALAPPDATA%\RepublicWorkers.

The installer copies its files to that directory, checks a disposable browser profile and registers Republic Desktop Workers under the current user at sign-in and every 15 minutes. First run requested immediately. The user must be signed in and the computer awake and online. It can run on battery. Delay, sleep and transient connection errors are handled at the next scheduled run. A cycle runs both roles sequentially. Overlap is prevented by Task Scheduler and a lock that expires after 35 minutes. No admin rights, stored passwords, server listening on the LAN, or paid inference required. Existing GitHub access and organization limits still apply.

## Work

On each cycle, the development worker reads #856 and prioritizes requests addressed to localdev. Otherwise it considers the 15 most recently updated open PRs from #860 onward on same-repository chatgpt/, claude/ or freebuff/ branches by QuanKing20. Up to one new preview per cycle. Git downloads into an isolated worker checkout. It never runs code from the PR on the host. GitHub comments cannot specify commands or URLs. The worker proposes replacement launcher and inventory files inside worker-data/reports/<PR>-<SHA>/ when source files and assets exist. Review them before applying. An optional local Ollama qwen3.5:9b or qwen3-vl:8b-instruct can suggest source corrections from limited PR diffs. Suggestions stay local in review.txt. No inference output is executed or committed.

Local QA rechecks the pinned PR, scans the original and proposed inventory, classic JS syntax, declared scenes and HTML/CSS dependencies. It checks bytes over an isolated loopback server and loads the menu in a temporary sandboxed browser at two window sizes. Screenshots and two diagnostic timings are stored locally. The server does not run the PR launcher, simulate a full career, certify performance or substitute for independent release testing. It reports evidence in #63, sends replies in #856, and requests ChatGPT triage for defects. A completed review can still flag issues in the original. Never assume a posted result is integrated.

## Requests

Example format for a GitHub comment in #856 (replace the key and exact revision):
    R1 buff1 localdev case-001 REQUEST CHECK #861 7f28a67847c8755d691aa2389e3780aa2b645a35

Use localqa for direct QA. Existing role labels are self-reported. Use a fresh key if a job is BLOCKED or the revision changes. An interrupted ACK is resumed. Old helper versions may ignore the new roles. Active sessions should read native #856 comments. Closed Freebuff sessions are not started. Claude stays paused. No merge authority is granted.

## From a source checkout

The CMD controls are at the root of the distribution ZIP. Alternatively run scripts/windows/RepublicWorkers.ps1 with -Mode Install, Status, Pause, Resume, Remove or Check. Check only constructs the task definition. Run node candidate-qa/local-workers.cjs for local fixture tests. Add --browser --preview for a browser and the checkout's desktop-preview. GitHub Windows validation uses Check and disposable browser tests. No automatic renewal or update of installed worker code. Install the next reviewed package to upgrade.
