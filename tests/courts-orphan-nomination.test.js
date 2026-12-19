"use strict";
// A judicial nomination the player never answered must not block the court for ever once they leave the executive office
// (found in the Courts/Justice integration review: the bench stayed empty because ctBench waits for every judicial nomination to be done).
//
// A vacancy can legitimately outlive one quarter: ctBench retires a justice and cannot fill that seat until the next
// quarter, and the chamber may reject a nominee and force a new pick. The guarantees below are therefore about
// stranding, not about a particular quarter's bench count. Each one fails if an orphaned pick or an old vacancy
// survives, or if a final-quarter vacancy is never filled.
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
  const end = snapshot(), later = [];
  for (let q = 0; q < 6; q++) { g.run("tick(1)"); later.push(snapshot()) }
  return [end, later];
};

// A retirement during ctBench cannot be filled until the next quarter, and a rejected nominee starts a new pick.
// What must not happen is an older vacancy carried into the final snapshot, an orphaned nomination, or a seat
// that is still empty after the chamber has had six more quarters to confirm someone.
function checkAnswered([end, later]) {
  assert.equal(later.length, 6);
  for (const [offset,s] of [end,...later].entries()) {
    assert.equal(s.q, end.q+offset, "consecutive quarters required");
    assert.equal(s.pick,0,"no transient orphan");
    assert.equal(s.seats.length,9);
    const ids=s.seats.filter(id=>id!==null);
    assert.ok(ids.every(id=>Number.isSafeInteger(id)&&id>0));
    assert.equal(new Set(ids).size,ids.length,"one justice cannot fill two seats");
    assert.deepEqual(s.vacancies.map(v=>v.i).sort(),s.seats.flatMap((id,i)=>id===null?[i]:[]));
    for (const v of s.vacancies) assert.ok(Number.isInteger(v.q)&&v.q<=s.q,"vacancy date");
  }
  assert.equal(end.pick, 0, "an unanswered pick must not wait on a former president");
  assert.equal(end.seats.length, 9);
  const empty = end.seats.flatMap((id, i) => id ? [] : [i]);
  assert.deepEqual(end.vacancies.map(v => v.i).sort(), empty, "every empty seat is a recorded vacancy");
  for (const v of end.vacancies) assert.equal(v.q, end.q, "pre-existing vacancy");
  assert.equal(later[0].q, end.q + 1);
  assert.equal(later[0].pick, 0);
  // The next quarter must show progress on every final-quarter vacancy: filled, or a retry recorded on it.
  // A stale snapshot carried into the next quarter is not progress.
  for (const v of end.vacancies) {
    const now = later[0].vacancies.find(x => x.i === v.i);
    assert.ok(!now || now.q > v.q || (now.f || 0) > (v.f || 0), "the vacancy was retried or filled: seat " + v.i);
  }
  const last = later[later.length - 1];
  for (const v of end.vacancies) assert.ok(last.seats[v.i], "the final-quarter vacancy was filled: seat " + v.i);
  for (const s of later) for (const v of s.vacancies)
    assert.ok(s.q - v.q <= 1 + Math.min(4, v.f || 0), "a vacancy is retried, not stranded: " + JSON.stringify(v));
  assert.equal(last.pick, 0, "no nomination is left waiting for years");
}
test("a player who leaves office with a nomination unanswered does not strand the federal bench", () => {
  const [end, later] = run(false);
  assert.notEqual(end.off, 2, "the player left the presidency");
  checkAnswered([end, later]);
});
test("answered nominations fill the bench after any final-quarter departure", () => {
  checkAnswered(run(true));
});
test("a stale, missing, orphaned or unfilled vacancy cannot pass as a departure", () => {
  const full = {q:209, seats:[1,2,3,4,5,6,7,8,9], vacancies:[], pick:0};
  const rest = Array.from({length:6},(_,i)=>({...full,q:209+i}));
  const end = {...full, q:208, seats:[1,2,3,4,5,6,7,8,null], vacancies:[{q:208,i:8}]};
  checkAnswered([end, rest]);
  for (const bad of [rest.slice(0,1),Array(6).fill(full),rest.map((s,i)=>i===2?{...s,pick:1}:s),
    rest.map((s,i)=>i===2?{...s,seats:[1,1,3,4,5,6,7,8,9]}:s),
    rest.map((s,i)=>i===2?{...s,vacancies:[{q:s.q,i:0}]}:s)])
    assert.throws(()=>checkAnswered([end,bad]),assert.AssertionError);
  for (const bad of [{vacancies:[]}, {vacancies:[{q:207,i:8}]}, {vacancies:[{q:208,i:7}]}, {pick:1}])
    assert.throws(() => checkAnswered([{...end,...bad}, rest]), assert.AssertionError);
  assert.throws(() => checkAnswered([end,[{...end,q:209}, ...rest.slice(1)]]), assert.AssertionError);
  assert.throws(() => checkAnswered([end,[...rest.slice(0,5),{...rest[5],vacancies:[{q:214,i:8}],seats:[1,2,3,4,5,6,7,8,null]}]]), assert.AssertionError);
});
