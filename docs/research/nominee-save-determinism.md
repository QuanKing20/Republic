# Executive nominee bookkeeping across save and load

Status: fixed at `f0e7f3d1`; the coverage Claude 1 asked for is at `8f76ed48` (branch `freebuff/nominee-save-determinism`,
from PR #192 head `b52bbe90`).
Scope: `src/sim.js`, `tests/nominee-save.test.js`, `tests/nominee-browser.test.js`, `tools/qa/save/nominee-browser.js`,
the `career-interface` workflow. No prototype, CSS, art or Executive-preview file is touched.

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

## Coverage: executive and judicial

`G.ex.nom` carries both kinds of nominee, and they are not shaped the same way.

- **Executive** (`jud` absent, `src/exec.js`): after confirmation the entry has `nm` and `cands[pick]`, and both are
  the pool record. Tests 1, 2, 4 and 5 exercise this through a real vacancy, shortlist and confirmation.
- **Judicial** (`jud:1`, `src/courts.js:87`): the entry has `cands[]` and no `nm`. `ctSeat` puts the confirmed
  justice in the pool, and `relinkNominees` re-points `cands[pick]` at that record. The new judicial test creates a
  state Supreme Court vacancy with `ctNom`, confirms the first candidate with `appoint(nid, 0)` (CA, seed 1: the
  Senate confirms), and checks both the normal load and a split save. It also pins the shape: a judicial nominee has
  no `nm`.
- **The invariant test names neither kind.** It walks `G` and fails if any person id is two distinct objects after a
  load (governor and president, seeds 1–3, 40 quarters each). It is the check that catches the next shared person,
  whatever field holds them.

## Verification at `8f76ed48`

`node --test tests/nominee-save.test.js` — **7 / 7 pass**. With `relinkNominees();` removed from `loadText`,
**5 / 7 fail** (tests 1, 3, 5, 6, 7):

```
✖ a confirmed nominee is one record after a load, and stays one when they leave office
✖ a save written while the copies had already split loads with the pool record as the person
✖ after a load no pool person (id+nm+ideo) exists as two records
✖ a confirmed judicial nominee is the pool record after a load, even from a split save
✖ a save one format version behind still loads, repairs and then stays stable
ℹ pass 2 / fail 5
```

Tests 2 (eight cycles) and 4 (pending shortlist) are guards: they pass with or without the fix, and they would fail
if the relink invented a person or changed a shortlist. The version-10 test is **not** a guard: it asserts
`shared === true`, so it fails without the relink.

The invariant's predicate is a **pool person**: `id`, `nm` and `ideo`. State energy-plant ids and world legislators
reuse small ids without an ideology, so a looser id-only test reports namespace collisions rather than shared people.

The seven tests are the four originals plus the generic invariant, the judicial confirmation, and the version 10 save.

### Browser interface, five cycles

`node --test tests/nominee-browser.test.js` — 1 / 1 pass (Playwright; skips when it is not installed, and the
`career-interface` workflow now runs it beside the existing interface pass).

`tools/qa/save/nominee-browser.js` starts a CA/D/seed 1 governor career and confirms one executive nominee and one
state Supreme Court justice (`appoint` : `Ray Moreno was confirmed 28–5.`-class path; ids 1608 and 1611 in the run).
It then opens **Save & Load** from the rail, picks slot 2, clicks **Save**, picks slot 2 again (the panel resets its
picker after a render), clicks **Load**, and closes the panel. Five cycles:

| cycle | same save text | same quarter | Office screen | executive shared | justice shared | duplicate people |
|---|---|---|---|---|---|---|
| 1–5 | yes | yes | yes | yes | yes | none |

0 page errors. Evidence: `QA/screenshots/save-integrity/nominee-browser.json` and `nominee-browser.png`, regenerated
with Playwright at the revision the JSON names (`revision`, `dirty: false`, `ok: true`). Without `relinkNominees();`
the same runner returns `ok:false` with duplicates every cycle and writes **`nominee-browser.failed.json`**, never the
accepted file; the browser test runs the same code with `write:false`, so a test run cannot replace the evidence.

Two guards keep the evidence honest. `tests/nominee-browser.test.js` now also checks the committed JSON: schema
`federalis.save.nominee-browser/1`, `ok:true`, no page errors, a named clean revision, five cycles, both nominee kinds,
and `execShared`/`judgeShared` true with no duplicates in every cycle. `nominee-browser.js` records `revision` and
`dirty` on every run and exits non-zero on failure.

Hosted, `test` and the regression shards **skip** this test without Playwright (`# SKIP playwright is not installed`),
so a green shard is not a browser pass. The real browser run is the `career-interface` job step
`node --test tests/nominee-browser.test.js`; in the run reviewed at `757f61a8` it reported `# pass 1`, `# skipped 0`.

### Legacy saves

One file written by the **previous revision** (`b52bbe90`) and one synthetic file, both loaded at `8f76ed48`:

| file | bytes | sha256 | what it is | result |
|---|---|---|---|---|
| split v11 | 650,200 | `1af3cfc3109b4e3b13692574d01b19d086d2ed45f2e6dcb275d45520994c5aff` | confirmed head resigned after one reload; the nominee copy still says "Education Director", the pool says resigned | loads; pool wins (`out resigned`, `now null`, `car 2`); 82 people before and after; `R` 2115995667 both; 0 duplicates; stable from the second load |
| v10 (synthetic) | 650,200 | `d88568a56638a739965fdc4ff00e62774e5ced431d1f1ba391fc847eff3ce639` | **not written by `b52bbe90`**: that revision writes `v:11`. This is the split v11 file rewritten to `v=10` with `G.cau` deleted. Valid because `MIGR[10]` adds only `G.cau` | migration runs; same repair, same counts, stable |

The first load of a split file rewrites that one person pair — that is the repair, and it is the only value change a
load makes. Both files carry 82 people and the same random stream, so no person is invented and no draw is spent.
The version 10 case is also a permanent test; the cross-revision files are evidence, not committed (a raw 650 KB save).

### Evidence and gates at `8f76ed48`

| gate | result |
|---|---|
| `tools/qa/save/gov-integrity.js` regenerated at `8f76ed48` | 39 cases, 90 cycles, `maxDiff 0`, `rejects []`, page OK (`identical`, stale kept, repaired, round-trip), 0 page errors |
| `tests/save-gov-integrity.test.js` on the new blobs | 10 / 10 |
| `tests/nominee-save.test.js` | 7 / 7 |
| `tests/nominee-browser.test.js` | 2 / 2 (evidence guard + five cycles; the browser half skips without Playwright) |
| the same ten suites (`nominee-save`, `save-gov-integrity`, `qa-lab`, `qa-longcareer`, `executive-optin`, `executive-optin-resilience`, `m9`, `m12`, `autosave`, `import-confirmation`) at `8f76ed48` | 110 / 110 |

`QA/screenshots/save-integrity/gov.json` names `head: 8f76ed48…` and the git blobs it measured
(`src/sim.js` `ed9c4692`, `src/congress.js` `aad27446`, `src/campaign.js` `3e717c91`, `tests/harness.js` `f47f5418`).

Natural career, save/load comparison every 4 quarters (24 quarters, governor and president): before the fix the
president career reported 2 new nominee paths at Q4; after the fix both careers report no stored divergence, no
nominee divergence and nothing visible.

## Limits

- The browser pass uses the default local-storage save path (`file://`, no `?storage=idb`). The IndexedDB opt-in
  path is covered by its own storage work, not here.
- Chromium only, Windows, Node 26; one state/party/seed per browser case, and the governor matrix in the Node runner.
- The nominee records are pruned 8 quarters after nomination, so effects beyond that horizon cannot exist through
  this path.
- Other shared-object sites (campaign candidates, provisions, case inventories) are out of scope and were not
  changed; the invariant test now covers any *person* that is split by a load (not value objects).
