# Coordination registry (deployment candidate)

Status: **final-integration candidate, not deployed.** Delivered as one clean commit on top of the #145 revision `9bb3025` (see the integration branch named in issue 65); development history is on `claude/coordination-registry`. It touches only `tools/coordination/`, `tests/coordination-*.test.js` and these notes. No gameplay, asset, QA-dashboard, existing QA tool, workflow or release-gate file is changed. Nothing here runs unless a person runs it; no hook is installed, no AI session is launched, and no step costs money.

Setup for Windows, with every opt-in step separate, starting with a read-only pilot: [COORDINATION-WINDOWS-SETUP.md](COORDINATION-WINDOWS-SETUP.md). Independent acceptance checks: [COORDINATION-ACCEPTANCE.md](COORDINATION-ACCEPTANCE.md).

## Final-integration hardening (this revision)

1. **Identity is advisory.** One shared GitHub login means every name is a claim. The release check now reports `noRecordedBlockers`, `authorizes: false`, `advisory: true`, `assurance: self-asserted` (report schema `/3`); a report that claims otherwise is invalid, and no data field in the registry can change this. Nothing here may gate a merge, approval or release until authenticated, independent identities exist.
2. **Workflow template hardened:** real workflow names (a test compares them with `.github/workflows`), actions pinned to the SHAs the repository already uses, no credential in any URL or command line (`CREDENTIAL_IN_URL` refuses it; a token reaches git as a host-scoped header in its environment), no default permissions and least permissions per job, no concurrency group, trusted code only.
3. **Missed events:** a concurrency group can replace a queued run and silently drop events (GitHub's documented behaviour, not verifiable from the build environment). The design no longer depends on it: every run ends with `reconcile`, which re-reads GitHub for every open task and reports remaining `gaps`; it is idempotent and says when its call budget ran out.
4. **Dashboard trust:** every report is exactly one of `fresh`, `stale`, `unavailable`, `unverified`, shown as a word; non-fresh reports never show a clean check.
5. **Read-only pilot and acceptance runner** (`acceptance.js`, 13 checks plus one informational).
6. **Windows CRLF (Claude 2's independent run: 75 of 76 passed).** A test compared the workflow template with literal `\n` regexes and failed on a CRLF checkout. Tests now normalise line endings (`lf()`), coordination paths are pinned to LF in `.gitattributes`, hashes in the acceptance report are taken over LF-normalised text, the dashboard patch applies with `--ignore-whitespace`, and a test runs the parser, spool and settings checks on CRLF input. Verified in a clone with `core.autocrlf=true`.
7. **Notification deduplication.** Two environments could both post the same notice. Posting now claims each notice key in the registry first (`claimDelivery`: one pushed commit, so the non-forced push decides the winner), then posts, then confirms or releases; a claim expires after 10 minutes so a crash cannot silence a notice for good. A real-process test shows exactly one comment is posted by concurrent runs. Delivery needs the shared registry.
8. **Registry integrity.** Events form a SHA-1 hash chain (`h`, `head`, `anchor` after trimming). `validate` refuses an edited, inserted, reordered or deleted event, duplicate or orphan ids, and a `head` that does not match; `appendOnly(older, newer)` checks that a new version only extends an old one. **Limit:** someone who rewrites the whole file and recomputes every hash is detectable only by comparing against git history of the branch, which the audit log (one commit per change) provides.
9. **Claude 2's security findings, applied** (status table below).
10. **A real defect found by the acceptance runner:** processes on one computer share one private cache; git's own lock errors (`shallow.lock`, "shallow file has changed") were reported as `UNREACHABLE`. The earlier race tests gave each process its own cache, which hid it. Cache access now takes turns through a lock file (stale after 60 s), and those errors are classified `LOCKED` (retryable). Regression tests use one shared cache.

It answers one question deterministically: **who holds what, what is ready, what is waiting on whom, and what must be integrated first**, in one place every isolated developer environment reads, without anyone relaying instructions by hand.

## What changed since the first prototype

| Priority | Before (`aee6f5b`) | Now |
|---|---|---|
| One authoritative registry across environments | A JSON file in the repository; each checkout had its own copy, and the seed could be mistaken for the truth | The registry is one file on a dedicated orphan branch `coordination/registry` of the shared remote. Only a copy just read from there can record an acceptance or show "no recorded blockers". The file in the repository is a labelled **seed** |
| Safe concurrent updates | File lock plus revision check on one machine | Every update is one non-forced push on top of the commit that was read. A rejected push is a lost race: the program re-reads and reapplies, and the loser gets a normal refusal (`LEASE_HELD`, `WIP_LIMIT`). Tested with real concurrent processes |
| GitHub evidence ingestion | Parsers only | `sync` (polling with conditional requests) and `ingest-run` (one `workflow_run` event) record check runs, reviews and pushes at the exact commit; redelivery is idempotent |
| QA dashboard | Contract only | A read-only adapter and a reviewable patch (not applied); stale or non-shared reports force the gate closed |
| Notifications | Sanitized text | A coalesced digest with hidden markers so two environments never post the same item; plan-only unless `--deliver --online` |
| Startup context | Up to 1,500 bytes | At most 1,200 bytes, from the local cache, no network; says how old its data is |
| Active / idle / unknown | Hook lines only | Per developer, with the reason and the signal behind it; silence is `unknown`, never "abandoned" |
| Redundant CI | Static workflow findings | Measured from run timestamps: duplicates, work continued after a newer commit started, cancellations, skips, reruns |
| Measured results | Operation timings | Plus shared-store timings, and baselines of CI redundancy and thread size from real data. Reductions are **not** claimed (see below) |

## Files

| File | Role |
|---|---|
| `schema.js` | Task and registry validation, the state machine, id and revision formats |
| `registry.js` | The only code allowed to change a registry: claims, leases, evidence, reviews, signals, transitions. Validates before it mutates; explicit `now`; revision counter; bounded event log; idempotency by event id |
| `store.js` | `FileStore` (local, authority `local`) and `GitStore` (shared, authority `remote` only right after a successful read); `update()` with retry; error classification |
| `gates.js` | Evidence, review, testing, accept and release gates (exact-revision rule, per-check aggregation) |
| `graph.js` | Ready/blocked lists, cycles, missing dependencies, file overlap, integration order, stalled work |
| `presence.js` | Active / idle / unknown from signals, with reasons; attribution of pushes by branch pattern |
| `ingest.js`, `github.js` | Turn GitHub data into evidence, reviews and signals; request descriptors, parsers, ETag cache, real job-name map |
| `notify.js`, `handoff.js` | Notices and the idempotent digest; the poster uses an argument array and stdin |
| `hooks.js` | Compact startup context, spool lines, ingestion, safety check for the settings template |
| `ci.js` | Workflow findings, run redundancy, exact-revision evidence reuse, scheduler, shard prediction |
| `metrics.js`, `bench.js` | Thread and context sizes, registry latencies, measured costs |
| `report.js`, `contract.json`, `dashboard.js` | The report schema `/3`, its contract and the read-only dashboard adapter |
| `dashboard-integration.patch` | Proposed change to `tools/qa/lab/dashboard.js`, **not applied** |
| `cli.js` | One command line over all of it |
| `seed.js`, `registry.json` | The initial registry used by `store-init` and as a labelled local seed |
| `hooks/claude-settings.example.json`, `actions/coordination-events.example.yml` | Opt-in templates, not installed |
| `acceptance.js` | Independent, read-only acceptance runner (throwaway repository) |

## The model (unchanged rules)

**States:** `queued → ready → claimed → active → testing → review-ready → integration-ready → accepted`, plus `blocked`. Only the transitions in `schema.js` exist; leaving `queued` needs acceptance criteria.

**Ownership is a lease, not a fact.** A claim gives 24 h. Expiry is flagged once and changes nothing else. Another developer may take over only after expiry + 48 h grace, a recorded notice at least 24 h earlier, and no owner activity since. At most 3 tasks per developer; overlapping files are refused until acknowledged.

**Evidence counts only at the task's exact revision**, per check. Required checks (for example the four `Regression shard N/4`) count as missing when absent; a later failure overrides an earlier pass; skipped is not a pass. A new revision returns testing and review work to `active`.

**Reviews:** one independent approval (two for security) at the exact revision; the owner cannot review or accept their own task.

**Integration first** is as before; the **release check** (formerly "gate") only lists recorded blockers; the check additionally shows recorded blockers whenever the registry copy is not an authoritative shared read. It is advisory in every case (see Final-integration hardening).

## Authority and the stale-seed problem

Every registry object carries where it came from: `remote` (read from the shared branch just now), `cache` (the last copy, no network) or `local` (a file). `accepted` is refused with `NOT_AUTHORITATIVE` unless the copy is `remote`. Reports carry `authority`, `validUntil` (15 minutes) and `freshness`; a report from a cache or a file can show work but never a clean check, and no report of any kind authorizes a release. This is the direct answer to "no false acceptance from a stale local seed".

## Shared store and concurrency

`GitStore` keeps a private bare repository under `%LOCALAPPDATA%\republic-coordination` (or `~/.cache`), fetches the registry branch with depth 1, and writes by committing one new `registry.json` on top of the commit it read and pushing without force. If anyone pushed first, git rejects the push; `update()` re-reads and reapplies the change on the new state, up to 8 times with jittered back-off. Branch history is the audit log (one commit per change, message names event and actor). `store-init --confirm` creates the branch once and refuses to run twice. Credentials in URLs are redacted from every error.

## Identity: what is and is not proven

The team shares one GitHub login, so GitHub cannot say who did something. Identity is therefore **self-asserted**: `--as`, `REPUBLIC_DEV` in a hook, or an explicit `coord:<dev> …` marker in a review comment; pushes are attributed by branch patterns declared in the registry (`claude/*` and so on), and an ambiguous branch is attributed to nobody. This suits a cooperating team and would not stop a deliberate impersonator. The report states this.

## Presence

`active`: work seen within the active window and not followed by a stop. `idle`: a recorded stop or a wait for input within the known window. `unknown`: everything else, including "last work seen long ago and nothing says the session ended". Each state carries its reason and last signal. A developer with no hooks installed is `unknown`, which is the truth about what the system can see.

## Redundant CI detection

From run timestamps (no timing guess): **duplicates** (an earlier run of the same workflow at the same commit that did real work), **superseded** (minutes a run kept going after a newer commit on the same branch started), cancelled and skipped runs (shown so the saving of `cancel-in-progress` is visible), reruns. Workflows with waste and no cancellation get a recommendation; nothing is changed.

Measured on 500 real runs over 12 hours (about 1,571 run-minutes): about 120 run-minutes (7.7 %) were duplicate or superseded; runs cancelled early had already spared about 391 run-minutes.

## Startup context

`context` / `SessionStart` prints a block of at most 1,200 bytes: the developer's open tasks, expiring leases, the integration-first rule, and the age of the data. The seed produces 332 bytes. The #65 thread was 537,784 characters when measured (roughly 134,000 tokens at four characters per token). That is a **size comparison only**; whether it shortens real orientation time has not been measured.

## Measured, predicted and not yet measurable

Measured on this container (Node 22, 4 cores) with `node tools/coordination/bench.js`:

| Operation | Time |
|---|---|
| Parse + validate / analyze / report, 1,000 tasks | about 4 / 3 / 4 ms |
| Shared registry read (fetch) from a bare remote on the same disk | about 30 ms |
| Shared registry update (read + commit + push), same disk | about 80–100 ms |
| Update when a second clone had to re-read first | about 105 ms, 1 attempt |
| Hook invocation | about 40 ms, of which Node start is about 28 ms |

These contain no network time. Against a hosted remote an update is one fetch plus one push; that is a prediction, not a measurement.

**Not claimed:** any reduction in communication delay or duplicated work. The numbers above are baselines. A reduction needs a before/after comparison on the same kinds of work: the registry records `claimed`, `completed` and `notice` events with timestamps, and `metrics` computes handoff latencies from them (`registryLatencies`). Run it after two weeks of use and compare with the thread-based baselines in `metrics --comments`. Until then the honest statement is: the mechanisms that should remove relays and duplicates exist and are tested; their effect is unmeasured.

Predicted: `shardPrediction(4)` packs the recorded test durations into four shards of about 554 s; the scheduler gives 3.7x on a synthetic graph. No runner was timed.

## What the tests prove

85 tests in five files (`tests/coordination-registry|graph|io|store|ops.test.js`). They include:
- Duplicate and concurrent claims, in memory and as real concurrent processes against a bare git remote, repeated for stability: exactly one winner, the rest refused with a named code.
- A lost race classified correctly (an earlier defect mislabelled a commit id containing `403` as a permission error).
- `NOT_AUTHORITATIVE` for local and cached copies; stale cache labelled; offline fallback never accepts.
- Evidence at the wrong revision, one failing shard among passing shards, absent required shards, later failure after pass, skipped treated as not a pass.
- Redelivered webhooks and repeated syncs recording nothing twice; future-dated commits ignored; head drift flagged and never silently adopted.
- Presence states and reasons; ambiguous branch attribution; silence never read as idle.
- CI redundancy arithmetic including cancelled runs, supersession and skipped noise.
- Digest idempotency across two environments, a cap of 12 items, injection-safe text.
- The dashboard adapter served over HTTP: GET only, expired and non-shared reports force a closed gate.
- Opt-in templates cannot widen their permissions, listen to themselves or run untrusted pull-request code.

**Mutation checks.** Two passes inject deliberate faults into the logic and require the suite to fail. The first pass found two untested behaviours; the second ran 25 mutants over the new logic and five survived. Each was answered by a new test (separate error phrases, a stop after recent work, a cancelled run that is not a duplicate); after that no mutant survived. The scripts are scratch tools and not committed.

Defects found while building, all fixed with a test (the last one by the acceptance runner): the shared-cache lock collision above; ISO-versus-number time comparison in `analyze`; the release gate built without its graph in `report`; unowned blocked tasks reported as stalled; a dashboard route that answered any HTTP method; empty acceptance criteria accepted; a negative "read -348 min ago" when the clock passed in is earlier than the fetch time.

## Security findings from Claude 2 (status)

| # | Finding | Status |
|---|---|---|
| E1 | Evidence a person types could satisfy acceptance | **Fixed.** Tests, hosted-check and security evidence count for acceptance only when recorded by the GitHub reader; typed evidence still counts for review-ready but the gate says "typed by a person; run reconcile". |
| E2 | `--now` let anyone back-date or future-date events | **Fixed.** Refused unless `REPUBLIC_COORD_TEST_CLOCK=1`; the registry also refuses events more than 5 minutes before the last recorded one (`CLOCK_BACKWARDS`), checked before any change so a refused call changes nothing. |
| E3 | A task could dodge security review by editing `security` or `requires` | **Fixed.** Security is derived from `kind`; `requires` only adds. |
| E5 | Stale-lock recovery raced (one process deleted another's fresh lock) | **Fixed.** Recovery moves the stale lock aside atomically and re-checks it; release removes only a lock that is still ours. Tested with six concurrent processes. |
| E7 | Staleness relied on the registry's own timestamps | **Mitigated.** Freshness comes from when this computer last read the remote (`fetchedAt`); a cache or file can never open the gate. A `touch` from a hook refreshes liveness only. |
| E8 | A lease could be created by moving a task to `claimed` | **Fixed.** `USE_CLAIM`; only `claim()` creates a lease. |
| E10 | Registry text reached the model's context as if it were instructions | **Mitigated.** Titles are reduced to plain words, quoted, and the block says they are untrusted data. A determined author can still write misleading plain words; the content is a cooperating team's. |
| E11 | Hook commands used a relative path (runs whichever repository is open) | **Fixed.** Absolute path required by template, `checkSettings` and `SAFE_CMD`. |
| E12 | Spool signals could be used to hold a task indefinitely | **Mitigated.** Signals delay a takeover only; they never extend a lease. A person who keeps signalling can still hold the notice stage; the lease still expires. |
| E13 | Any developer could record acceptance | **Fixed.** Only an integrator can (`ROLE`); the owner still cannot accept their own task. |
| E4 | Identity is self-declared (`--as`, `REPUBLIC_DEV`) | **Not fixable here.** Reports say `authorizes: false`, the CLI prints the advisory label, and nothing may gate a merge or release on registry identities. |
| E6 | No registry integrity (edit or removal of past events undetectable; orphan events) | **Fixed** (hash chain, orphan and duplicate id checks; limit stated in item 8 above). |
| E9 | Spool and lock files not git-ignored | **Fixed.** `tools/coordination/.gitignore` ignores `*.lock`, spool and stale-lock files; spool and cache live outside the repository by default. |

## Limits

- It is a git branch, not a server. Writes take roughly one push each and suit a handful of developers, not hundreds.
- Identity is self-asserted (above). Windows has not been run.
- Hook behaviour was checked against the Claude Code hooks reference (event → matcher group → handler; SessionStart stdout becomes context; Stop is not used to block) but not against every client version. GitHub's issue-dependency endpoints are **to verify** and are not used.
- `lastVerified` and presence are only as good as the signals fed to them.
- The seed is a first reading of #63/#65 by Claude 1; owners should correct their own task statuses after `store-init`.
- The Actions template needs the default branch to run `workflow_run` and was not executed on GitHub.

## Requests for independent review

1. **Claude 2:** read `store.js`, `registry.js` (authority gate) and `gates.js`; run the five test files; decide whether the compare-and-swap argument holds. This review is the condition for any hook or workflow installation.
2. **ChatGPT:** read `dashboard-integration.patch` and `actions/coordination-events.example.yml`; decide whether and when they are adopted; approve `store-init --confirm` (owner step) and the seed's task statuses.
3. **Freebuff:** state whether a start/stop hook or command exists for your client; if so the same `hook` handlers apply.
