# Production Executive actions vs direction L

Reference: `src/govui.js` `vX()` (Executive workspace), `cabWallH`, `nomH`, `progH`, `budH`, `ordCatH`,
`ordsH`, `probesH`, `sigRowH`, `execRailH`, and the handlers in `src/exec.js`. L is a prototype; this
inventory is the integration gap, not a claim that L replaces the shipped screen.

| Production action | Handler / source | In L? | Note |
|---|---|---|---|
| Open a decision and choose an option | `itemH` → `inboxAct(id, opt)` | **Yes, 6/6** | Full body, reasons and every option; production labels/handlers match. |
| Move an appropriations area ±4% | `bSet(k, ±1)` | **Yes** | 0 → +1 → 0 measured. |
| Submit / negotiate the budget, accept chamber demands | `bSubmit`, `bAccept`, `B.dem`, `B.tally` | No | L shows the request and a Would pass/fail stamp only. |
| Read the fiscal consequence (federal/state) | `budFiscal`, `budH` | No | Only the step note is present. |
| Sign or veto a bill awaiting signature | `sigRowH` → `setAct('x'+id, 1/0)` | No | Bills are counted in “On the record”; no signature surface. |
| Nominate a cabinet secretary | `nomH` → `xNom`, `xNomAll` | No | Vacancies show an acting-head medallion, no nominee choice. |
| Dismiss a department head | `cabWallH` → `xFire` | No | Portrait opens the profile only. |
| Issue an executive order | `ordCatH` → `xOrder`, one schedule slot | No | Order count only. |
| Revoke an order / see its legal authority | `ordsH` → `xRevoke`, `o.au`, `o.bs` | No | Count only; no authority meter. |
| Work the legislative program / bill desk | `progH`, `progH` row → `G.foc`, `tab='Legislature'` | No | No program section. |
| Open the courts | `execRailH` → `tab='Courts'` | No | No litigation action. |
| Investigate/probe responses; emergency powers | `probesH`, `E.pr`, emergency card | No | Not modelled in L. |
| Open a person's dossier | `openPro(id)` | **Yes** | Cabinet portraits are buttons. |
| Agency performance, staffing, morale, money | `cabWallH`, `a.perf/stf/mor/bud` | **Yes** | In the rail and the department review. |
| Backlog / court setbacks | `cabWallH` (`a.bk`, `a.ov`) | No | Not shown. |
| Section jumps | `revealWorkspaceSection('exec-orders'/'exec-budget'/'exec-program')` | Partial | L has an inline `#exec-budget`; no order/program desks exist in the prototype. |

## Role and level variants

| Variant | Production | L |
|---|---|---|
| Federal President in office | `exLv()==="F"`, `president-office` plate, federal budget/orders | **Yes** (evidence) |
| Governor in office | `l="S"`, governor's-office plate, state budget/orders | No: `data()` and the plate are hard-coded to `F`. |
| Not in office (observer) | `vX()` observe branch, cabinet read-only | No: L assumes the desk is the player's. |
| Acting heads | vacancy medallions and “Acting head only” | **Yes** |
| Confirmed heads | portrait, role, performance | **Yes** |

Production integration would therefore need: a level parameter and the matching scene, the signature
desk (sign/veto), a nomination surface, `xFire`/`xOrder`/`xRevoke` affordances, budget submission and
negotiation, the program, and the observer branch. Until then, L is a composition candidate, not a
replacement for `src/screens.js`.
