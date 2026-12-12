# Executive nominee bookkeeping across save and load

Status: fixed at `f0e7f3d1` (branch `freebuff/nominee-save-determinism`, from PR #192 head `b52bbe90`).
Scope: `src/sim.js`, `tests/nominee-save.test.js`. No prototype, CSS, art or Executive-preview file is touched.

## What was reported

PR #192 reported a pre-existing divergence, not fixed there: "a career reloaded every few quarters can split
bookkeeping on an executive nominee (`G.ex.nom…out/now/car`). It appears identically on `a8cf33f5` and does not touch
the district, the random-number stream or the world numbers."

## Reproduction (before, `b52bbe90`)

A real confirmation through the game's own path, no state edits and no stubs:

```
const g = newGame("OH","D",1);
g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=1;syncSeat();setExec('gov',G.me);G.cap=9;G.plat=['edu']");
g.run("vacate('S',agOf('S','edu'),'resigned')");                 // a vacancy the governor fills
g.run("appoint(G.ex.nom.find(n=>n.st=='pick'&&!n.jud).id,null)"); // "Ray Moreno was confirmed 28–5."
const text = g.run("saveText()");
h.run(`loadText(${JSON.stringify(text)})`);                      // load is byte-identical
g.run("vacate('S',agOf('S','edu'),'resigned','test')");          // the same act in both games
h.run("vacate('S',agOf('S','edu'),'resigned','test')");
```

Live play keeps `G.ex.nom[0].cands[2] === G.pool[1603]`. After the load it does not. When the confirmed head then
resigns, only the pool record changes, so the two saves disagree on exactly three stored fields:

```
G.ex.nom.0.cands.2.car.1
G.ex.nom.0.cands.2.out
G.ex.nom.0.cands.2.now
live:     now null, out {how:"resigned"}, car 2
reloaded: now "Education Director", out null, car 1
```

A natural controlled career (governor and president, save/load comparison every 4 quarters) also splits a *judicial*
nominee: at Q4 of the president career the live game had two more memories on `G.ex.nom.1.cands.2`
(`mem.2`, `mem.3`) than the reloaded game.

## Consequence, measured

- No player-visible field differs (`lead`, `nom`, `inbox`, laws, approval, cash, unemployment, election winners: equal).
- The random stream (`R`) and the world numbers are equal, so no draw is added or lost.
- Loading invents no person and no nominee (`G.pool`, `G.ex.nom`, `G.ex.nid` unchanged) and draws no random number.
- The confirmed record is pruned 8 quarters after the nomination (`exec.js` filter), so the frozen copy is temporary.
- The confirmed defect is deterministic save-writing: after one reload plus one later change to that person, the
  stored game describes one person twice, in two different states, and `saveText()` no longer round-trips
  byte-identically. Every completed confirmation creates this pair; any later `out`, `now`, `car` or `mem` change
  exposes it.

Cause: `JSON.stringify` writes a person once in `G.pool` and again in every `G.ex.nom[].nm` / `cands[]` that names
them. `relinkMe` restores the player and `relinkSeatCareer` restores a higher-office seat; nothing restored nominees.

## Fix (`f0e7f3d1`)

`relinkNominees()` runs in `loadText` after `relinkMe()` and `relinkSeatCareer()`. For every `G.ex.nom` entry it
points `nm` and each `cands[]` entry at `G.pool[id]` when that id exists. The pool record is the one every game
function reads and writes (`headOf`, `who`, `remember`, `chron`), so it is the authority. A candidate who was never
confirmed is in no pool and keeps its own record: nobody is invented, merged or deleted. A save written after an
earlier split (a legacy file) is repaired on load from the pool record; this is the only value change a load can make.

## Verification at `f0e7f3d1`

`node --test tests/nominee-save.test.js` — 4 / 4 pass. Without the fix, 2 / 4 fail (the confirmed-nominee and the
legacy-split cases). Tests cover:

1. a confirmed nominee is the pool record after a load, and stays one when the head resigns (both saves equal);
2. 8 save/load cycles: identical text, same people, same nominee ids, same `R`;
3. a save written while the copies had split loads with the pool record as the person, invents no person and draws
   no random number, then round-trips identically;
4. a pending shortlist is untouched: its candidates stay outside the pool and the save is unchanged.

Existing gates on the same revision:

| gate | result |
|---|---|
| `tests/m7.test.js`, `nomfail`, `leadership-reload`, `alliance`, `globals` | 66 / 66 |
| `tools/qa/save/gov-integrity.js` (regenerated at `f0e7f3d1`) | 39 cases, 90 cycles, `maxDiff 0`, `rejects []`, page OK, 0 page errors |
| `tests/save-gov-integrity.test.js` (pinned to the new source blobs) | see the run recorded on the PR |

Natural career, save/load comparison every 4 quarters (24 quarters, governor and president): before the fix the
president career reported 2 new nominee paths at Q4; after the fix both careers report no stored divergence, no
nominee divergence and nothing visible.

## Limits

- The page pass is the existing governor save-integrity browser check (save, reload page, load, save). I did not
  click through a repeated load cycle in a browser myself.
- The nominee records are pruned after 8 quarters, so effects beyond that horizon cannot exist through this path.
- Other shared-object sites (campaign candidates, `G.leg[].try.p[].cats`) are out of scope and were not changed.
- Measured on Windows, Node 26, one state/party/seed per case plus the governor matrix.
