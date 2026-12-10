# Executive desk (preview) — opt-in integration evidence

The accepted L2 Executive desk, shipped on the current integrated-alpha revision behind a player setting.
Runner: `node tools/qa/art-director/integration-optin.js` · Tests: `node --test tests/executive-optin.test.js`

- **Base:** `chatgpt/integrated-alpha` `f933a28c250175a2d8c5ee59f637806b294396a9`.
- **Design of record:** `tools/qa/art-director/prototypes/executive.js` at `8cb41169`, byte-unchanged (blob in the
  evidence), with its stylesheet. The shipped copy is `src/exdesk.js` / `src/exdesk.css`.
- **Switch:** Settings → Display → **Executive desk (preview)** (`ST.ex2`, stored in `rpsSet`, default `0`).
  The shipped Executive screen is what everyone sees until they turn it on.

## What was reconciled

The L2 line was built on an Executive desk (`vX` with masthead plates, cabinet wall, signature rows) that the
integrated game does not have: alpha's `vX` is the earlier screen. The integration therefore ports the L2 layer only,
as an overlay that draws its own page; `src/govui.js` is not rewritten and no shipped screen references the preview.
Two helpers existed only in the L2 lineage:

- `sigRowH` (the shipped signature row) → the copy carries `xpSigRow` with the same markup and the same Sign/Veto
  handlers, because the integrated game has no such function.
- `setAct` on this base records the pen decision in `G.act` and the quarter carries it out; the preview calls exactly
  that handler, so a signature acts through the same path as the shipped desk.

## The four critic refinements (all in this candidate)

1. The desk index no longer skips **04 · Appointments**; it reads 02, 03, 04, 05, 06.
2. The Governor's queue sits beside the first sheets from 1200 px, not below them.
3. A short signature sheet keeps its own height (`align-items: start`) instead of stretching to the taller one.
4. Queue titles wrap in full instead of ending in an ellipsis.

## Measured

| | Result |
|---|---|
| Default screen | shipped desk, `data-exp` absent, switch reads off |
| Enable by real pointer | setting persisted to `rpsSet`, desk mounted |
| Roles × widths | President, Governor (`role-pres`/`role-gov`), observer dossier (`LO`) at 1440×900 and 1920×1080 |
| Composition checks | kicker text, role class, heading, seven numbered sections in order, desk index 02–06 |
| Layout | 0 px sideways overflow; queue beside desk in every office; Governor sheets level but not stretched |
| Contrast | 0 text nodes below AA in every view |
| Handlers | 0 undefined handler names; 0 controls without a box |
| Interactions | budget step, signature (recorded in `G.act`), decision, queue jump, courts link — all act on the model |
| Focus / scroll | both restored after a re-render (260 px column, same control focused) |
| Navigation | leaving Executive removes the desk; returning draws it again |
| Quarter | Q1 2028 → Q2 2028, desk still mounted |
| Role transition | President → out of office → dossier; back → desk |
| Persistence | setting survives a reload; save reloads and re-saves byte-identically (1,233,490 characters) |
| Fallback | switch off restores the shipped screen and clears `--exl2-top`; switch on draws it again |

13 captures: shipped and preview for three roles at two widths, plus the scrolled Governor signature spread.

## Remaining weaknesses

1. The preview draws the Executive tab only; every other screen is the shipped one. That is the point of an opt-in,
   but it means a player sees two visual languages when it is on.
2. On this base the pen is asynchronous (decision recorded, quarter executes), so the signature interaction is proven
   by the recorded decision, not by a law appearing before the next quarter.
3. One seed and one state per role (`sd 21`, six quarters, Ohio). Save recovery is one real save, not a matrix.
4. The observer dossier always describes the *state* administration; a federal observer is not separately designed.
5. Contrast is measured on solid surfaces; text over the painted scene band is not sampled.
6. The preflight runner and adapter from `8cb41169` are kept for provenance; they are not the shipped path.
7. Independent artistic acceptance of this integration is still Freebuff 2's, not this lane's; nothing is merged and
   the default is unchanged.
