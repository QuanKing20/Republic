"use strict";
// Discharge petitions in the U.S. House (Rule XV, clause 2): an NPC sponsor can force a stalled bill onto the floor with a
// majority of signatures. The Senate has no such procedure, and a petition is never filed on a bill a majority would reject.
const test = require("node:test"), assert = require("node:assert"), { newGame } = require("./harness.js");

// file a House bill with the game's own filing path, then park it on the calendar for a few quarters
// (the id is chosen so the sponsor's own filing decision (hs) does not decline to start a petition on this one)
const SETUP = `(()=>{const m=members("USH").find(x=>!x.P);let id=G.bid++;while(hs(id,71)>=.4)id=G.bid++;
  const b=fileBill(mkB("Discharge Test Act",[{t:"sp",k:"inf",d:120}],m,h0(),id),"USH");
  b.st="calendar";b.cal=3;return b.id})()`;

test("a stalled House bill with a majority behind it collects signatures and is called up over the leadership", () => {
  const g = newGame("OH", "D", 8); g.run("render=function(){}");
  const id = g.run(SETUP);
  const r = g.run(`(()=>{const v=V;V=()=>1;const b=G.bills.find(x=>x.id==${id});
    dischargeStep();const one=b.dp?{n:b.dp.s.length,need:b.dp.need,disch:!!b.disch}:null;
    dischargeStep();dischargeStep();dischargeStep();
    const out={one,after:b.dp?b.dp.s.length:0,need:b.dp?b.dp.need:0,disch:!!b.disch,logs:b.hist.filter(e=>e.ev=="discharge").length,sorted:b.dp?b.dp.s.every(x=>typeof x=="number"):false};
    V=v;return out})()`);
  assert.ok(r.one, "the petition is opened on a bill the leadership has left sitting");
  assert.ok(r.one.n >= 1 && r.one.n < r.one.need, `the first quarter collects signatures, not the whole majority (${r.one.n}/${r.one.need})`);
  assert.ok(r.sorted, "signatures are member ids");
  assert.ok(r.logs >= 2, "the petition reports its progress and its completion");
  assert.equal(r.disch, true, "a majority of signatures calls the bill up");
  assert.ok(r.after >= r.need, `the petition reached a majority (${r.after}/${r.need})`);
});

test("no petition is filed on a bill a majority would vote down, and none exists in the Senate", () => {
  const g = newGame("OH", "D", 8); g.run("render=function(){}");
  const id = g.run(SETUP);
  const r = g.run(`(()=>{const v=V;V=()=>-1;const b=G.bills.find(x=>x.id==${id});
    dischargeStep();const rejected=!!b.dp;
    V=()=>1;const m=members("USS").find(x=>!x.P);
    const s=fileBill(mkB("Senate Discharge Test Act",[{t:"sp",k:"inf",d:90}],m,h0(),G.bid++),"USS");
    s.st="calendar";s.cal=3;dischargeStep();
    const senate=!!s.dp;
    V=v;return{rejected,senate}})()`);
  assert.equal(r.rejected, false, "a petition on a losing bill is not opened");
  assert.equal(r.senate, false, "the Senate has no discharge procedure, so no petition is modeled there");
});

test("over twelve idle years the House actually uses the procedure, and every completion is a majority", () => {
  const g = newGame("OH", "D", 12); g.run("render=function(){}");
  g.run(`(()=>{globalThis.__dp={opened:0,done:0,short:0};const o=buzz;buzz=function(k,t){if(k=="discharge"){if(/forced/.test(String(t)))__dp.done++;else __dp.opened++}return o.apply(this,arguments)}})()`);
  for (let i = 0; i < 48; i++) g.run("tick(1)");
  const r = g.run("globalThis.__dp");
  const bad = g.run(`(()=>{const b=[...G.bills,...G.done].filter(x=>x.disch&&x.dp);return b.filter(x=>x.dp.s.length<x.dp.need).length})()`);
  assert.ok(r.opened + r.done > 0, "NPC sponsors use the discharge procedure in a long idle run");
  assert.equal(bad, 0, "a bill is never called up by discharge with fewer signatures than a majority");
});
