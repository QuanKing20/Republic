"use strict";
// An executive does not veto a bill whose passage vote already cleared the override threshold in every chamber (a fight the executive would lose),
// the veto line is 1.0 (other party) / 1.4 (own party), and the player's own decisions as executive are untouched.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() {
  const g = load();
  g.run('newGame({st:"PA",pt:"D",sd:23,nm:"Fight QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}');
  for (let i = 0; i < 4; i++) g.run("tick()");
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const DESK = (yeas, nays) => `(()=>{const c=pch(),src=G.bills.find(x=>x.p&&x.p.length&&x.lvl=="S");const b=mkB("Fight Act",JSON.parse(JSON.stringify(src.p)),{id:members(c).find(m=>!m.P&&m.id).id,p:"D"},h0(),G.bid++);fileBill(b,c,false);
  b.fin=JSON.parse(JSON.stringify(b.p));b.st="exec";b.ver[c]=b.fin;G.bills.push(b);const x=G.gov;x.p="R";x.ideo=bv(b,b.fin).i+3;
  b.rc=chs(false).map(ch=>{const n=members(ch).length;return{q:dt(),ch,kind:"passage",y:(${yeas})(n),n:(${nays})(n),p:0,nv:0}});G.dl=G.dl.filter(d=>!(d.k=="sign"&&d.bill==b.id));
  const was=vetoes(x,b,bv(b,b.fin)),safe=ovSafe(b);execStep(b);return {was,st:b.st,why:b.why||"",safe}})()`;
test("a bill that passed with an override-proof margin is signed even though the executive would veto it on ideology", () => {
  const g = setup();
  const r = J(g, DESK("n=>Math.ceil(n*.85)", "n=>Math.floor(n*.15)"));
  assert.equal(r.was, true, "scenario: the ideology gap is over the veto line");
  assert.equal(r.safe, true);
  assert.equal(r.st, "law");
  assert.doesNotMatch(r.why, /eto/);
});
test("the same bill passed narrowly is vetoed", () => {
  const g = setup();
  const r = J(g, DESK("n=>Math.ceil(n*.55)", "n=>Math.floor(n*.45)"));
  assert.equal(r.was, true);
  assert.equal(r.safe, false);
  assert.notEqual(r.st, "law", "the veto was sustained");
  assert.match(r.why, /Veto sustained/);
});
test("the veto line is 1.0 for the other party and 1.4 for the executive's own party", () => {
  const g = setup();
  const r = J(g, `(()=>{const c=pch(),src=G.bills.find(x=>x.p&&x.p.length&&x.lvl=="S");const b=mkB("Line Act",JSON.parse(JSON.stringify(src.p)),{id:0,p:"D"},h0(),G.bid++);const i=bv(b,b.p).i,x=G.gov,t=(p,gap)=>{x.p=p;x.ideo=i+gap;return vetoes(x,b,bv(b,b.p))};
    return {oppUnder:t("R",.95),oppOver:t("R",1.05),ownUnder:t("D",1.3),ownOver:t("D",1.5)}})()`);
  assert.deepEqual(r, { oppUnder: false, oppOver: true, ownUnder: false, ownOver: true });
});
test("a player who is governor still decides: a veto of an override-proof bill is a veto", () => {
  const g = setup();
  g.run('G.off=1;syncSeat();setExec("gov",G.me)');
  const r = J(g, `(()=>{const c=chs(false)[0],src=G.bills.find(x=>x.p&&x.p.length&&x.lvl=="S");const b=mkB("Mine Act",JSON.parse(JSON.stringify(src.p)),{id:members(c).find(m=>!m.P&&m.id).id,p:"D"},h0(),G.bid++);fileBill(b,c,false);
    b.fin=JSON.parse(JSON.stringify(b.p));b.st="exec";b.ver[c]=b.fin;G.bills.push(b);b.rc=chs(false).map(ch=>{const n=members(ch).length;return{q:dt(),ch,kind:"passage",y:Math.ceil(n*.85),n:Math.floor(n*.15),p:0,nv:0}});
    const safe=ovSafe(b);G.act["x"+b.id]=0;execStep(b);return {safe,log:b.hist.filter(h=>h.ev=="veto").length}})()`);
  assert.equal(r.safe, true);
  assert.equal(r.log, 1, "the player's veto is recorded");
});
