"use strict";
// Idle worlds kept 55-76-year House careers: members retired, came back, retired and came back again, and a displayed age of 136 was normal (tools/sim-horizon.js, q400).
// Old age now ends careers: dying in office is possible (a retirement with how "died", the person keeps their id and stays in G.pool), nobody over the comeback age is
// brought back, and a dead person is never a candidate again.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const mk = () => { const g = newGame("OH", "D", 77); g.run("render=function(){}"); return g; };

test("members far past 85 do not keep their seat for ever: death or retirement ends the career within a few elections", () => {
  const g = mk();
  const left = JSON.parse(g.run(`(()=>{const H=G.USH;const old=H.filter(m=>!m.P).slice(0,40);old.forEach(m=>{m.yrs=60;m.amb=.2});const ids=old.map(m=>m.id);
    for(let i=0;i<8;i++){G.n.q+=8;chamberRace("USH",()=>0,0,m=>ids.includes(m.id))}
    return JSON.stringify({still:G.USH.filter(m=>ids.includes(m.id)).length,died:Object.values(G.pool).filter(m=>ids.includes(m.id)&&m.out&&m.out.how=="died").length,pool:ids.filter(id=>G.pool[id]).length})})()`));
  assert.ok(left.still <= 2, `members aged ~130 still in the House after 8 elections: ${left.still}`);
  assert.ok(left.died >= 1, "at least one of forty very old members died in office over eight elections");
  assert.ok(left.pool >= 38, "people leave into the pool, they are not deleted");
});

test("nobody past the comeback age is brought back, and the dead never run again", () => {
  const g = mk();
  const r = JSON.parse(g.run(`(()=>{const q=G.n.q=40;const mkp=(id,how,yrs)=>{const m=Object.assign(nmem(0,"D"),{id,yrs,amb:.95,hi:1,lv:"USH",st:"OH",out:{q:q-8,how}});G.pool[id]=m;return m};
    const old=mkp(990001,"defeated",50),dead=mkp(990002,"died",8),young=mkp(990003,"defeated",8);IX=null;CBCQ=-1;
    const cb=comebacks("D","USH","OH").map(m=>m.id);
    return JSON.stringify({age:[ageOf(old),ageOf(young)],old:cb.includes(990001),dead:cb.includes(990002),young:cb.includes(990003),eligOld:eligible(old,"ush"),eligDead:eligible(dead,"ush"),eligYoung:eligible(young,"ush")})})()`));
  assert.ok(r.age[0] > 78 && r.age[1] <= 78, "fixture: the old person is past the comeback age, the other is not " + JSON.stringify(r.age));
  assert.equal(r.old, false, "a person past 78 is not a comeback candidate");
  assert.equal(r.dead, false, "a person who died is not a comeback candidate");
  assert.equal(r.young, true, "a younger defeated former member still can come back");
  assert.equal(r.eligOld, false); assert.equal(r.eligDead, false); assert.equal(r.eligYoung, true);
});

test("a long idle world no longer produces 50-year House careers", () => {
  const g = mk();
  for (let q = 0; q < 240; q++) g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");
  const mx = +g.run("Math.max(...G.USH.filter(m=>!m.P).map(m=>m.yrs||0))"), oldest = +g.run("Math.max(...G.USH.filter(m=>!m.P).map(m=>ageOf(m)))");
  assert.ok(mx <= 46, "longest House career after 60 idle years: " + mx);
  assert.ok(oldest <= 125, "oldest displayed age: " + oldest);
});
