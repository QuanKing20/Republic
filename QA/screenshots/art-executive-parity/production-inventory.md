# Executive production actions: L, L2 and the observer

Reference: the shipped `vX()` in `src/govui.js` and the handlers in `src/exec.js`/`src/govui.js`. This is the
integration inventory, not a claim that `src/screens.js` has been replaced. `material-dec9/production-inventory.md`
records the gap as it stood for L; this records what L2 closed.

| Production action | Handler | L (19174101) | L2 | How it is proved |
|---|---|---|---|---|
| Open a decision, choose an option | `inboxAct(id,opt)` | yes | yes | queue −1, item resolved |
| Move an appropriation ±4% | `bSet(k,±1)` | yes | yes (shipped desk) | one area changed |
| Submit / renegotiate the budget | `bSubmit()` | no | **yes** | state → talks |
| Accept a chamber demand | `bAccept(i)` | no | **yes** | demand list −1 |
| Fiscal consequence of the request | `budFiscal`, shipped `budH` | no | **yes** | shipped panel |
| Sign / veto a bill | `setAct('x<id>',1/0)` | no | **yes** | `G.act` set, one control each |
| Nominate a secretary | `xNom(nid,i)` | no | **yes** | picks −1 |
| Staff-nominate all vacancies | `xNomAll(l)` | no | **yes** | picks → 0 |
| Dismiss a head | `xFire(l,id)` | no | **yes** | head cleared |
| Issue an order (one slot) | `xOrder(k,a)` | no | **yes** | orders +1, slot −1 |
| Revoke an order | `xRevoke(id)` | no | **yes** | active −1 |
| Order legal authority | `ordAuth` via `ordsH` | no | **yes** | meter per order |
| Legislative program | `progH(l)` | no | **yes** | shipped panel |
| Oversight / probes | `probesH()` | no | **yes** when present | shipped panel |
| Emergency in force | `emOn(l)` | no | **yes** when present | card |
| Courts | `tab='Courts'` | no | **yes** | tab changed |
| Programme / legislature | `tab='Legislature'` | no | **yes** | tab changed |
| Section jumps | `revealWorkspaceSection(...)` | no | **relocated** | the four sections exist; desk jump tested |
| Person dossier | `openPro(id)` | yes | yes | `PRO` set |
| Agency performance/staffing/morale | `a.perf/stf/mor` | yes | yes | roster + panel |
| Backlog / court setbacks | `a.bk`, `a.ov` | no | **no** | only on the shipped cabinet tile |
| Budget chamber tally detail | `B.tally`, `T.ch` | no | **yes** | shipped desk |
| Confirmation vote on a nominee | inbox `cvote` | no | n/a | the legislature's interaction, not the desk's |

## Roles

| Variant | Shipped | L2 / LO |
|---|---|---|
| President in office | `exLv()==="F"`, `president-office`, federal desks | **L2**, one reading column, sticky register |
| Governor in office | `l="S"`, `governor-office`, state desks | **L2**, two-sheet spread, register band |
| Observer | `vX()` observe branch, read-only | **LO**, dossier, no parchment, no executive action |
| Acting heads | vacancy medallions, “Acting head only” | both desks state it and offer the nomination surface |
| Confirmed heads | portrait, role, performance | portrait opens the dossier; dismissal beside it |

## Known gaps for the integration change

- `a.bk`/`a.ov` (backlog, court setbacks) are not on L2's roster; they remain on the shipped cabinet tile.
- The governor's state-federal dispute card (`disp`) is presented through `probesH()`/inbox, not a dedicated
  panel.
- No signature of a bill that arrived with a conference report is exercised in the current fixture set.
- Production would still need the shared semantic token layer from PR #187 before these styles are wired to
  the shipped renderer; L2 deliberately keeps its own scoped stylesheet.
