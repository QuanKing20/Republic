"use strict";
// A judicial nomination the player never answered must not block the court for ever once they leave the executive office
// (found in the Courts/Justice integration review: the bench stayed empty because ctBench waits for every judicial nomination to be done).
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const run = (answer) => {
  const g = newGame("FL", "R", 5);
  g.run("render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=2;syncSeat();setExec('pres',G.me);");
  let longest = 0;
  for (let q = 0; q < 200; q++) {
    longest = Math.max(longest, g.run("Math.max(0,...G.ct.vac.filter(v=>v.lv=='F').map(v=>G.n.q-v.q))"));
    if (answer) g.run("(()=>{if(G.off==2)for(const n of G.ex.nom.filter(n=>n.jud&&n.st=='pick'))appoint(n.id,null)})()");
    g.run("tick(1)");
  }
  const out = JSON.parse(g.run("JSON.stringify({off:G.off,F:G.ct.sc.F.filter(Boolean).length,seats:G.ct.sc.F.length,pick:G.ex.nom.filter(n=>n.jud&&n.st=='pick'&&!chief(n.l).P).length})"));
  out.longest = longest;
  return out;
};
test("a player who leaves office with a nomination unanswered does not strand the federal bench", () => {
  const r = run(false);
  assert.notEqual(r.off, 2, "the player has lost the presidency in this run");
  assert.equal(r.seats, 9, "nine federal seats");
  assert.ok(r.F >= 8 && r.longest <= 8, "a vacancy is filled within two years, never stranded: " + JSON.stringify(r));
  assert.equal(r.pick, 0, "no judicial nomination waits on a person who is no longer in office");
});
test("negative control: a player who answers every nomination keeps a full bench", () => {
  const r = run(true);
  assert.ok(r.F >= 8 && r.longest <= 8, "an answered nomination keeps the bench within one seat of full: " + JSON.stringify(r));
});
