# AI efficiency and continuity

Purpose: keep Republic moving at professional quality without requiring more paid Claude credits. This is an operating method, not a claim of unlimited free model inference.

## Identify the actual limit first

In Claude Code run `/usage` (account allowance), `/context` (conversation context), and `/doctor` (configuration/resource diagnostic). For API-key billing use `/cost`. Check the exact error. Two Claude sessions on the same subscription share its allowance. A context reset does not reset usage. Do not delete sessions, cached models, git objects or assets to solve an account limit.

On Windows the read-only commands below show local drive space, repository object storage, and local model inventory:
```powershell
Get-PSDrive -PSProvider FileSystem | Select-Object Name,@{n='FreeGB';e={[math]::Round($_.Free/1GB,1)}},@{n='UsedGB';e={[math]::Round($_.Used/1GB,1)}}
git -C "$HOME\Projects\Republic" count-objects -vH
git -C "$HOME\Projects\Republic" worktree list
if (Get-Command ollama -ErrorAction SilentlyContinue) { ollama list; ollama ps }
```
Preserve source, approved art, saved games, existing Python environments and resumable render caches. Measure folder sizes before any cleanup; do not run git clean -xfd, remove .git, or prune model caches indiscriminately.

## Agent handoff

At a safe task boundary, record a concise issue/PR comment or branch-specific checkpoint in GitHub:
- Assigned issue and goal; branch and exact commit.
- Implemented changes and remaining steps (with exact files/symbols).
- Tests actually executed, evidence URL, failed cases and reproduction commands.
- Current blocker, next action, merge/hold decision.
- Uncommitted changes explicitly disclosed. No credentials, personal logs or unrelated local data.

Then start a fresh Claude session for a new task (/clear after checkpoint) or /compact for ongoing work. Read CLAUDE.md, docs/OWNER-DIRECTIVE.md and the specific issue/checkpoint; retrieve only relevant portions of historical reports. Do not repeat full repo scans, upload raw art or logs, or make both agents independently implement the same change. Use Sonnet by default; stronger model only for bounded hard decisions; small models for mechanical tasks. No mandatory model changes mid-edit. Record handoffs per branch, not a shared mutable scratch file.

## Execution allocation
- Claude 1: substantive gameplay and interface implementation.
- Claude 2: QA engineering, not paid repetitive test execution; use GitHub Actions and the local deterministic QA lab.
- ChatGPT: independent review, design, artwork integration, orchestration. Use existing included Codex access for a separate bounded coding task if available; never add an API key or pay for credits by default.
- Local AI: read-only log triage, screenshot review, reproducible exploration and bounded mechanical tasks; benchmark correctness and time before granting edit duties. The owner's 8 GB VRAM is a constraint; do not assume large full-context coding models fit. Never run heavy local vision and portrait generation together unless measured safe.
- GitHub standard public runners: regression, simulation, browser screenshots, provenance and artifacts. Use the existing full-qa PR mechanism when available; otherwise use existing workflow_dispatch full mode. No paid overages. Keep local performance profiling isolated.

## Next efficiency implementation
1. Add compact per-revision QA digest to existing report publisher: severity counts, coverage denominator, exact failing test/seed, source location, expected vs actual, evidence links, top slow stages. Preserve full raw evidence separately.
2. Add a read-only targeted context index (file/symbol lookup, changed files, issue mapping); avoid bulk dumping long docs and reports. Start with git grep, git diff, existing harness. Measure token/context usage and task completion against prior workflow; don't claim savings without results.
3. Improve local explorer using goal/coverage planner, bounded repetition, before/after screenshot review and independent semantic assertions, as in #53 and #54.
4. For each major interface change produce visual concept, implemented screenshots, acceptance criteria and review. See #55.
5. Track actual wall-clock timings and reproducibility for every optimization; retain all coverage and owner merge authority.

## Official references
- Claude usage vs context: https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work
- Claude Code context management: https://support.claude.com/en/articles/14552983-models-usage-and-limits-in-claude-code
- Claude troubleshooting: https://code.claude.com/docs/en/troubleshooting
- Included Codex access and limits: https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan
- Ollama local coding integration: https://ollama.com/blog/launch
