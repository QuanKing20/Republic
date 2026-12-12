"use strict";
// A judicial nomination the player never answered must not block the court for ever once they leave the executive office
// (found in the Courts/Justice integration review: the bench stayed empty because ctBench waits for every judicial nomination to be done).
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const run = (answer) => {
  const g = newGame("FL", "R", 5);
  g.run("render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=2;syncSeat();setExec('pres',G.me);");
  for (let q = 0; q < 200; q++) {
    if (answer) g.run("(()=>{if(G.off==2)for(const n of G.ex.nom.filter(n=>n.jud&&n.st=='pick'))appoint(n.id,null)})()");
    g.run("tick(1)");
  }
  return JSON.parse(g.run("JSON.stringify({off:G.off,F:G.ct.sc.F.filter(Boolean).length,pick:G.ex.nom.filter(n=>n.jud&&n.st=='pick'&&!chief(n.l).P).length})"));
};
test("a player who leaves office with a nomination unanswered does not strand the federal bench", () => {
  const r = run(false);
  assert.notEqual(r.off, 2, "the player has lost the presidency in this run");
  assert.equal(r.F, 9, "all nine federal seats are filled: " + JSON.stringify(r));
  assert.equal(r.pick, 0, "no judicial nomination waits on a person who is no longer in office");
});
test("negative control: a player who answers every nomination keeps a full bench", () => {
  assert.equal(run(true).F, 9);
});
