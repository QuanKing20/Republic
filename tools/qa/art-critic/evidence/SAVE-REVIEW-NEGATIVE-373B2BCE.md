# Save-integrity review — 373b2bce8737 (legislature-block-fix-without-the-save-correction)

Independently built scenarios, loaded through this checkout's own harness, measured on 2026-12-12T08:07:59.695Z.

| gate | checks | pass | failed |
|---|---|---|---|
| record | 24 | 20 | pres/bytes, pres/district, gov/bytes, gov/district |
| legacy | 49 | 44 | no-level/kept, no-sw/kept, no-dst0/kept, stale-lv/kept, empty-dst0/kept |
| rng | 8 | 2 | OH-seed21/draw-sequence, OH-seed21/quarter-state, TX-seed77/draw-sequence, TX-seed77/quarter-state, CA-seed149/draw-sequence, CA-seed149/quarter-state |
| transitions | 42 | 42 | — |
| identity | 3 | 3 | — |
| cycling | 3 | 1 | OH-seed21/40q, TX-seed77/40q |
| longterm | 4 | 4 | — |

**Verdict: 17 checks fail.**

Legacy loads (load-time field differences, draws at load, district level before/after the next quarter):

| variant | load diffs | draws | level before | after |
|---|---|---|---|---|
| no-level | 8 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| no-sw | 8 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| no-district | 8 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| no-dst0 | 8 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| stale-lv | 8 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| v10 | 8 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| v9 | 8 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |
| empty-dst0 | 8 | 0 | 1 | {"lv":1,"nm":"all of Ohio","sw":1,"match":true} |

## Failures

- record/pres/bytes: {"differingFields":8,"first":["G.leg[0].dl: -0.6729735043154914 -> 0","G.leg[0].ar: \"inner\" -> \"outer\"","G.leg[0].dst.ar: \"inner\" -> \"outer\""]}
- record/pres/district: {"before":{"dl":-0.6729735043154914,"ar":"inner","dst":{"ar":"inner","dl":-0.6729735043154914,"inc":1.12,"ind":5,"nm":"Maple Heights","no":66},"dst0":{"ar":"inner","dl":-0.6729735043154914,"inc":1.12,"ind":5,"nm":"Maple Heights","no":66},"hm":-8},"after":{"dl":0,"ar":"outer","dst":{"ar":"outer","dl"
- record/gov/bytes: {"differingFields":8,"first":["G.leg[0].dl: 0.43684904118805257 -> -5.6","G.leg[0].ar: \"inner\" -> \"outer\"","G.leg[0].dst.ar: \"inner\" -> \"outer\""]}
- record/gov/district: {"before":{"dl":0.43684904118805257,"ar":"inner","dst":{"ar":"inner","dl":0.43684904118805257,"inc":1.09,"ind":6,"nm":"Parkview","no":99},"dst0":{"ar":"inner","dl":0.43684904118805257,"inc":1.09,"ind":6,"nm":"Parkview","no":99},"hm":-5.6},"after":{"dl":-5.6,"ar":"outer","dst":{"ar":"outer","dl":-5.6
- legacy/no-level/kept: {"loadDiffs":["G.leg[0].dl: -0.6729735043154914 -> -8","G.leg[0].ar: \"inner\" -> \"outer\"","G.leg[0].dst.ar: \"inner\" -> \"outer\""]}
- legacy/no-sw/kept: {"loadDiffs":["G.leg[0].dl: -0.6729735043154914 -> -8","G.leg[0].ar: \"inner\" -> \"outer\"","G.leg[0].dst.ar: \"inner\" -> \"outer\""]}
- legacy/no-dst0/kept: {"loadDiffs":["G.leg[0].dl: -0.6729735043154914 -> -8","G.leg[0].ar: \"inner\" -> \"outer\"","G.leg[0].dst.ar: \"inner\" -> \"outer\""]}
- legacy/stale-lv/kept: {"loadDiffs":["G.leg[0].dl: 4.5 -> -8","G.leg[0].ar: \"inner\" -> \"outer\"","G.leg[0].dst.ar: \"inner\" -> \"outer\""]}
- legacy/empty-dst0/kept: {"loadDiffs":["G.leg[0].dl: -0.6729735043154914 -> -8","G.leg[0].ar: \"inner\" -> \"outer\"","G.leg[0].dst.ar: \"inner\" -> \"outer\""]}
- rng/OH-seed21/draw-sequence: {"same":false,"firstDiff":{"quarter":7,"live":"8909,0.9838707528542727,0.5636250383686274,0.164529089583084,0.08847582247108221,0.13516458962112665,0.9017263762652874]","reloaded":"8413,0.5067346054129303,0.4352400309871882,0.843521123053506,0.13261130871251225,0.30303973820991814,0.9050245562102646
- rng/OH-seed21/quarter-state: {"firstDifferingQuarter":1,"diffs":["G.S.AL.pop: 5.011374853758604 -> 5.012352993442576","G.S.AL.w: 74.55391165735041 -> 75.82205220571514","G.S.AL.u: 8.942600941088362 -> 6.311628066076413","G.S.AL.inv: 0.9673072484044334 -> 0.9609875401556845","G.S.AL.h: 5.775431453668129 -> 5.676993201407463"]}
- rng/TX-seed77/draw-sequence: {"same":false,"firstDiff":{"quarter":1,"live":"927,0.5656698457896709,0.7094514339696616,0.33131913444958627,0.6039411153178662,0.17279147170484066,0.8694507277105004]","reloaded":"201,0.04195865523070097,0.1321848512161523,0.23369443812407553,0.3370702564716339,0.9517351053655148,0.9859582495409995
- rng/TX-seed77/quarter-state: {"firstDifferingQuarter":1,"diffs":["G.S.AL.pop: 5.022779033207624 -> 5.020892324101053","G.S.AL.w: 67.87586510552148 -> 66.72860567413898","G.S.AL.u: 6.315429513387278 -> 5.799832423779157","G.S.AL.inv: 0.9974583494381529 -> 0.9810132433131851","G.S.AL.h: 5.801909450265095 -> 6.051821063411735"]}
- rng/CA-seed149/draw-sequence: {"same":false,"firstDiff":{"quarter":3,"live":"8134,0.9630786937195808,0.7048892469611019,0.5733363542240113,0.6329411575570703,0.03541447571478784,0.5589890198316425]","reloaded":"1,0.14040275453589857,0.4465257185511291,0.7630815072916448,0.05782765056937933,0.11427127872593701,0.07208287506364286
- rng/CA-seed149/quarter-state: {"firstDifferingQuarter":1,"diffs":["G.S.AL.pop: 5.132527679486348 -> 5.136030502859018","G.S.AL.w: 77.60882444840837 -> 78.73229171476694","G.S.AL.u: 3.2450409016692254 -> 3.3142785613596546","G.S.AL.inv: 1.0703766068503653 -> 1.033415094859271","G.S.AL.h: 4.676968692972648 -> 4.649142304991714"]}

## Pre-existing finding (not this revision)

A career reloaded every few quarters diverges from the one played straight through: OH-seed21/40q, TX-seed77/40q. The differing fields are bookkeeping on an executive nominee (`G.ex.nom…out`, `.now`, `.car`), not the player's district, the random-number stream or the world numbers; the same divergence appears on a8cf33f5, before the district fix, so it is not a regression here. It is reported so it is not lost.
