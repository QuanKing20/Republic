# Hosted and supplemental checks

Draft #226 head e052fe5b205f063eb8b0835c35fd507f0528c876. All four applicable workflows passed. Verified checkout IDs in the job logs. GitHub's temporary PR checkout 72c689e3427d93b044a2b021ad93d58ddbac14b5 and the head have identical tree 41f4d401c16420976072e92415971691151f80ae. The PR remains open and unmerged.

| Job | Observation |
|---|---|
| [Windows](https://github.com/QuanKing20/Republic/actions/runs/49161529574/job/151231334270) | Head. All 55 wheels, pip check, CUDA build 13.0, 9 launcher and controller tests, synthetic LoRA, WebP, DINOv3 and SDXL CPU inference passed. [Parsed measurements](windows.json) |
| [Repository audit](https://github.com/QuanKing20/Republic/actions/runs/49161529555/job/151231334496) | Head. Audit classifier, inventory and packaging passed |
| [Quick QA](https://github.com/QuanKing20/Republic/actions/runs/49161529576/job/151231423377) | Temporary PR checkout. 11 cases including eight scripted careers, 341.8 seconds. Two low copy findings inherited from parent in legview.js lines 98 and 107, Colour and centre. Recommend American spelling in the interface lane |
| [Regression 1](https://github.com/QuanKing20/Republic/actions/runs/49161529528/job/151231455171) | Temporary PR checkout. 778 passed, 1 skipped because Playwright was absent |
| [Regression 2](https://github.com/QuanKing20/Republic/actions/runs/49161529528/job/151231454969) | Same tree. 235 passed |
| [Regression 3](https://github.com/QuanKing20/Republic/actions/runs/49161529528/job/151231454770) | Same tree. 241 passed |
| [Regression 4](https://github.com/QuanKing20/Republic/actions/runs/49161529528/job/151231455130) | Same tree. 174 passed |
| [Aggregate](https://github.com/QuanKing20/Republic/actions/runs/49161529528/job/151233149802) | Passed. 1,428 passed, 0 failed, 1 skipped |

The five skipped workflows were installed-stack-verification, deep-graphics, legislative-comparison, exhaustive-system-audit and alpha-endurance. No new CodeQL result. The repository audit is a packaging and inventory check. The QA job used --no-gpu-check. No hosted result establishes physical laptop readiness.

The [supplemental browser test](browser.txt) used an initially clean head, Node 24.24.0, Playwright 1.62.1 and Chromium 158.0.8127.0 supplied by @sparticuz/chromium 158.0.1 in a temporary directory because the Playwright browser download was unavailable. Both checks passed including five real Save and Load panel cycles. [Final panel screenshot](save-check.png). The existing tool writes its PNG even when write:false suppresses the JSON. Restored the tracked image and kept the generated PNG in this separate evidence branch. Recommend gating both writes in a future QA tooling change.

Local node tools/package.js produced 588 entries. ZIP integrity passed and no Python scripts, pyc, PowerShell, wheels, safetensors or tools/gpu entries were present. Observed game archive SHA-256 b1e66105f8ef245dff5c7e9e9638abc0df822ff228e5855bdf483bb61c360abd. No distribution published. The separate qualification ZIP contained 208 files, all byte-equal to head, and passed extraction and CRC checks.
