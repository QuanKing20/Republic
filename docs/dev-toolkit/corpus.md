# Corpus of real gameplay failures

Revision: `f26cc9467`  Node v26.14.0

5 of 5 real defects reproduced with a stable signature (100%), 3 reduced, 5 clean on the control tree. Median case 3104 ms.

| Defect | Revision with the defect | Signature | Steps → minimised | Control |
|---|---|---|---|---|
| lg-federal-overcount | `e496023aa` | `SIG:lg-context-counts-federal(2 of 2)` | 4 → 2 | clean |
| lg-conf-overstates | `e496023aa` | `SIG:lg-conf-weight(0.33!=0.25 for 6 competitors)` | 4 → 2 | clean |
| twelve-quarter-missing | `cf181b79b` | `SIG:twelve-quarter-check-missing(lgTwelve,npcLawTwelve)` | 1 → 0 | clean |
| governor-fixed-anchor | `f96da5f1f^` | `SIG:gov-anchor(mean 46.80 at national u 10)` | 3 → 3 | clean |
| district-reload-rewrite | `9639505b0^` | `SIG:load-rewrote-district(lv 4)` | 4 → 4 | clean |

The synthetic fault-injection scenario is not part of this rate. Cases are committed scenario modules, not JSON from a user's machine.
