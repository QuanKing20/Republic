# Career action parity (2026-12-15)

Base: #283 `aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df` (named in the #65 queue). Work's investigation in #275 (`e917ea08`) is the starting evidence.
Branch `claude/career-action-parity-1215`. No election outcome, threshold, seed, funding rule or existing test was changed. The frozen gate
(`tests/career-holdout.test.js`) and `tools/qa/play/bot.js` are untouched baselines.

## Answer

1. **The failure reproduces** on #283: `node --test tests/career-holdout.test.js` fails `career-holdout.test.js:43`, 1 of 5 careers hold an office at quarter 64
   (only grassroots/VT). The four others end as private citizens.
2. **The scripted player does act differently from a real player after a primary defeat.** After a lost primary the Elections screen closes the campaign tools, and no
   screen in any state offers "Raise money", ad, or field-work buttons. The scripts keep calling `fund()`, `adBuy()` and `fieldBuy()` anyway because `Bot.state().camp`
   is `G.camp && !G.camp.dead`, which stays true for a lost primary until November. On the gate's careers every refused call happens in the lost-primary window
   (`ph=gen out=primary filing=false`). A direct call spends a schedule slot and cash and consumes random numbers, so the world drifts from that quarter on.
3. **That mismatch is not what decides the gate.** One unused random draw also moves the same career (control below), and across 40 paired careers the UI-enforced play
   holds an office exactly as often as direct play (24/40 vs 23/40). The 1-of-5 reading is one draw of a high-variance five-career panel (7 of 8 panels pass 2-of-5 under direct play).
4. **One genuine player-facing defect was found and fixed** (below): carrier decisions for the other chamber never reached the Office desk.

## Method (new, isolated, QA-only; no game state edited)

- `tools/qa/play/ui-surface.js` renders every main screen to HTML with the game's own view functions (no DOM), parses every `onclick` control and its disabled state, and
  walks the candidacy screen's state space (open/closed, each office selected, declaration prompt). `assertPure()` proves a scan changes neither the saved game nor `R` (tested).
- `tools/qa/play/ui-guard.js` wraps the player-action functions (`fund adBuy fieldBuy outreach prepDebate appear askEnd hqHire balDrive sound setRun inboxAct sxDo`) only
  during a strategy's turn. `shadow` lets the call through and records whether a matching enabled control existed; `enforce` refuses it. `setRun` requires `cdFile(k)`.
- `tools/qa/play/parity.js` plays one career three ways (direct, shadow, enforce); `parity-ensemble.js` does it for a matrix plus a random-draw control.
- Replay: `node tools/qa/play/parity.js --strategy=chaos --st=TX --pt=R --sd=302 --q=64`; `node tools/qa/play/parity-ensemble.js --seeds=8 --q=64 --workers=3 --perturb=TX302`.

## Evidence

**Texas 302 (chaos), same seed, same strategy:** `tx302-paired.json`.

| mode | holds office at Q64 | won/lost | lost races |
|---|---|---|---|
| direct (the gate) | no (citizen) | 4/4 | pres Q7, gov Q15, seat Q23, seat Q63 |
| shadow | no (identical to direct; trajectory equal quarter by quarter) | 4/4 | same |
| enforce | yes (State House) | 5/2 | pres, gov |

Shadow records four calls with no control: `fund()` Q6 (lost presidential primary) and Q14 (lost governor primary), `inboxAct(32,help)` Q7, `inboxAct(207,staff)` Q52. First
divergence between direct and enforce is at Q7, the first quarter after the refused Q6 `fund()`. At Q14 no reachable screen state shows `fund()` (checked deep, in browser at 1440x900 by #275 and by scan here).
`help` is hidden because the player has no office (the model also answers "no office"); `staff` is the carrier defect below.

**Gate panel under enforce** (seeds 301-305, `ensemble.json`): cautious 0, chaos 1, idle 0, statesman 1, grassroots 1 = 3 of 5 hold an office (direct: 1 of 5). Statesman/KY/304 also refuses 4 `fund`, 2 `adBuy`, 2 `fieldBuy` after losing the governor primary as a sitting U.S. House member.
This is evidence about the script, not a replacement gate: it is one panel.

**Population, 8 panels x 5 gate strategies, 64 quarters** (`ensemble-report.txt`):

| strategy | direct | enforce |
|---|---|---|
| cautious/OH | 1/8 | 1/8 |
| chaos/TX | 6/8 | 7/8 |
| idle/NE | 2/8 | 2/8 |
| statesman/KY | 6/8 | 6/8 |
| grassroots/VT | 8/8 | 8/8 |
| all | 23/40 | 24/40 |

Refused in enforce: 43 `fund`, 27 `adBuy`, 27 `fieldBuy`, 24 `inboxAct`, 3 `setRun` of 10,033 guarded calls. Allowed `fund()` with a lost campaign still on file: 0 (so the stale office scale in `fundRaise` is
unreachable from the interface today). Panels with at least 2 of 5 holding: 7/8 direct, 8/8 enforce. No exceptions in 80 careers.

**Control (RNG sensitivity):** TX/302 chaos with one unused `rnd()` draw inserted at quarter k, k=0..23: holds an office in 17 of 24 runs. The gate's one failing reading
is therefore a draw of the dice, not a property of the quarter-14 action. The causal chain is real (refused action -> different slot/cash/RNG stream) but its direction is not systematic.

## Defect found and fixed

**Carrier decisions never appeared on the Office desk.** When a player's bill passes the home chamber, `congress.js` posts a `carry` item (four options) with `ch` set to the *other* chamber.
`officeWork()` dropped every item whose `ch` differs from the player's chamber (`!(i.ch&&i.ch!==pch())`), so the decision stayed open for three quarters and expired ("You left the bill with its sponsor") with
no button anywhere. Open-decision audit (`Surface.orphans()`): carry items were orphaned in every bicameral career tried (KY, OH, TX, VT, CA, at office levels 0, 4 and 5). Fix: `src/screens.js` exempts `carry` from that filter
(`i.k!=="carry"`). Test `tests/ui-action-parity.test.js` ("carrier decision ... on the Office desk") fails without the change and passes with it; `hear` items for the other chamber stay hidden. Screenshot: `carry-decision-office-desk-1440.png`.
Remaining orphans after the fix are items tied to a former office (`i.off` differs) and run offers for sitting officials, both deliberate.

## Recommendations (not implemented here; each needs an owner or Work decision)

1. `Bot.state().camp` should use `inRace(G.camp)` (not `!G.camp.dead`), and strategies should spend campaign actions only when that is true. Cheapest faithful change: make the three campaign helpers call through `Guard` in `enforce` mode by default. This changes bot trajectories, so re-baseline the gate afterwards and say so.
2. Keep `tests/career-holdout.test.js` as is. If the owner wants a robust acceptance read, replace the single five-career panel by the panel distribution (e.g. at least 6 of 8 panels reach 2-of-5) as a *separate new* test, decided by the owner; do not retune this one.
3. Defense in depth, no gameplay change: `fund()` could refuse when `G.camp` exists, is not live, and no filing is open. It is unreachable from the UI today (0 allowed cases), so it is not needed for correctness.
4. Cautious (1/8) and idle (2/8) rarely hold an office at Q64. That is the "passivity is punished" design, not shown defective here; the owner decides whether the rate is wanted.
5. Run `Surface.orphans()` in the QA lab so any future decision the desk cannot show is caught the quarter it appears.

## Limits

Controls are read from HTML strings, not clicked in a browser; the browser confirmation covers the carrier card and #275's post-defeat Elections screens. Guarded actions are the list above; other actions (bills, talks) pass through unguarded. One career per seed per mode; 80 careers is not a proof of rates.
