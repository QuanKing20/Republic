"use strict";
// Rules found wrong in careers played by hand (2027-01-02): docs/research/cabinet-and-attorney-general.md and ballot-access-50-states.md.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const start = (st, pt, sd, extra = {}) => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt, sd, nm: "Dana Whitfield", start: "office", age: 45, ...extra })});MN.on=0;G.intro=0;G.inbox=[]`); return run; };
const governor = run => run(`setExec('gov',{nm:G.me.nm,p:G.me.p,ideo:0,int:50,id:0,P:1},"defeated");G.off=1`);
const J = (run, s) => JSON.parse(run(`JSON.stringify(${s})`));

test("a governor neither names, replaces nor sends to the Senate an attorney general the voters elect", () => {
  const run = start("PA", "D", 5), cab = run('cabH("S",true)'); governor(run);
  const a = 'agOf("S","jus")', before = run(`${a}.head`);
  assert.ok(before, "there is an attorney general");
  run(`xFire("S","jus")`);
  assert.equal(run(`${a}.head`), before, "the Replace handler leaves them in office"); assert.match(run("msg"), /voters of Pennsylvania elect/);
  run(`openNom("S",${a})`); assert.equal(run(`G.ex.nom.filter(n=>n.ag==="jus"&&n.l==="S").length`), 0);
   assert.match(cab, /Elected by the voters/); assert.doesNotMatch(cab, /xFire\('S','jus'\)/); assert.match(cab, /xFire\('S','edu'\)/);
  // a new governor of the other party finds them still there, while the rest of the cabinet goes
  run(`G.n.q=2;vacate("S",${a},"resigned","x");exTick()`); const h = run(`${a}.head`); assert.ok(h && h !== before, "the chief deputy takes over at once, with no vote");
  assert.equal(run(`G.ex.nom.filter(n=>n.ag==="jus"&&n.l==="S").length`), 0);
});
test("where the governor appoints the attorney general, nothing changed", () => {
  for (const st of ["AK", "HI", "NH", "NJ", "WY"]) { const run = start(st, "D", 5); assert.equal(run('ownAG("S",agOf("S","jus"))'), false); assert.match(run('cabH("S",true)'), /xFire\('S','jus'\)/); }
  const f = start("PA", "D", 5); assert.equal(f('ownAG("F",agOf("F","jus"))'), false, "the U.S. Attorney General is the President's choice");
});
test("an elected attorney general can be of the other party than the governor, and the post changes at its own election", () => {
  let split = 0, turns = 0;
  for (const [st, sd] of [["PA", 5], ["WI", 2], ["VA", 4]]) { const run = start(st, "D", sd); let last = run('agOf("S","jus").head');
    for (let q = 0; q < 40; q++) { run("tick(1)"); const h = run('agOf("S","jus").head'); assert.ok(h, `${st}: never an empty chair`); if (h !== last) { turns++; last = h; } if (run('headOf(agOf("S","jus")).p!==chief("S").p')) split++; } }
  assert.ok(turns >= 3, "the post changed hands " + turns + " times"); assert.ok(split > 0, "in some quarters the two are of different parties");
});
test("a chamber of the other party confirms most ordinary department heads, and can still refuse a weak one", () => {
  let ok = 0, n = 0; const w = [], l = [];
  for (const [st, sd] of [["PA", 1], ["WI", 2], ["NC", 3], ["KS", 1], ["GA", 2], ["MI", 3]]) { const run = start(st, "D", sd);
    for (const r of J(run, `(()=>{const o=[];for(const l of ["F","S"]){const up=G.ld[confirmationCh(l)].maj,p=up==="D"?"R":"D",c=chief(l),op=c.p,oi=c.ideo;c.p=p;if(op!==p)c.ideo=-c.ideo;for(let i=0;i<21;i++){const x=xcand(l,AGD[i%7][0],p);o.push([cfV(x,l).ok?1:0,x.cmp+x.int])}c.p=op;c.ideo=oi}return o})()`)) { n++; ok += r[0]; (r[0] ? w : l).push(r[1]); } }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(ok / n > .6, `${ok} of ${n} confirmed`); assert.ok(l.length > 5, "some are still refused"); assert.ok(avg(w) > avg(l) + .1, "the refused names are weaker or less clean");
});
test("only people of the state are candidates for its governor", () => {
  const run = start("PA", "D", 5);
  run(`{const m=Object.values(G.pool).find(x=>!x.P&&x.id);globalThis.__z={...m,id:987654,now:undefined,tm:0,birthYear:1975,st:"OR",p:"D",hi:2,yrs:9,amb:.99,aff:undefined,out:{q:-8,how:"left"}};G.pool[987654]=__z}`);
  assert.ok(!J(run, `hopefuls("gov","D",50,false).map(m=>m.id)`).includes(987654), "an Oregonian does not run in Pennsylvania");
  run('__z.st="PA"'); assert.ok(J(run, `hopefuls("gov","D",50,false).map(m=>m.id)`).includes(987654), "the same person from Pennsylvania may");
});
test("signatures are collected only for an office on the next ballot, and a petition firm fills the gap", () => {
  const run = start("VA", "D", 3);
  run('G.cap=4;balDrive("gov")');
  assert.equal(run("G.cap"), 4, "no slot is spent"); assert.equal(run('petHave("gov")'), 0); assert.match(run("msg"), /2029.*Signatures count only/); assert.equal(run('balFirm("gov")'), null);
  run("G.n.q=8;G.cap=4;G.cr=45"); assert.equal(run("NEXTY()"), 2029);
  run('balHire("gov")'); assert.equal(run('petHave("gov")'), 3000); assert.equal(run("G.cap"), 3); assert.ok(run("G.cr") < .01);
  run('balHire("gov")'); assert.equal(run('petHave("gov")'), 3000, "no money, no names"); assert.equal(run("G.cap"), 3);
  run('G.cr=500;balHire("gov")'); assert.equal(run('petHave("gov")'), 10000, "never more than the law asks for"); assert.ok(Math.abs(run("G.cr") - 395) < .01); assert.equal(run('balRoute("gov").route'), "petition");
});
test("the words fit who they are about", () => {
  const run = start("OH", "D", 3); assert.match(run('legal("ush").items.map(i=>i.note||"").join(" ")'), /does not hold this office/); assert.doesNotMatch(run('legal("ush").items.map(i=>i.note||"").join(" ")'), /first-time/);
  run("G.n.q=6"); assert.equal(run("filingOpen()"), false); assert.equal(run("askYr({amb:0})"), 2030, "a request after filing closes is for the next election");
  const V = start("VA", "D", 3); V("G.n.q=6"); const fed = V('[...G.leg].find(m=>{const b=mdBest(m);return b&&b.k==="ush"})&&askYr([...G.leg].find(m=>{const b=mdBest(m);return b&&b.k==="ush"}))'); assert.equal(fed, 2030, "the U.S. House is never elected in an odd year");
});
