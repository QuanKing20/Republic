# Political acceptance hardening · 13 December 2026

**Independent review required.** [Draft #217](https://github.com/QuanKing20/Republic/pull/217) adds evidence validation to the existing six mandatory careers. The holdout diagnostic passed. The inherited Ohio 8 veto still blocks deterministic acceptance. No approval or substitution is implied.

| Provenance | Revision |
|---|---|
| Base work/political-shadow-206 | 53d2620b74f30faf434df04aa1d1fa345883a5f9 |
| [Registered cases and decision rule](https://github.com/QuanKing20/Republic/blob/6a62ccbbd0f6b74663db9347c3e8c49fea0766ac/tools/qa/political/holdout.json) | 6a62ccbbd0f6b74663db9347c3e8c49fea0766ac |
| Tooling and holdout runner | d6b75b6362e140ae88a8cfbfc33584e4b22cae4f |
| Hosted PR checkout | d6e90aaa9080f7aa6d74a142070b7bc1934e5e56 |
| Identical file tree at both checkouts | 09cd5951d63874e18c6f88d8cf0594750a910d0e |
| Previous [36-case evidence](https://github.com/QuanKing20/Republic/blob/477b35816b20eea1f1560010ffe19c946713a535/docs/political-shadow/raw.json) | 477b35816b20eea1f1560010ffe19c946713a535 |

## Fresh paired-state sample

[Raw captures](raw.json) · [Scored outcomes](report.json) · [80 local tests](tests.txt) · [Prior sample replay](replay.json)

Linux, Node 24, headless Chromium 149, 1440 × 900, four workers. The runner used the existing citizen setup and Playwright actions, once per case with no retry or intervention. Batch time 149.971 seconds. The exact revision replay produced identical scores. No holdout output was used to change the classifier.

| Seed | Mode | California | Ohio |
|---|---|---|---|
| 101 | Original | Signed | Governor veto sustained |
| 102 | M1 | Signed | Hearing declined repeatedly |
| 103 | M2 | Signed | Senate markup refused after hearing waiver |
| 104 | Original | Signed | Hearing declined repeatedly |
| 105 | M1 | Signed | Signed |
| 106 | M2 | Signed | Sponsor lost office |

All seven signed paths showed the full capability chain. Five political losses received no release success credit. No recorded automation failure, unresolved path or contradiction occurred in the clean sample. This deliberately small cohort covers two states and a single party. It cannot establish general balance, rule coverage outside these chambers or the sensitivity of the classifier to every possible defect.

## Negative controls

[Supplementary challenge script](challenge.cjs) · [All challenge results](challenges.json). These extra mutations were designed after registration. They change only copies of evidence. The permanent suite separately contains 22 new tests and the prior 58 controls. Original test assertions were retained against the frozen contract, with new tests exercising the public entry point. Reference anchors project prior captured data, retaining only quarter fields needed for validation.

| Classification of 81 damaged observations | Prior contract | Candidate |
|---|---:|---:|
| Success | 35 | 0 |
| Political defeat | 13 | 0 |
| Interaction failure | 12 | 12 |
| Coverage gap | 21 | 27 |
| Integrity failure | 0 | 42 |

The 81 cases include three changes per career, six per signed career and three additional veto changes. All 81 matched their expected rejection categories. The improved checks use elected membership, corroborate narrative and roll call, require hearing completion or an evidenced Senate waiver, and check chamber order, conference and override outcomes. An integrity failure identifies contradictory observations. Investigate the trace before attributing it to a gameplay defect.

The previous 36 observations retained all original classifications. The six #204 cases still pass. The six #206 cases still fail collectively. The original policy and the new career-contract.js have Git blob 49ee215f4aeaf9f8bfe469f1c6a2fc0de615b5c9. No game, assets, workflows or #216 changes.

## Reproduction

From the exact tooling checkout follow [runner instructions](https://github.com/QuanKing20/Republic/blob/d6b75b6362e140ae88a8cfbfc33584e4b22cae4f/tools/qa/political/README.md). To check the saved results without running another career, put this evidence directory at ../evidence and run the following from the tooling root.

~~~sh
node ../evidence/challenge.cjs ../evidence/raw.json > /tmp/challenges.json
cmp /tmp/challenges.json ../evidence/challenges.json
node --test tests/career-gate.test.js tests/political-shadow.test.js tests/political-hardening.test.js
~~~

## Hosted checks

[Run inventory, shard counts and career summary](hosted.json). Four regression shards recorded 1,477 passes, zero failures and one skip. The shard lacked Playwright. The [local nominee browser suite](nominee.txt) passed both tests including five save/load cycles. The local tracked-tree secret scan found zero issues. History was outside that scan.

[Career interface](https://github.com/QuanKing20/Republic/actions/runs/49128708814) remains **red**. Visual atlas passed. The browser job recorded three CA 12 successes and three OH 8 political defeats in Chromium 160. The hosted summary reports classification only. Veto attribution comes from replay of the previous evidence. The holdouts ran locally. They cannot satisfy the six required cases.

The career failure also skipped the subsequent hosted nominee step. Five optional workflows were skipped. No separate integration or security workflow result is claimed.

- [tests](https://github.com/QuanKing20/Republic/actions/runs/49128709881) passed
- [windows-compatibility](https://github.com/QuanKing20/Republic/actions/runs/49128708578) passed
- [repository-audit](https://github.com/QuanKing20/Republic/actions/runs/49128708976) passed
- [qa](https://github.com/QuanKing20/Republic/actions/runs/49128708680) passed
