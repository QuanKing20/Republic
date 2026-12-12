# Hosted verification

| Workflow | Frozen #204 | Candidate #205 |
|---|---|---|
| portrait-preview | [success · 49021583506](https://github.com/QuanKing20/Republic/actions/runs/49021583506) | [success · 49027581961](https://github.com/QuanKing20/Republic/actions/runs/49027581961) |
| codeql | [success · 49021583555](https://github.com/QuanKing20/Republic/actions/runs/49021583555) | [success · 49027582074](https://github.com/QuanKing20/Republic/actions/runs/49027582074) |
| career-interface | [success · 49021583683](https://github.com/QuanKing20/Republic/actions/runs/49021583683) | [success · 49027581964](https://github.com/QuanKing20/Republic/actions/runs/49027581964) |
| windows-compatibility | [success · 49021583503](https://github.com/QuanKing20/Republic/actions/runs/49021583503) | [success · 49027582037](https://github.com/QuanKing20/Republic/actions/runs/49027582037) |
| qa | [success · 49021583669](https://github.com/QuanKing20/Republic/actions/runs/49021583669) | [success · 49027582052](https://github.com/QuanKing20/Republic/actions/runs/49027582052) |
| tests | [success · 49021583635](https://github.com/QuanKing20/Republic/actions/runs/49021583635) | [success · 49027582063](https://github.com/QuanKing20/Republic/actions/runs/49027582063) |
| integration-gate | [success · 49021583513](https://github.com/QuanKing20/Republic/actions/runs/49021583513) | [success · 49027581981](https://github.com/QuanKing20/Republic/actions/runs/49027581981) |
| secret-scan | [success · 49021583691](https://github.com/QuanKing20/Republic/actions/runs/49021583691) | [success · 49027581968](https://github.com/QuanKing20/Republic/actions/runs/49027581968) |
| repository-audit | [success · 49021583511](https://github.com/QuanKing20/Republic/actions/runs/49021583511) | [success · 49027581990](https://github.com/QuanKing20/Republic/actions/runs/49027581990) |

Skipped optional workflows are excluded. Regression totals across four #205 workers were 1,385 passed, zero failures, one skipped. The five-cycle nominee save test required Playwright and passed separately in the real-interface job with no skips. The six accepted citizen-to-signature cases used CA seed 12 and OH seed 8, across three Legislature modes. Times ranged from 53.834 to 57.003 seconds per case.

[Endurance](endurance.json) observed eight successful checkpoints on OH seed 8. At quarter 160 the runner reported 5,693 KB raw and 965 KB packed, 50 ms save and 147 ms load. Reload differed on zero stored fields. Eight more quarters stayed equivalent. Single runner measurements are not hardware guarantees.

[Regression job counts](regression.json) · [Frozen proof](integration-204.json) · [Candidate proof](integration-205.json)

The [distributed proof](distributed-proof.json) verifies eight shards on the combined tree. 104 careers covered 4,160 quarters, 18 strategies and six states. The browser report covers 15 tabs, dialogs, focus, wizard and negotiations. The 1440px explorer could not click two controls per role and lost track of others after navigation. Coverage is incomplete.

## Findings shared by both hosted reports

The same ten low-severity IDs and titles appeared on both revisions. The two labeled new are relative to the QA backlog. No added finding ID appeared on #205. No balance change or dedicated mobile work was made.

- QA-55a4f2 · LOW · repository · Stale terminology or style-guide violation in player-facing text
- QA-7285b0 · LOW · repository · Stale terminology or style-guide violation in player-facing text
- QA-0af555 · LOW · interface · Touch target too small
- QA-3c56ee · LOW · interface · Text too small to read
- QA-dacdc4 · LOW · interface · Text too small to read
- QA-ce1675 · LOW · interface · Text too small to read
- QA-f54d64 · LOW · interface · Text too small to read
- QA-918259 · LOW · balance · Elections are almost never lost with the "legislator" strategy
- QA-c43bfa · LOW · balance · Elections are almost never lost with the "organizer" strategy
- QA-30dff2 · LOW · text · Repetitive inbox and news text (strategy "legislator")
