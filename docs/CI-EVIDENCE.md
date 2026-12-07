# CI evidence tooling (Claude 2, round 10)

Everything here is **read-only with respect to GitHub** and never authorizes a merge. The owner (through the serialized controller) decides; these tools make a wrong decision hard to reach by accident.

| Tool | What it does | Fails closed when |
|---|---|---|
| `tools/ci/integration-controller.js --audit-stack [PR…]` | Per-PR, per-workflow, per-job evidence with a named state: `pass, failed, cancelled, skipped, neutral, pending, missing, stale, ambiguous` | any state but `pass`; head/base/combined changed during the audit |
| `tools/ci/integration-controller.js --report` / `--merge-reviewed` | ChatGPT's serialized gate (unchanged contract) | see below |
| `tools/ci/run-shard.js --shard=K --of=N` | Runs one logical shard and writes a manifest of every case that really ran | a case fails or a file crashes (exit 1) |
| `tools/ci/assemble-shards.js DIR --of=N` | Proves the manifests together are the full suite | missing / duplicate / foreign / crashed / skipped / vanished cases |
| `tools/ci/shard.js ingest-manifests DIR…` | Refits `test-times.json` from measured manifests | manifest dirty or not a shard manifest (skipped, reported) |
| `tools/ci/risk.js BASE HEAD` | Regression-risk class and *author-feedback* retest command | an unknown path is `high`, an empty inventory is refused |
| `tools/ci/evidence-report.js PR` | One exact-revision report: PR, head, base, combined, tree, workflow states, risk, assembly digest, reviewer reference, findings, verdict | `HOLD` unless every item is present and exact |

## What the controller now refuses (each has a synthetic-GitHub scenario in `tests/integration-controller-evidence.test.js`)

* a run that is not for this repository, this PR, this base, this head, or whose `run_attempt` differs from its jobs;
* a required job that is skipped, cancelled, failed, timed out, neutral, pending, missing, duplicated, or belongs to another head/attempt;
* a proof artifact that is expired, from another run/head/repository, missing, or whose JSON disagrees with the PR (base, head, combined, run, attempt);
* a PR whose head, base, combined commit, state, draft flag or mergeability changed between reading evidence and returning a verdict (second read), or whose target tip moved;
* **a candidate that changes the gate that produced its own evidence** (`.github/workflows/{integration-gate,test,qa,windows-compatibility,career-interface,secret-scan,codeql}.yml`, `tools/ci/`): `gateChanged` is set, the merge command refuses, and the report is `HOLD`. Evidence produced by the candidate's own workflow code is self-attested; the BASE gate must be re-run against the combined tree by a person.

## Sharding: identical coverage, provable

`run-shard.js` records commit, tree, dirty flag, Node version, plan digest, times digest, run id/attempt and every case (file, name, nesting, status, duration). `assemble-shards.js` computes a *cases digest* (sorted file/name/occurrence/status) that must be identical for 1, 2, 4 and 8 shards, and refuses: a missing or duplicated shard; a shard planned for another N; another commit, tree, plan, times file, attempt or Node version; a modified checkout; a planned file that did not run; a file in two shards or in none; a crashed file; a file with no cases; a failed, skipped or todo case (unless the baseline records it); wrong totals; a vanished case compared with `tools/ci/case-baseline.json`; and, with `--strict-new`, unannounced new cases.

## Risk classes and targeted retests

`risk.js` can only *add* to the gate's own classifier (`integration-plan.js`): `full_required` is copied from it. Source, entry-point, workflow, packaging and unknown paths are never "low". Targeted tests (tests that name a changed module) are author feedback; the output says so in every case. Only documentation-only changes skip full acceptance, exactly as the gate already decides.

## Evidence report

```bash
node tools/ci/evidence-report.js 145 --review=<URL of independent review> --assembly=assembly.json --findings=findings.json --out=evidence-145.md
```

Exit code 0 = `READY-FOR-DECISION` (every machine-checkable item present and exact), 3 = `HOLD`, 1 = evidence could not be read. `findings.json` is `{"findings": []}` when there are none; an empty file is not accepted as "none".

## Known limits (reported, not hidden)

* Required jobs are fixed in `AUDIT_BASELINE`; conditional jobs (e.g. `qa.yml` integrated-browser/integrated-simulation) read as `skipped` when legitimately not run, and a skipped required job is `HOLD` (no rationale mechanism yet).
* `strictProtection` needs `required_pull_request_reviews`; branch `chatgpt/integrated-alpha` currently has no branch protection (HTTP 404), so every merge command blocks until the owner configures it.
* The controller's lock directory lives in the OS temp folder and can go stale after a crash (fail-closed: it must be removed by a person).
* The proof artifact does not yet contain the combined *tree* (the evidence report reads it from the commit API).
