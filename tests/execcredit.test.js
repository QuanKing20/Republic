// A governor or President drives legislation that an ally formally sponsors: the player's agenda must be credited.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (st = "OH", pt = "D", seed = 21) => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); g.run(`function align(P,party){party=party||'D';const i=bi(P);for(const c of CHALL)members(c).forEach(m=>{if(!m.P){m.p=party;m.ideo=i;m.loy=1;m.rel=50}});G.gov.p=party;G.gov.ideo=i;G.prs.p=party;G.prs.ideo=i;G.n.pp=party;IX=null;CHALL.forEach(organize)}`); return g; };
const draft = (g, t, ch) => { g.run(`TXT=${JSON.stringify(t)};ICH=${JSON.stringify(ch || "")};an()`); };
const ticks = (g, n) => g.run(`for(let i=0;i<${n};i++){G.bills.forEach(b=>{if(b.sp.id==0)b.att=1});tick(1)}`);
const find = (g, id) => g.run(`(G.bills.concat(G.done)).find(b=>b.id==${id})`);
test("a Governor's legislative request that becomes law is credited as the player's accomplishment", () => {
  const g = fresh(); g.run("G.off=1;syncSeat()"); draft(g, "Raise sales tax by 0.2 points"); g.run("align(DR.P);G.fl=0;G.cap=9;intro()");
  const id = g.run("G.bills[0].id"); assert.equal(g.run("G.bills[0].req"), 1, "filed as an executive request, sponsored by a legislative ally");
  assert.notEqual(g.run("G.bills[0].sp.id"), 0);
  for (let i = 0; i < 20 && !["law", "dead"].includes(find(g, id).st); i++) ticks(g, 1);
  assert.equal(find(g, id).st, "law");
  const acc = g.run("JSON.stringify(G.me.acc)"); const a = JSON.parse(acc);
  assert.equal(a.length, 1, acc); assert.equal(a[0].ex, 1); assert.ok(a[0].by, "names the sponsor who carried it");
  assert.ok(g.run("G.ms.some(m=>m.k=='law1')"), "the first-law milestone fires for an executive agenda too");
  assert.ok(g.run("G.pub.some(p=>p.k=='law'&&/administration/.test(p.t))"), "voters credit the administration");
});
test("a legislator's ordinary bill is still credited without the executive flag", () => {
  const g = fresh(); draft(g, "Raise sales tax by 0.2 points"); g.run("align(DR.P);G.fl=0;intro()");
  const id = g.run("G.bills[0].id");
  for (let i = 0; i < 20 && !["law", "dead"].includes(find(g, id).st); i++) ticks(g, 1);
  assert.equal(find(g, id).st, "law"); const a = JSON.parse(g.run("JSON.stringify(G.me.acc)")); assert.equal(a.length, 1); assert.equal(a[0].ex, undefined);
});
