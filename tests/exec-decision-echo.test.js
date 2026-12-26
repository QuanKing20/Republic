"use strict";
// A governor's decision on a bill is remembered by the members who voted on it and by the groups it is about; it does not touch approval directly.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const adv = g => { g.run("tick()"); g.run("try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}"); };
function atDesk(needGroup) {
  for (let sd = 80; sd < 92; sd++) { const r = atDeskSeed(sd, needGroup); if (r) return r; }
  assert.fail("scenario: a bill reaches the governor's desk" + (needGroup ? " and concerns a group" : ""));
}
function atDeskSeed(sd, needGroup) {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:' + sd + ',nm:"Gov QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){};G.off=1;syncSeat();setExec("gov",G.me)');
  let id = null;
  for (let i = 0; i < 20 && id == null; i++) { id = g.run('(()=>{const x=G.bills.find(b=>b.st=="exec"&&b.lvl!="F");return x?x.id:null})()'); if (id == null) adv(g); }
  if (id == null) return null;
  if (needGroup && !J(g, `(()=>{const b=G.bills.find(x=>x.id==${id}),x=bx(bv(b,b.fin));return Object.keys(x.gs).some(k=>Math.abs(x.gs[k])>=.5&&G.grp[k])})()`)) return null;
  return { g, id };
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const probe = (g, id, sign) => J(g, `(()=>{const b=G.bills.find(x=>x.id==${id}),Y=b.rcl.y.filter(i=>i&&who(i)&&!who(i).P&&i!=b.sp.id),N=b.rcl.n.filter(i=>i&&who(i)&&!who(i).P&&i!=b.sp.id),
  m=(a)=>a.reduce((s,i)=>s+who(i).mem.filter(e=>e.b==b.id&&/${sign ? "signed" : "vetoed"}/.test(e.t)).reduce((z,e)=>z+e.w,0),0),ap0=appr();
  deskEcho(b,${sign});return {ny:Y.length,nn:N.length,yw:m(Y),nw:m(N),dAp:appr()-ap0,dig:G.dig[0]&&G.dig[0].t||(G.dig[0]&&JSON.stringify(G.dig[0]))}})()`);
test("a veto is remembered against the members who voted for the bill and for the ones who voted against it", () => {
  const { g, id } = atDesk();
  const r = probe(g, id, false);
  assert.ok(r.ny > 3 && r.nn > 3, "scenario: a divided roll call");
  assert.ok(Math.abs(r.yw / r.ny + 1.5) < 1e-6, `Yea voters ${r.yw / r.ny}`);
  assert.ok(Math.abs(r.nw / r.nn - .8) < 1e-6, `Nay voters ${r.nw / r.nn}`);
  assert.equal(r.dAp, 0, "approval is not moved directly");
});
test("a signature is the opposite, and smaller", () => {
  const { g, id } = atDesk();
  const r = probe(g, id, true);
  assert.ok(Math.abs(r.yw / r.ny - .5) < 1e-6);
  assert.ok(Math.abs(r.nw / r.nn + .5) < 1e-6);
});
test("the groups the bill is about move with the decision, and the digest says so", () => {
  const { g, id } = atDesk(true);
  const r = J(g, `(()=>{const b=G.bills.find(x=>x.id==${id}),x=bx(bv(b,b.fin)),gs=Object.keys(x.gs).filter(k=>Math.abs(x.gs[k])>=.5&&G.grp[k]);const before=gs.map(k=>G.grp[k].rel);deskEcho(b,false);
    return {n:gs.length,d:gs.map((k,i)=>+(G.grp[k].rel-before[i]).toFixed(2)),st:gs.map(k=>x.gs[k]),dig:JSON.stringify(G.dig.slice(0,2))}})()`);
  assert.ok(r.n > 0, "scenario: the bill concerns at least one group");
  r.d.forEach((d, i) => assert.ok(Math.abs(d + 2 * r.st[i]) < .011, `a veto moves a group by minus twice its stance: ${d} vs ${r.st[i]}`));
  assert.match(r.dig, /You vetoed/);
});
test("a bill the player's own administration requested records nothing", () => {
  const { g, id } = atDesk();
  const r = J(g, `(()=>{const b=G.bills.find(x=>x.id==${id});b.req=1;const n0=G.dig.length;deskEcho(b,true);return {added:G.dig.length-n0}})()`);
  assert.equal(r.added, 0);
});
