"use strict";
// A committee chair race is between members of the majority. Somebody who lost the seat was still asked to call the committee's members (seen in play, 2026-12-31).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./desktop-hourly-harness.js");
const J = (run, s) => JSON.parse(run(`JSON.stringify(${s})`));
function race(seed = 5) {
  const { run } = newGame("OH", "R", seed); run("for(let i=0;i<2;i++){if(G.en)enClose();tick(1)}G.mm=[]");
  assert.equal(run("G.ld.SH.maj===G.me.p"), true, "the player sits with the majority");
  run(`globalThis.CR=(()=>{const C=G.cm.SH.find(c=>c.mem.some(i=>i!==0&&who(i)&&who(i).p===G.me.p)),ids=C.mem.filter(i=>i!==0&&who(i)&&who(i).p===G.me.p).slice(0,2);const s=sxMake("chr",G.home,{c:{k:"p",id:ids[0]}},{ch:"SH",cid:C.id,cm:C.nm,cand:[...ids,0],sup:{},work:0},"The chair is open.");s.t=STY.chr.title(s);sxAsk(s,0);return s})()`);
  return run;
}
test("a candidate who sits in the chamber is asked, and the race runs to a winner from the majority", () => {
  const run = race(); assert.equal(run("!!sxAskOf(CR)"), true); run("G.n.q+=3;STY.chr.step(CR)");
  const r = J(run, "({open:CR.open,win:CR.d.win,p:who(CR.d.win).p,maj:G.ld.SH.maj,in:members('SH').some(m=>m.id===CR.d.win)})"); assert.equal(r.open, 0); assert.equal(r.p, r.maj); assert.equal(r.in, true);
});
test("out of office nobody is asked about the chair, the card leaves the desk, and the race goes on without them", () => {
  const run = race(); run("G.leg=G.leg.filter(m=>!m.P);G.off=-1;IX=null;closeOfficeItems();sxLeftOffice()");
  assert.equal(run("!!sxAskOf(CR)"), false); assert.equal(run('G.inbox.some(i=>i.k==="sx"&&i.sid===CR.id&&i.st==="open")'), false);
  run("STY.chr.step(CR)"); assert.equal(run("CR.d.cand.includes(0)"), false); assert.match(run("CR.log.map(l=>l.t).join('|')"), /You left the chamber/);
  run("G.n.q+=3;STY.chr.step(CR)"); assert.equal(run("CR.open"), 0); assert.notEqual(run("CR.d.win"), 0);
});
test("a race whose candidates have all lost the majority ends without a winner", () => {
  const run = race(); run('G.ld.SH.maj=G.ld.SH.maj==="R"?"D":"R";STY.chr.step(CR)'); assert.equal(run("CR.open"), 0); assert.equal(run("CR.d.win==null"), true);
});
test("a sole candidate cannot back a departed rival or claim a favor", () => {
  const run = race();
  run("CR.d.cand=[0]");
  assert.ok(run('sxAskOf(CR).opts.find(o=>o.id==="back").lock'));
  const before=run("JSON.stringify([CR.d,G.dl])");
  assert.equal(run('sxDo(CR.id,"back")'),"");
  assert.equal(run("JSON.stringify([CR.d,G.dl])"),before);
  assert.ok(run('sxAskOf(CR).opts.some(o=>o.id==="ign"&&!o.lock)'));
});
test("a current chair rival can still be backed once", () => {
  const run=race();
  assert.ok(run('!sxAskOf(CR).opts.find(o=>o.id==="back").lock'));
  run('sxDo(CR.id,"back")');
  assert.equal(run("CR.d.bk"),1);
  assert.equal(run("CR.d.sup[CR.d.cand[0]]"),.15);
});
