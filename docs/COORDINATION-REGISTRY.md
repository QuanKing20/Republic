# Coordination registry (prototype)

Status: prototype on branch `claude/coordination-registry`, built from the #145 staging revision `c33e0d6`. It touches only `tools/coordination/`, `tests/coordination-*.test.js` and this note. No gameplay, asset, QA-dashboard, existing QA-tool or workflow file is changed, and nothing here runs unless a person runs it.

It answers one question deterministically: **who holds what, what is ready, what is waiting on whom, and what must be integrated first**, without anyone relaying instructions by hand.

## What it is

| File | Role |
|---|---|
| `schema.js` | Task and registry validation, the state machine, id and revision formats |
| `registry.js` | The only code allowed to change a registry: claims, leases, evidence, reviews, transitions, optimistic-concurrency save, lock file |
| `gates.js` | Evidence, review, testing, accept and release gates (exact-revision rule) |
| `graph.js` | Ready/blocked lists, cycles, missing dependencies, file overlap, integration order, stalled work, suggested actions |
| `handoff.js` | Sanitized notices (never posted by this code) |
| `hooks.js` | Claude Code hook handlers, spool ingestion, safety check for the settings template |
| `github.js` | Request descriptors and parsers (check runs, reviews, dependencies, `workflow_run`), ETag cache, injected fetcher |
| `ci.js` | Workflow analysis, exact-revision evidence reuse, dependency-aware scheduler, shard prediction |
| `report.js`, `contract.json` | The read-only report the existing QA dashboard can consume |
| `cli.js` | One command line over all of it |
| `seed.js`, `registry.json` | The initial registry, rebuilt deterministically from facts in #63/#65 |
| `bench.js` | Measured operation costs |
| `hooks/claude-settings.example.json`, `actions/coordination-report.example.yml` | Opt-in templates. Not installed |

Time is always passed in (`--now`), never read inside the library, so every result is reproducible.

## The model

**States:** `queued → ready → claimed → active → testing → review-ready → integration-ready → accepted`, plus `blocked` (remembers where it came from). Only the transitions in `schema.js` exist.

**Ownership is a lease, not a fact.**
- A claim gives a 24 h lease. The owner renews it. Activity seen by a hook or a person (`touch`) updates `lastVerified` but never extends the lease.
- When a lease expires the registry **flags it once and changes nothing else**. The task stays with its owner and its status.
- Another developer may take over only if: the lease expired, 48 h have passed since expiry, a notice to the owner was recorded at least 24 h earlier, and the owner has shown no activity since expiry. Anything else is refused with a named reason. The previous owner is kept in `prevOwners`.
- A developer holds at most 3 tasks (per-developer override). Claiming a task whose files overlap another owner's open task is refused until the claimant acknowledges the overlap (recorded in the event).

**Evidence counts only at the task's exact revision.** A new revision moves testing/review/integration-ready work back to `active`; old evidence and reviews remain as history and never count. The latest result per kind wins, so a later failure overrides an earlier pass. Required evidence: feature/fix/qa/infra need `tests`; integration needs `tests` and `hosted`; security needs `tests` and `security`; docs need none.

**Reviews:** one independent approval (two for security tasks) at the exact revision; the owner cannot review or accept their own task; a "changes" verdict blocks.

**Integration first:** while anything is review-ready, integration-ready, awaiting consolidation, or an open integration task exists, ready *feature* tasks are listed as `held` and not suggested. `--allowFeatures` in code is an explicit override.

**Release gate** is closed while any `releaseBlocker` or `security` task is not accepted, any accepted task lacks exact-revision proof or consolidation, or the graph has a cycle or a missing dependency.

## Using it

```bash
node tools/coordination/cli.js status                      # one-screen summary
node tools/coordination/cli.js ready                       # suggested tasks (integration-first applied)
REPUBLIC_DEV=claude1 node tools/coordination/cli.js claim COORD-001
node tools/coordination/cli.js evidence COORD-001 tests pass <40-char-sha> --run=<run id> --as=claude1
node tools/coordination/cli.js notices --markdown          # notices to paste; nothing is posted
node tools/coordination/cli.js report --out=coordination-report.json
```

Every writing command takes a lock, re-reads the file, and refuses with `REV_CONFLICT` if another process saved in between. Errors are JSON with a `code` and exit status 2.

## Opt-in setups (nothing is installed by this branch)

1. **Claude Code hooks.** A developer who approves them copies the `hooks` block of `tools/coordination/hooks/claude-settings.example.json` into **their own** `.claude/settings.local.json` (or user settings) and sets `REPUBLIC_DEV`. Verified against the Claude Code hooks reference (`code.claude.com/docs/en/hooks`, read 2026-12-07): hooks are nested event → matcher group → handler; `timeout` is in seconds; plain stdout from a `SessionStart` command hook is added to Claude's context; a `Stop` hook blocks the agent only on exit code 2 or `{"decision":"block"}`.
   - `SessionStart`: prints at most 1500 bytes (your tasks, lease warnings, the integration-first rule). Writes nothing.
   - `Stop`, `Notification`: append one line to a local spool (`REPUBLIC_COORD_SPOOL`, default `tools/coordination/.spool.jsonl`; add it to your local `.git/info/exclude`). Only the event name, the time, a hash of the session id and, for notifications, a sanitized 160-character message are kept — no transcript path, working directory or tool input.
   - These handlers always exit 0 and print nothing on error, so they cannot block or fail a session. No network. `cli.js ingest --as=<dev>` turns spool lines into idempotent "observed" events.
   - `hooks.checkSettings` rejects any variant with another event, a network tool, command chaining, permission keys or a timeout over 10 s; the test suite exercises it.
2. **Event-driven report.** `actions/coordination-report.example.yml` is a read-only `workflow_run` workflow (no secrets, `contents: read`, cancels superseded runs) that rebuilds the report and uploads it. It lives outside `.github/workflows` and needs an owner's review to adopt.
3. **GitHub reads.** `github.js` parses check runs and reviews only for the exact revision, and maps logins to developers only for registered people. The real fetcher (`ghFetcher`) uses `gh api --include` with an argument array and `If-None-Match`, and is never called unless a person writes code that passes it in; the CLI does not enable it. **To verify:** the native issue-dependency endpoints (`blockedBy`/`blocking` in `github.js`) were written from memory and could not be checked (docs.github.com is unreachable from the build container). Projects v2 needs GraphQL; the prototype does not use it.
4. **Freebuff / other agents.** The registry is plain JSON plus the CLI, so any agent that can run a command can claim, renew and record evidence. A Freebuff lifecycle hook was not available to inspect; if it can run a command at start and stop, the same `hook` handlers apply.

## Measured and predicted (this container, Node 22, 4 cores; `node tools/coordination/bench.js`)

Measured wall-clock medians:

| Tasks | File size | Parse + validate | Analyze | Report | Claim (parse + change) |
|---|---|---|---|---|---|
| 100 | 70 KB | 0.9 ms | 0.2 ms | 0.6 ms | 0.6 ms |
| 1 000 | 0.7 MB | 4.3 ms | 3.1 ms | 4.1 ms | 5.5 ms |
| 10 000 | 6.0 MB | 38 ms | 18 ms | 43 ms | 35 ms |

A whole `cli.js validate` on 1 000 tasks takes about 54 ms, of which about 28 ms is Node starting. A hook invocation takes about 40 ms. The real repository will have tens of tasks, so registry cost is negligible next to a test run. The conditional-request run (100 requests, 1 full body, 99 revalidations) uses a fake fetcher and demonstrates the protocol, not network latency.

Predicted, not measured: `shardPrediction(4)` packs the 129 recorded files (2 216 s of recorded work) into four shards of about 554 s each — the same figure `tools/ci/shard.js` predicts from `tools/ci/test-times.json`; no runner was timed. The scheduler gives a 3.7x speed-up on a synthetic 20-job graph; that is a property of the synthetic durations.

Static findings from `cli.js ci` over the 22 existing workflows (read-only; for their owners to judge): several run tests on `push` without a concurrency group or `cancel-in-progress`.

## What the tests prove

`tests/coordination-registry.test.js`, `-graph.test.js`, `-io.test.js` (42 tests) cover: duplicate and concurrent claims (two in-memory copies and two real processes), lease expiry without reassignment, the notice and grace rules for takeover, work-in-progress limits, conflicting file ownership, stale and wrong-revision evidence, failing re-runs, self-review and self-acceptance, two-reviewer security gate, duplicate and redelivered completion events, malformed records and registries, missing dependencies, circular dependencies, integration-first ordering, release-gate enforcement, stale/unknown/malformed reports, notice sanitizing, hook safety and the settings-template check, spool ingestion, GitHub parsing and caching, evidence reuse, the scheduler, and a full CLI lifecycle. A mutation pass (27 deliberate breakages of the rules above) was killed by the tests; the three survivors of the first pass produced two new tests.

One defect was found by the tests while building: `graph.analyze` compared an ISO-string `now` with numeric times, so stalled and expired-lease detection never fired through the CLI. It now normalises time and is covered.

## Limits

- The registry is a file; there is no server. Concurrency safety rests on the lock plus the revision check, which suits a few developers, not hundreds.
- `lastVerified` is only as good as the signals fed to it. A developer with no hooks installed looks quiet; the report says "quiet", never "abandoned".
- The seed registry is a first reading of #63/#65 by Claude 1. Statuses of work owned by others are `ready`/`queued` with no lease until they claim; they should correct them.
- Dashboard integration is not done here. ChatGPT and Claude 2 decide whether and how `tools/qa/lab/dashboard.js` reads the report (`contract.json`).
