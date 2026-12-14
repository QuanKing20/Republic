# Work scheduler benchmark

Machine: 16 cores, 15805 MB RAM (4574 MB free at start, 4502 MB after fixed width 8, 4478 MB after the budget-4 plan), Node v26.14.0. Scheduler retained heap +890 KB.

| Plan | Jobs | Wall time | Peak concurrent |
|---|---|---|---|
| Fixed width 8, no scheduler | 24 | 883 ms | 8 |
| Scheduler, budget 4 | 24 | 1680 ms | ≤ 4 (budget) |
| Scheduler, budget 4 → 2 | 24 | 1695 ms | ≤ 2 after the drop |

Contention (24 jobs, each allocating 300 MB and holding it briefly): fixed width 8 held about 2726 MB at once (peak 8 jobs, 2236 ms); the scheduler at budget 4 held about 1363 MB (peak 4 jobs, 3299 ms). The cap buys bounded memory, not speed.
Duplicates: 24 submissions, 8 executed, 16 joined a running/pending job; a repeat of the whole plan executed 0 and skipped 24 from the journal.
Recovery: one interrupted entry seen, 1 re-executed, journal status `done`.

- Work is a fixed 220 ms spawn per job; it measures scheduling and process churn, not a real test suite.
- Peak concurrency for the scheduler is read from its own state; fixed width is counted by the parent loop.
- RSS of children is not sampled on Windows (no /proc); no claim is made about peak RAM there.
- Wall times include Node startup (~40 ms per job) and are noisy on a shared machine.
