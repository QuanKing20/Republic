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
  const snapshot = () => JSON.parse(g.run(`JSON.stringify({
    off:G.off, q:G.n.q, seats:G.ct.sc.F,
    vacancies:G.ct.vac.filter(v=>v.lv==="F"),
    pick:G.ex.nom.filter(n=>n.jud&&n.st==="pick"&&!chief(n.l).P).length
  })`));
  const end = snapshot();
  g.run("tick(1)");
  return [end, snapshot()];
};

// A retirement during ctBench cannot be filled until the next quarter.
// Account for all nine seats at the original boundary. No grace for an
// older vacancy or a nomination left waiting on a former president.
function checkAnswered([end, next]) {
  assert.equal(end.pick, 0);
  assert.equal(end.seats.length, 9);
  const empty = end.seats.flatMap((id, i) => id ? [] : [i]);
  assert.deepEqual(end.vacancies.map(v => v.i).sort(), empty);
  for (const v of end.vacancies) assert.equal(v.q, end.q, "pre-existing vacancy");
  assert.equal(next.q, end.q + 1);
  assert.equal(next.pick, 0);
  // Every vacancy open at the boundary is filled a quarter later. A different seat may open in that very quarter (a fresh
  // retirement is not a stranded one), so the bench may be one short only for vacancies that began in the later quarter.
  for (const v of end.vacancies) assert.ok(next.seats[v.i], "bench still short next quarter: seat " + v.i);
  for (const v of next.vacancies) assert.equal(v.q, next.q, "a vacancy that outlasted the boundary");
  assert.equal(next.seats.filter(Boolean).length, 9 - next.vacancies.length, "bench still short next quarter");
}
test("a player who leaves office with a nomination unanswered does not strand the federal bench", () => {
  const [r] = run(false);
  assert.notEqual(r.off, 2);
  assert.equal(r.seats.filter(Boolean).length, 9);
  assert.equal(r.pick, 0);
});
test("answered nominations fill the bench after any final-quarter departure", () => {
  checkAnswered(run(true));
});
test("a stale, missing, orphaned or unfilled vacancy cannot pass as a departure", () => {
  const full = {q:209, seats:[1,2,3,4,5,6,7,8,9], vacancies:[], pick:0};
  const end = {...full, q:208, seats:[1,2,3,4,5,6,7,8,null], vacancies:[{q:208,i:8}]};
  checkAnswered([end,full]);
  for (const bad of [{vacancies:[]}, {vacancies:[{q:207,i:8}]}, {vacancies:[{q:208,i:7}]}, {pick:1}])
    assert.throws(() => checkAnswered([{...end,...bad},full]), assert.AssertionError);
  assert.throws(() => checkAnswered([end,{...end,q:209}]), assert.AssertionError);
});
