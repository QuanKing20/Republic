"use strict";
// Governors and legislatures of the other 49 states used a fixed four-year / two-year clock that ignored the state's calendar (tools/sim-elections.js: 815 changes in 320 quarters
// outside the year the office is on the ballot). A governor who resigned was "re-elected" half the time. Both are corrected; careers created before the calendar keep the old clock.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const mk = (sd = 31) => { const g = newGame("OH", "D", sd); g.run("render=function(){}"); return g; };
const GOV = `(()=>{const o={};for(const st in G.sx.gv){if(st==G.home)continue;const m=who(G.sx.gv[st]);o[st]=m?[m.id,m.tr||0,m.out?m.out.how:""]:null}return JSON.stringify(o)})()`;

test("other states elect governors only in the years and quarter their calendar names", () => {
  const g = mk(); let changes = 0, offCal = [];
  assert.equal(g.run("!!G.cal"), true, "a new game uses the calendar");
  let prev = JSON.parse(g.run(GOV));
  for (let i = 0; i < 160; i++) {
    g.run("tick(1);G.inbox=[]"); const cur = JSON.parse(g.run(GOV)), q = +g.run("G.n.q"), yr = 2027 + Math.floor(q / 4);
    for (const st in cur) { const a = prev[st], b = cur[st]; if (!a || !b) continue;
      const moved = a[0] !== b[0], retained = a[0] === b[0] && b[1] > a[1]; if (!moved && !retained) continue;
      const resigned = moved && g.run(`((who(${a[0]})||{}).out||{}).how`) === "resigned", upHigher = moved && g.run(`!!((who(${a[0]})||{}).now)&&!/^Governor of/.test(who(${a[0]}).now)`);
      if (resigned || upHigher) continue; changes++;
      if (!(q % 4 === 3 && g.run(`govUpC(${JSON.stringify(st)},${yr})`))) offCal.push(`${st} ${yr} q${q % 4}`); }
    prev = cur;
  }
  assert.ok(changes >= 60, "governors do face voters over forty years: " + changes);
  assert.deepEqual(offCal, [], "elections outside the calendar: " + offCal.slice(0, 6).join(", "));
});

test("two-year governors (New Hampshire, Vermont) face voters every even year, four-year governors do not", () => {
  const g = mk(); const seen = { NH: 0, VT: 0, TX: 0 };
  let prev = JSON.parse(g.run(GOV));
  for (let i = 0; i < 80; i++) { g.run("tick(1);G.inbox=[]"); const cur = JSON.parse(g.run(GOV));
    for (const st of Object.keys(seen)) if (prev[st] && cur[st] && (prev[st][0] !== cur[st][0] || cur[st][1] > prev[st][1])) seen[st]++; prev = cur; }
  assert.ok(seen.NH >= 7 && seen.VT >= 7, `twenty years of two-year governors: NH ${seen.NH}, VT ${seen.VT}`);
  assert.ok(seen.TX <= 6, `four-year governors: TX ${seen.TX} elections in twenty years`);
});

test("a governor who resigns is replaced, not re-elected, and the person keeps their id", () => {
  const g = mk(); g.run("tick(1)");
  const r = JSON.parse(g.run(`(()=>{const st=Object.keys(G.sx.gv).find(s=>s!=G.home&&s!="NH"&&s!="VT");const m=who(G.sx.gv[st]);m.gz=1;m.tr=0;G.n.q=G.n.q-G.n.q%4+2;const t0=m.tr;govTick();const n=who(G.sx.gv[st]);return JSON.stringify({same:n.id===m.id,how:m.out&&m.out.how,inPool:!!G.pool[m.id],gz:!!m.gz,tr:m.tr,newP:n.p,oldP:m.p})})()`));
  assert.equal(r.same, false, "a resigned governor is not returned to office");
  assert.equal(r.how, "resigned"); assert.equal(r.inPool, true); assert.equal(r.gz, false);
  assert.equal(r.newP, r.oldP, "the lieutenant governor is of the same party");
});

test("a career created before the calendar keeps the old fixed clock", () => {
  const g = mk(); g.run("G.cal=0");
  const r = JSON.parse(g.run(`(()=>{const st=Object.keys(G.sx.gv).find(s=>s!=G.home);const m=who(G.sx.gv[st]);m.gq=G.n.q+50;const a=govDue(st,m,G.n.q),b=(m.gq=G.n.q-1,govDue(st,m,G.n.q));return JSON.stringify({a,b})})()`));
  assert.equal(r.a, false); assert.equal(r.b, true);
});

test("legislature control changes only when the lower house is on the ballot", () => {
  let flips = 0, off = [];
  for (const sd of [31, 32, 33, 34]) {
  const g = mk(sd);
  const L = `(()=>{const o={};for(const st in G.S){if(st==G.home)continue;o[st]=alLeg(st,0).p}return JSON.stringify(o)})()`;
  let prev = JSON.parse(g.run(L));
  for (let i = 0; i < 160; i++) { g.run("tick(1);G.inbox=[]"); const cur = JSON.parse(g.run(L)), q = +g.run("G.n.q"), yr = 2027 + Math.floor(q / 4);
    for (const st in cur) if (prev[st] !== cur[st]) { flips++; if (!(q % 4 === 3 && g.run(`chUpC(${JSON.stringify(st)},"SH",${yr})`))) off.push(`${st} ${yr}`); }
    prev = cur; }
  }
  assert.ok(flips >= 10, "legislatures do change hands over sixty years: " + flips);
  assert.deepEqual(off, [], "flips outside an election: " + off.slice(0, 6).join(", "));
});
