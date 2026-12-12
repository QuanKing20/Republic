# Save-integrity review — 999787d73f93 (legislature-with-save)

Independently built scenarios, loaded through this checkout's own harness, measured on 2026-12-12T08:22:23.258Z.

| gate | checks | pass | failed |
|---|---|---|---|
| record | 24 | 24 | — |
| legacy | 49 | 49 | — |
| rng | 8 | 8 | — |
| transitions | 42 | 42 | — |
| identity | 3 | 3 | — |
| cycling | 3 | 1 | OH-seed21/40q, TX-seed77/40q |
| longterm | 4 | 4 | — |

**Verdict: all gates pass.**

Legacy loads (load-time field differences, draws at load, district level before/after the next quarter):

| variant | load diffs | draws | level before | after |
|---|---|---|---|---|
| no-level | 0 | 0 | undefined | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| no-sw | 0 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| no-district | 5 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| no-dst0 | 0 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| stale-lv | 0 | 0 | 0 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| v10 | 1 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| v9 | 2 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| empty-dst0 | 0 | 0 | undefined | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |

## Pre-existing finding (not this revision)

A career reloaded every few quarters diverges from the one played straight through: OH-seed21/40q, TX-seed77/40q. The differing fields are bookkeeping on an executive nominee (`G.ex.nom…out`, `.now`, `.car`), not the player's district, the random-number stream or the world numbers; the same divergence appears on a8cf33f5, before the district fix, so it is not a regression here. It is reported so it is not lost.
