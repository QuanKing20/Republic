# Coordination registry: acceptance checks

For an independent reviewer. Everything below can be reproduced from a clean checkout of the integration branch with Node 20+ and Git 2.31+; nothing needs a network, an account, GitHub access or the real shared registry.

```bash
node --test tests/coordination-registry.test.js tests/coordination-graph.test.js tests/coordination-io.test.js tests/coordination-store.test.js tests/coordination-ops.test.js
node tools/coordination/acceptance.js --no-remote-probe --out=acceptance.json
```

Expected: `# pass 85`, `# fail 0`; then `13 passed, 0 failed`, exit code 0. `acceptance.json` names the Node and Git versions, the commit and a hash of nine key files. Two people on the same commit get the same hashes.

## What `acceptance.js` checks (all against a throwaway bare git repository)

| # | Check | How it can fail |
|---|---|---|
| 1 | Node 20+, Git 2.31+ | older tools |
| 2 | The committed seed validates and is labelled local; `status` says it is not the shared registry and does not authorize a release | the label or the advisory line is removed |
| 3 | Reading a store that was never created fails clearly and creates nothing | silent creation, or an unclear error |
| 4 | `store-init` refuses without `--confirm`, creates exactly one commit once, refuses a second time | missing guard, overwrite |
| 5 | A copy just read from the store is `remote` and `fresh`; the report has `authorizes=false`, `advisory=true`, `assurance=self-asserted` | any of those changes |
| 6 | Four processes sharing one cache claim one task at once: exactly one wins, the others get a named refusal, and the branch gains exactly one commit | two winners, an `UNREACHABLE` error, lost update |
| 7 | Startup context is at most 1,200 bytes and names its source | oversize, missing label |
| 8 | Hooks exit 0 with garbage input, no developer, or an unreachable store | a hook that can fail a session |
| 9 | A credential inside a remote URL is refused and never echoed | the secret appears in output |
| 10 | The dashboard adapter yields exactly `fresh`, `stale`, `unavailable`, `unverified` for four prepared reports, none authorizes, and no non-fresh report shows a clean check | two cases collapse, or a stale report looks clean |
| 11 | `dashboard-integration.patch` applies to the current #145 dashboard and changes one file | patch drift |
| 13 | A hand-edited registry (one event changed, one deleted) is refused by `validate` because the hash chain no longer closes | an edit or deletion is accepted |
| 12 | Nothing is installed: no coordination workflow, no coordination hook in any settings file | an install by accident |
| 14 | Informational: does the real registry branch exist yet (read-only `git ls-remote`) | never fails |

## What a human must still check (the tests cannot)

1. Read `tools/coordination/store.js` and `registry.js`: is a non-forced push a sound compare-and-swap, and does `accepted` really need a fresh shared read (`NOT_AUTHORITATIVE`)?
2. Read `actions/coordination-events.example.yml` against GitHub's current documentation (permission names, `workflow_run` default-branch rule, concurrency). Those pages were not reachable when it was written.
3. On Windows, run the pilot in `COORDINATION-WINDOWS-SETUP.md` section 2 and report the output.
4. Decide whether `dashboard-integration.patch` and the workflow are adopted, and whether the owner approves `store-init --confirm`.

## What is deliberately not claimed

- Identities are self-asserted: approvals are advisory and cannot authorize a release.
- No reduction in communication delay or duplicated work has been measured; only baselines exist.
- Windows has not been run by the author; the Actions template has not run on GitHub.
