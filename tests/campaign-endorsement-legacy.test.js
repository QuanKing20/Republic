"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame, prep, start } = require("../tools/qa/comparison-v4/election-night-fixtures.js");

function contested() {
  const g = newGame("OH", "D", 1);
  prep(g);
  assert.equal(start(g, "pres"), "pres");
  assert.ok(g.run("G.camp.hop[G.me.p].filter(c=>!c.P).length") >= 2, "must exercise a contested primary");
  return g;
}

function legacySave() {
  const g = contested();
  g.run("for(const t of endTargets())who(t.id).rel=35;askEnd(27)");
  assert.equal(g.run("cs(G.camp,G.me).end"), .8);
  assert.deepEqual(JSON.parse(g.run("JSON.stringify(cs(G.camp,G.me).el)")), [27]);
  // Before the endorsement-market feature, saves had s.el and s.end but no C.en.
  g.run("delete G.camp.en");
  return g.run("saveText()");
}

test("legacy campaign endorsement survives reload and is not credited twice", () => {
  const g = contested();
  assert.ok(g.run("loadText(__qaData)", legacySave()));
  assert.equal(g.run("(()=>{const r=R;endMarket(G.camp);return R===r})()"), true, "market preserves RNG");
  const a = JSON.parse(g.run("JSON.stringify({ledger:G.camp.en,el:cs(G.camp,G.me).el,end:cs(G.camp,G.me).end})"));
  assert.equal(a.ledger[27], 0, "existing endorsement is recorded as the player's");
  assert.equal(a.el.filter(id => id === 27).length, 1, "credit an old endorser exactly once");
  assert.equal(new Set(a.el).size, a.el.length);
  assert.ok(Math.abs(a.end - 1.0) < 1e-9, "old +0.8 and one different new +0.2; no duplicate +0.4");
  g.run("endMarket(G.camp)");
  assert.deepEqual(JSON.parse(g.run("JSON.stringify({ledger:G.camp.en,el:cs(G.camp,G.me).el,end:cs(G.camp,G.me).end})")), a);
  const save = g.run("saveText()");
  assert.ok(g.run("loadText(__qaData)", save));
  assert.deepEqual(JSON.parse(g.run("JSON.stringify({ledger:G.camp.en,el:cs(G.camp,G.me).el,end:cs(G.camp,G.me).end})")), a);
});

test("legacy endorsement ledger is restored even after the primary", () => {
  const g = contested();
  assert.ok(g.run("loadText(__qaData)", legacySave()));
  g.run('G.camp.ph="gen";endMarket(G.camp)');
  assert.equal(g.run("G.camp.en[27]"), 0);
  assert.equal(g.run("cs(G.camp,G.me).end"), .8);
  assert.deepEqual(JSON.parse(g.run("JSON.stringify(cs(G.camp,G.me).el)")), [27]);
});

test("direct settlement of a legacy campaign remembers the existing endorser", () => {
  const g = contested();
  assert.ok(g.run("loadText(__qaData)", legacySave()));
  const memories = g.run("who(27).mem.length");
  g.run("endSettle(G.camp,G.me)");
  assert.equal(g.run("G.camp.en[27]"), 0);
  assert.equal(g.run("who(27).mem.length"), memories + 1);
  assert.equal(g.run("who(27).mem.at(-1).t"), "your win vindicated their endorsement");
  assert.equal(g.run("cs(G.camp,G.me).end"), .8);
});

test("rival endorsement refusal actually executes in a contested primary", () => {
  const g = contested();
  const r = JSON.parse(g.run(`(()=>{const C=G.camp,me=G.me,rv=C.hop[me.p].find(c=>!c.P);
    endMarket(C);const rivalBacked=Object.values(C.en).some(id=>id===rv.id);
    const t=endTargets()[0];if(!t)throw Error("no target");C.en[t.id]=rv.id;
    const s=cs(C,me),before=s.end,cap=G.cap;askEnd(t.id);
    return JSON.stringify({rivalBacked,before,after:s.end,cap,capAfter:G.cap,refused:/already endorsed/.test(msg),added:(s.el||[]).includes(t.id)})})()`));
  assert.equal(r.rivalBacked, false);
  assert.equal(r.before, r.after);
  assert.equal(r.cap, r.capAfter);
  assert.equal(r.refused, true);
  assert.equal(r.added, false);
});
