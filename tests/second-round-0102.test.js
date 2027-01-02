"use strict";
// Faults found in careers played by hand on 2027-01-02. Sources: docs/research/state-lean-2024.md, even-seats.md, presidential-approval.md.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), { newGame } = require("./desktop-hourly-harness.js");
const MN = fs.readFileSync(path.join(__dirname, "..", "docs", "research", "data", "mn-2024-house-by-district.csv"), "utf8").split("\n").filter(l => /^\d/.test(l)).map(l => l.split(",").slice(1).map(Number)).filter(r => r[2] && r[3]).map(r => ({ pres: 100 * r[0] / (r[0] + r[1]), house: 100 * r[2] / (r[2] + r[3]) }));
test("in a race for President each state stands where its real 2024 margin puts it", () => {
  const g = newGame("OH", "D", 31);
  const off = JSON.parse(g.run(`(()=>{const S={};let n=0;for(let k=0;k<12;k++){const C=buildContest("pres",2028);C.nom={D:C.hop.D[0],R:C.hop.R[0]};C.ph="gen";C.hid.sw=0;C.hid.sd=k*77+31;let W=0,V=0,L=0;const st={};
    for(const id in G.S){const w=G.S[id].pop;st[id]=shareOf(C,{st:id,dl:G.S[id].lean}).sh;W+=w;V+=w*st[id];L+=w*G.S[id].lean}
    for(const id of ["FL","TX","CA","NY","OH"])S[id]=(S[id]||0)+(2*(st[id]-V/W)-(G.S[id].lean-L/W))/12}return JSON.stringify(S)})()`));
  for (const id in off) assert.ok(Math.abs(off[id]) < 2.6, `${id} is ${off[id].toFixed(1)} points from its real place`);
});
test("the Minnesota districts of 2024 are read as published", () => {
  assert.equal(MN.length, 127); const d = MN.map(r => r.house - r.pres); assert.ok(Math.max(...d.map(Math.abs)) < 10.6);
  const even = MN.filter(r => Math.abs(r.pres - 50) <= 4).map(r => Math.max(r.house, 100 - r.house)); assert.equal(even.length, 22); assert.ok(Math.max(...even) < 58.3);
});
test("a seat in a legislature is won by little more than the widest of 127 real races, and the winner never changes", () => {
  const run = newGame("OH", "D", 41).run, f = (sh, dl) => run(`legShare(${sh},${dl})`), far = Math.max(...MN.map(r => Math.abs(r.house - r.pres)));
  for (let dl = -60; dl <= 60; dl += 10) for (let sh = 3; sh < 98; sh += 1.5) {
    const x = f(sh, dl), b = 50 + dl / 2; assert.equal(x > 50, sh > 50, `${sh} in ${dl}`);
    assert.ok(x <= Math.max(50, b) + far + 1.5 && x >= Math.min(50, b) - far - 1.5, `${sh} in a seat of ${dl} gives ${x}`);
  }
  for (const x of [52, 55, 58.2]) assert.equal(f(x, 0), x, "a race as close as real ones stays as it is"); assert.ok(f(72.8, 0) < 62.1, "the 72.8 found by hand");
});
test("a lopsided race adds up: the share, its reasons and its groups of voters agree", () => {
  const r = JSON.parse(newGame("OH", "D", 41).run(`(()=>{const C=buildContest("seat",2028,{dl:0});C.dl=0;C.nom={D:C.hop.D[0]||G.me,R:C.hop.R[0]};C.ph="gen";const d=cs(C,C.nom.D),r=cs(C,C.nom.R);d.nid=95;d.fav=40;d.ad=20;d.gnd=95;d.end=3;d.contacts=5;d.pr={u:1,s:1,r:1};d.deb=3;r.nid=10;r.fav=-10;r.ad=0;r.gnd=0;r.end=0;
    const x=shareOf(C,{dl:0}),f=x.flow;return JSON.stringify({raw:termsOf(C,{dl:0}).x.flow.sh,sh:x.sh,V:x.V.D*100,why:50+x.P.reduce((a,p)=>a+p[1],0),groups:100*(f.blue*f.stayD+f.red*(1-f.stayR)+f.free*f.split)})})()`));
  assert.ok(r.raw > 65, "the race is lopsided: " + r.raw); assert.ok(r.sh < 62.1 && r.sh > 57, "share " + r.sh);
  for (const k of ["V", "why", "groups"]) assert.ok(Math.abs(r[k] - r.sh) < .3, `${k} ${r[k]} against ${r.sh}`);
});
test("a President answers for the nation's jobs, between what Reagan and Obama saw", () => {
  const lose = up => newGame("OH", "D", 41).run(`(()=>{G.off=2;G.pub=[];const s=G.n;s.mood=0;s.hist=s.hist||[];for(let i=0;i<10;i++){const d=i<6?${up / 6}:0;G.n.q++;s.u+=d;s.hist.push([G.n.q,0,0,0,s.u]);s.mood=.5*s.mood+.5*(-.6*d*4);econAppr()}return -G.pub.reduce((a,e)=>a+e.w,0)})()`);
  const per = lose(3.2) / 3.2, reagan = (60 - 37) / (10.4 - 7.2); assert.ok(per > 3 && per < reagan, `${per.toFixed(1)} for each point, Reagan ${reagan.toFixed(1)}`); assert.ok(lose(-2) < -6, "falling unemployment lifts a President");
});
test("election night calls the opponent's gains the opponent's", () => {
  const t = newGame("OH", "D", 41).run(`pollMoved({k:"gov",mv:[["Local presence",-.7],["Campaign reach",-.9],["Ground game",1.2]]})`);
  assert.match(t, /the days your opponent spent meeting voters −0\.7/); assert.match(t, /the voters your opponent’s team reached −0\.9/); assert.match(t, /your field organization \+1\.2/);
});
test("a party stands behind its own President as it does behind a challenger, and nobody else gets it unasked", () => {
  const ends = (k, off, seat) => JSON.parse(newGame("OH", "D", 41).run(`(()=>{G.off=${off};const C=buildContest("${k}",2028);C.seat=${seat}?G.me:null;C.nom={D:G.me,R:C.hop.R[0]};cs(C,G.me).end=0;cs(C,C.nom.R).end=0;partyUnites(C);return JSON.stringify({me:cs(C,G.me).end,r:cs(C,C.nom.R).end,log:C.log.filter(l=>/line up behind your second term/.test(l.t)).length})})()`));
  const own = ends("pres", 2, true); assert.ok(own.me >= 1.8 && own.me <= 2.8, "President " + own.me); assert.ok(own.r >= 1.8, "challenger " + own.r); assert.equal(own.log, 1);
  for (const o of [ends("pres", 5, false), ends("gov", 1, true)]) { assert.equal(o.me, 0); assert.equal(o.log, 0); assert.ok(o.r >= 1.8); }
});
test("endorsements already won are never lowered by it", () => {
  assert.equal(newGame("OH", "D", 41).run(`(()=>{G.off=2;const C=buildContest("pres",2028);C.seat=G.me;C.nom={D:G.me,R:C.hop.R[0]};cs(C,G.me).end=3;partyUnites(C);return cs(C,G.me).end})()`), 3);
});
