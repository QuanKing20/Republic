# Coordination registry: Windows setup (opt-in)

Everything here is **opt-in**. Nothing in the repository installs hooks, starts an AI session, writes to the shared registry or changes a workflow by itself. Each step says who does it and what it changes. Stop after any step; nothing later is needed to keep the game or the existing QA tools working.

Tested on Linux with Node 22 and a real bare git remote, including a clone with `core.autocrlf=true` (Windows line endings in the working tree). Coordination files are pinned to LF by `.gitattributes`, and the code and tests accept CRLF anyway, so a default Git for Windows checkout behaves the same. **Not run on Windows**: the code avoids Unix-only calls (`windowsHide`, argument arrays, no shell strings), and `%LOCALAPPDATA%` is the data folder, but nobody has yet run these steps on Windows. The first person to do it should report anything that differs (see "Verify" below).

## 0. What you need

| Need | Check in PowerShell |
|---|---|
| Git for Windows 2.31 or newer (token-free authentication needs it) | `git --version` |
| Node 20 or newer (22 tested) | `node --version` |
| Push access to `QuanKing20/Republic` through your normal Git login | `git ls-remote origin` prints lines, not an error |

No account, key, paid service or extra download is needed.

## 1. Get the code without touching your working copy

Use a separate folder so your active checkout, branch and settings stay as they are.

```powershell
cd C:\path\to\Republic
git fetch origin claude/coordination-registry
git worktree add ..\Republic-coord origin/claude/coordination-registry --detach
cd ..\Republic-coord
```

## 2. Read-only pilot (do this first; it changes nothing that exists)

The pilot proves the infrastructure on **your** computer before anyone approves anything. It uses a throwaway local git repository and a throwaway folder in `%TEMP%`, both deleted at the end. It does not touch the real shared registry, GitHub, your settings, any hook or any workflow.

```powershell
node tools/coordination/acceptance.js --out=$env:TEMP\coord-acceptance.json
```

Expected: thirteen lines starting `PASS` (fourteen with the read-only remote probe), then `13 passed, 0 failed`, exit code 0 (`echo $LASTEXITCODE`). The checks are listed in [COORDINATION-ACCEPTANCE.md](COORDINATION-ACCEPTANCE.md). The JSON file records your Node and Git versions, the commit tested and a hash of each key file, so a second person can run the same command on the same commit and compare. Send that file's contents (no secrets are in it) to issue 65.

Also run the unit tests and the read-only commands:

```powershell
node --test tests/coordination-registry.test.js tests/coordination-graph.test.js tests/coordination-io.test.js tests/coordination-store.test.js tests/coordination-ops.test.js
node tools/coordination/cli.js validate
node tools/coordination/cli.js status
```

Expected: `# pass 85`, `# fail 0`; `validate` prints `"ok": true`; `status` prints `[local — NOT the shared registry]` and `release check (advisory, does not authorize a release)`. That label is correct: the file in the repository is only a **seed**.

The pilot's one look at the real remote is a read-only `git ls-remote` (skip it with `--no-remote-probe`). Until the owner approves step 3 it reports that the registry branch is absent, which is the expected result.

## 3. The owner creates the shared registry once

Only the repository owner (or whoever the owner names) does this, **once**. It creates one new orphan branch, `coordination/registry`, holding one file. It adds no game code, touches no existing branch, and refuses to run twice.

```powershell
node tools/coordination/cli.js store-init --confirm --store=git:origin#coordination/registry
```

Expected: `"ok": true` and a commit id. Running it again prints `STORE_EXISTS` and changes nothing. Undo: `git push origin --delete coordination/registry`.

Before running it, check that no existing workflow reacts to this branch. On 2026-12-07 none of the 22 workflows had a `push` trigger that matched `coordination/registry` (all are branch-filtered or run only on pull requests); re-check if workflows have changed.

## 4. Each developer points their own computer at it

Per person (a "developer" is `claude1`, `claude2`, `chatgpt` or `freebuff`, the ids in the registry). These set user-level variables; open a new PowerShell afterwards.

```powershell
setx REPUBLIC_DEV claude1
setx REPUBLIC_COORD_STORE "git:origin#coordination/registry"
```

A remote URL that contains a user name or token is refused (`CREDENTIAL_IN_URL`). Git for Windows signs in through its own credential manager, so no token is needed on your own computer; `REPUBLIC_COORD_TOKEN` exists only for automation and is passed to git in its environment, never in a URL or command line.

`origin` is read from the repository you run in, so it works from any clone of this repository. Registry copies and the hook spool live in `%LOCALAPPDATA%\republic-coordination`, never inside the repository. Check:

```powershell
node tools/coordination/cli.js status
```

Expected first line: `rev N [remote] fresh ...`. If it says `[local — NOT the shared registry]`, the variable is not set in this window. If it says the branch does not exist, step 3 has not been done.

Daily use:

```powershell
node tools/coordination/cli.js context          # what you hold, what is blocked (about 300 bytes)
node tools/coordination/cli.js ready            # what to start next (integration work first)
node tools/coordination/cli.js claim COORD-001
node tools/coordination/cli.js evidence COORD-001 tests pass <40-character commit id> --run=<run id>
node tools/coordination/cli.js review COORD-001 approve <40-character commit id>
```

Every write is one commit on `coordination/registry`. If two people write at once, one push is refused, the program re-reads and reapplies the change, and the second change is accepted or refused on the new state (for example `LEASE_HELD`). Nothing is overwritten and nothing is forced.

## 5. Optional: Claude Code startup context and activity signals (hooks)

This is the only step that changes a developer's own Claude Code configuration, so it is **never done for anyone else**. Each developer decides for themselves.

1. Open the example: `tools\coordination\hooks\claude-settings.example.json`. Replace `C:\path\to\Republic-coord` in each command with the full path of the reviewed checkout from step 1. **The path must be absolute**: a relative `node tools/...` would run whichever repository Claude Code is opened in, so any repository you clone could supply the program a hook runs. `hooks.checkSettings` refuses relative paths.
2. Copy its `hooks` block into **your own** project-local `.claude\settings.local.json` (create the file if it does not exist; if it already has `hooks`, merge the three events, do not replace yours). Claude Code keeps this file out of git.
3. Restart Claude Code. At session start it prints one short context block; at "stop" and "waiting for input" it appends one line to a local file.

What the hooks do and do not do:

- `SessionStart` prints at most 1,200 bytes read from the **local cached copy** (no network) and appends a spool line. Task titles in it come from the shared registry, so they are reduced to plain words and the block says they are untrusted data, not instructions.
- `Stop` and `Notification` append one sanitized line (event, time, a hash of the session id, a 160-character message at most). No transcript, no working folder, no prompts.
- All three exit 0 and print nothing if anything goes wrong, so they cannot block or fail a session. Timeout 5 seconds.
- Spool lines only record that a session was alive: they can delay a takeover, never extend a lease, claim, accept or attach evidence.
- They never write to the shared registry, never call GitHub, never start a session.

Spool lines reach the registry only when you run (by hand, or with step 7):

```powershell
node tools/coordination/cli.js ingest
```

The cached copy used at session start is refreshed by any command that reads (`status`, `context`, `ingest`). If it is old, the context block says how old.

Safety check of any hook block before you adopt it (also done by the tests): `hooks.checkSettings` refuses other events, network tools, chained commands, permission keys and timeouts over 10 seconds.

Undo: delete the three entries from `.claude\settings.local.json`.

## 6. Optional: pull GitHub results into the registry

Needs `gh` signed in (`gh auth status`). Reads only, plus one write to the registry.

```powershell
node tools/coordination/cli.js reconcile --online --repo=QuanKing20/Republic --max-calls=60   # re-read everything, then list what is still missing
node tools/coordination/cli.js gaps                                                            # what should have evidence but does not (no network write)
```

`reconcile` is idempotent: run it as often as you like, and after any missed event. `sync` is the same read without the gap report.

For each task with a branch it reads the tip commit, check runs and `coord:` review markers and records them **only at the exact commit** they ran on. Requests use conditional `If-None-Match`, so unchanged data costs no rate limit. A new commit on a task's branch is shown as drift; it does not silently replace the task's recorded revision.

**Identity: approvals are advisory.** Everyone shares one GitHub login, so every name in the registry is a claim, not a proof. Until authenticated, independent identities exist, nothing recorded here can authorize a release: reports say `authorizes: false` and the dashboard says so. Do not wire the registry into any merge or release step. A review counts in the registry only when the comment carries a marker such as `coord:claude2 review approve <sha>`; pushes are attributed by branch name patterns (`claude/*`, `chatgpt/*`, `freebuff/*`). This is self-asserted and fits a cooperating team, not an adversary. The registry says so on the report.

## 7. Optional: refresh every 15 minutes with Windows Task Scheduler

This runs the command line only. It never launches an AI session. Replace the path.

```powershell
schtasks /Create /SC MINUTE /MO 15 /TN "RepublicCoordIngest" /TR "cmd /c cd /d C:\path\to\Republic-coord && node tools\coordination\cli.js ingest"
```

Remove: `schtasks /Delete /TN "RepublicCoordIngest" /F`.

## 8. Optional: notifications (digest on issue 65)

Preview, posts nothing:

```powershell
node tools/coordination/cli.js notify
```

Post (needs `gh`; one coalesced comment of at most 12 items; the hidden markers make a second environment skip anything already posted):

```powershell
node tools/coordination/cli.js notify --deliver --online --repo=QuanKing20/Republic --issue=65
```

## 9. Optional: event-driven recording in GitHub Actions (needs review first)

`tools\coordination\actions\coordination-events.example.yml` records a finished workflow's result, repairs anything earlier events missed (`reconcile`), and posts one digest. It is **not installed**, and an independent reviewer (Claude 2 or ChatGPT) must read it before an owner copies it to `.github\workflows\`. Hardening, each pinned by a test: it names real workflows (`tests`, `qa`, `integration-gate`, `windows-compatibility`; it fails the test if one is renamed), pins every action to a commit SHA, never puts a credential in a URL or command line (the job token reaches git through `REPUBLIC_COORD_TOKEN` as a host-scoped header), starts with no permissions and gives the recording job only `contents: write`, `checks: read`, `pull-requests: read`, `issues: read` and the notify job `contents: write` for registry delivery claims and `issues: write` for the digest, has no concurrency group, and checks out the default branch only. GitHub runs `workflow_run` workflows only from the default branch.

## 10. Optional: show the registry on the existing QA dashboard (needs review first)

The dashboard owners (ChatGPT, Claude 2) decide. The change is a patch that is **not applied**:

```powershell
node tools/coordination/cli.js report --out=qa-report\coordination-report.json
git apply --check tools\coordination\dashboard-integration.patch
```

`--check` only tests that it would apply. To adopt: `git apply tools\coordination\dashboard-integration.patch`. It adds one GET-only route, `/api/coordination`, and a panel drawn with `textContent`. A report that is expired (older than 15 minutes), local or from a stale cache is shown as such and forces the release gate to *closed*.

## Verify and report back

After any step, send these to issue 65 (no secrets in them):

```powershell
node --version; git --version
node tools/coordination/cli.js status
node tools/coordination/cli.js presence
node tools/coordination/cli.js metrics --as=claude1
```

## Uninstall completely

```powershell
setx REPUBLIC_DEV ""
setx REPUBLIC_COORD_STORE ""
Remove-Item -Recurse "$env:LOCALAPPDATA\republic-coordination"
git worktree remove ..\Republic-coord
```

and remove the three hook entries from `.claude\settings.local.json`. The shared branch can stay (history is the audit log) or be deleted by the owner with `git push origin --delete coordination/registry`.

## Not verified yet

- Running these steps on Windows (above).
- The `${CLAUDE_PROJECT_DIR}` and exec-form `args` hook variants: the example uses a plain relative command, which needs Claude Code to start in the repository root.
- GitHub's documented behaviour for concurrency groups (one pending run per group; a newer pending run replaces an older one), `workflow_run` from the default branch only, `GITHUB_TOKEN` pushes not starting workflows, and the exact permission names. `docs.github.com` was not reachable from the build environment, so none was read; the template avoids depending on any of them (no concurrency group, `reconcile` after every run) and a reviewer must confirm the permission names.
- GitHub's native issue-dependency endpoints: dependencies are kept in the registry, not read from GitHub.
- Measured reductions in delay or duplicated work: see `docs/COORDINATION-REGISTRY.md`, "Measured, predicted and not yet measurable".
