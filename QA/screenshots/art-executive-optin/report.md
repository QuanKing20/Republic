# Executive desk (preview) — opt-in integration evidence

The accepted L2 Executive desk, shipped on the current integrated-alpha revision behind a player setting.
Runner: `node tools/qa/art-director/integration-optin.js` · Tests: `node --test tests/executive-optin.test.js`

Re-measured 2026-12-16 on the CHAMBER 09 `src/menu.js` tab-scroll correction. The measured source blobs,
captures and exact figures are recorded in `evidence.json` and `resilience.json`.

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
| Persistence | setting survives a reload; save reloads and re-saves byte-identically (1,244,075 characters) |
| Fallback | switch off restores the shipped screen and clears `--exl2-top`; switch on draws it again |

13 captures: shipped and preview for three roles at two widths, plus the scrolled Governor signature spread.

## Resilience and production readiness (second runner)

`node tools/qa/art-director/optin-resilience.js` · `QA/screenshots/art-executive-optin/resilience.json` ·
`node --test tests/executive-optin-resilience.test.js`

The adapter snapshots the shipped markup, builds the preview off the page, verifies that a preview root arrived after
the swap, and restores the snapshot and clears `data-exp` / `--exl2-top` on any failure. Failures are injected through
`EXVIEW.hooks` and by replacing `EXPROTO.renderString`, not through a test-only branch in the game.

| | Result |
|---|---|
| Injected failures | 5/5 restored the shipped screen: throw before the build, empty markup, markup with no root, throw during the swap, throw after a successful swap |
| Restored page | `data-exp` absent, `--exl2-top` cleared, controls present, 0 undefined handlers, desk returns when the injection stops |
| Matrix | 27/27: seeds 21/7/55 × OH/TX/NE × President/Governor/out of office; 0 px overflow, 0 boxless controls, 0 undefined handlers |
| Legislation | President and Governor: signed bill `law` in the law book after the quarter; vetoed bill `dead` with a `veto` history entry |
| Contrast over painted plates | 44–45 boxes photographed per frame at 1440 and 1920 (both offices); worst 5.27:1; 0 below AA |
| Keyboard | Tab reaches 6 desk controls, all with a visible focus ring; Enter changes a budget step and follows a queue link to its anchor |
| Switch | off persists to `rpsSet`, restores the shipped screen; on draws the desk again |
| Saves | setting and career survive a reload (1,105,241 characters); a save made after a law is enacted reloads and re-saves identically (1,183,814 characters) |

How the contrast figure is obtained: the ink of every painted text node is made transparent, the node is scrolled to
the middle of the screen with a direct `scrollTop` write, its rectangle is read again after the scroll, a hit test at
the box centre rejects anything covered, and the median plate inside the box is compared with the CSS ink. Earlier
passes that measured coordinates taken before an animated scroll reported a cream memorandum as 1:1 on dark navy;
those were measurement errors and are recorded in this file's history rather than fixed by loosening the threshold.

## Remaining weaknesses

1. The preview draws the Executive tab only; every other screen is the shipped one. That is the point of an opt-in,
   but it means a player sees two visual languages when it is on.
2. On this base the pen is asynchronous (decision recorded, quarter executes), so the signature interaction is proven
   by the recorded decision, not by a law appearing before the next quarter.
3. The first runner still uses one seed and one state per role; the resilience matrix covers seeds 21/7/55 × OH/TX/NE ×
   three roles at three quarters, without the full six-quarter arc.
4. The observer dossier always describes the *state* administration; a federal observer is not separately designed.
5. Contrast is sampled on 44–45 painted boxes per frame, not every node; the median plate is used, with the tenth
   percentile recorded, so a small darkened corner inside a large box could still be averaged out.
6. The preflight runner and adapter from `8cb41169` are kept for provenance; they are not the shipped path.
7. Independent artistic acceptance of this integration is still Freebuff 2's, not this lane's; nothing is merged and
   the default is unchanged.
8. The Governor fixture's save reshapes district data on load on this base both with the preview on and off (the
   runner measures the pair); it is not caused by the preview and is tracked separately.
9. A veto overridden by the chamber is handled by the runner's assertion branch, but no fixture produced an override,
   so that path is untested end to end.
