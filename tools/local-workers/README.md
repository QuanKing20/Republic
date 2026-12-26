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

Run scripts/windows/Install.cmd or Install.cmd in the extracted ZIP. All controls use Node directly and the Windows Task Scheduler. No PowerShell scripts or policy changes are required. Install.cmd --check tests a temporary paused task and browser in a disposable directory without starting production workers. It requires desktop-preview in the checkout. Do not pass --check for normal installation.

## V3 career proposals and review routing

V3 reads V3QA keys so a v2 check cannot mask a new proposal. On a compatible desktop preview with clean hashes (missing inventory entries can be supplied from existing scene assets) the developer writes a state shortlist with fractional lean labels and keyboard focus. QA independently reconstructs that edit and protects full campaign platforms on a background change, with explicit selected chip states. These are two bounded, repeatable source edits. They do not provide general AI programming. Missing or ambiguous anchors stop the edit. No source is installed in the game and no branch is pushed automatically.

The developer output lives in worker-data/reports/PR-SHA/developer. The candidate subfolder holds combined replacements plus Chromium screenshots. Only changed files are present. QA serves the changes over the original isolated snapshot, verifies inventory hashes and dependencies, and plays through a disposable career setup to the dossier at 1440x900 and 1280x720. Failed candidates stay local and are reported as blocked. No save migration or production release is performed.

A successful proposal requests independent state review from buff1 and platform review from buff2 on #856. Each pair of changed source hashes is requested once. Status.cmd prints the latest recorded reply states. Either Freebuff can send either role a CHECK request using the existing protocol. A running reader is required on their side. Workers cannot start an external Freebuff session. Prior replies are recorded even when no new work is available.

To reproduce from the relevant worker revision and the original preview in a separate folder, run node tools/local-workers/studio.cjs PATH_TO_DESKTOP_PREVIEW NEW_OUTPUT_FOLDER. Compare the new inventory SHA256 with the #63 receipt. The test node candidate-qa/studio.cjs expects a compatible pre-change preview in the current directory and Playwright Core with Chrome or Edge. GitHub communication in this test is simulated.

## V4 measured layout proposals

Install.cmd upgrades V3 in place. The existing fifteen-minute task, older V3QA keys and reports are retained. A new matching preview or a fresh exact CHECK request starts testing. Existing completed requests do not repeat just because the installer changed. Older V3 installations can continue the career review routine. OpenCode is recognized by the V4 inbox, with the same strict CHECK format. No application launch, remote shell or automatic update is added.

On a clean compatible preview each worker separately opens the 15 desktop game routes through the navigation rail at 1440×900 and 1280×720. It checks one active navigation item, the real route, page overflow and text-bearing buttons with over two pixels of internal overflow. It saves evidence under worker-data/reports/PR-SHA/dev-layout or layout. An issue can generate up to ten route-specific CSS wrapping proposals from validated selectors. The worker reconstructs the inventory and launcher pin in memory and repeats all 30 views. Only a measurable reduction with stable control counts, no new clipping observations, correct routes and no page overflow is retained under trial-* for review. Inspect sweep.json for the current attempt. Prior output directories are evidence only. Positional selectors can be fragile when the DOM changes. No CSS is copied into the game automatically.

When the source has overflow, a scan fails or the workers disagree, the check stays BLOCKED and requests triage even if the candidate improved. Human visual review still matters. The scan is limited to the sampled screens, sizes and UI state. It cannot detect every form of overlap, label quality or portrait problem. Temporary browser saves are separate from the player's data. The extra scans use more CPU and time. Pause.cmd stops later cycles, Resume.cmd resumes them.

For offline replay with the installed browser and a compatible preverified build, use node candidate-qa/sweep-cycle.cjs PATH_TO_PREVIEW NEW_REPORT_DIRECTORY EXPECTED_CLIPPED_COUNT. It uses a simulated team inbox. The read-only node tools/republic-review.cjs command checks live V3 review evidence with GitHub CLI.
