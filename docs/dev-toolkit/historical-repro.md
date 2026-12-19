# Historical defect reproduction

Revision: `8172feb76`  Node v26.14.0

| Defect | Old revision | Signature on old sources | Steps → minimised | Control signature | Verdict |
|---|---|---|---|---|---|
| lg-federal-overcount | `e496023aa` | `SIG:lg-context-counts-federal(2 of 2)` | 4 → 2 | none (healthy) | reproduced, negative control passes |
| lg-conf-overstates | `e496023aa` | `SIG:lg-conf-weight(0.33!=0.25 for 6 competitors)` | 4 → 2 | none (healthy) | reproduced, negative control passes |
| twelve-quarter-missing | `cf181b79b` | `SIG:twelve-quarter-check-missing(lgTwelve,npcLawTwelve)` | 1 → 0 | none (healthy) | reproduced, negative control passes |
