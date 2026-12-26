"use strict";
// A player's bill that reaches its last chamber and would be vetoed as it stands produces one warning at once, with a way to ask what would earn a signature.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Deal QA",start:"office",age:40});G.intro=0;MN.on=0');
  for (let i = 0; i < 6; i++) g.run("tick()");
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const PREP = `const c=pch(),src=G.bills.find(x=>x.ch==c&&x.sp.id!=0&&x.p&&x.p.length);const b=mkB("Veto Act",JSON.parse(JSON.stringify(src.p)),{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,c,false);b.ver[c]=b.p.map(p=>({...p}));
  G.inbox=[];const bb=bv(b,b.ver[c]),x=G.gov;`;
test("a bill the governor would veto, arriving in the second chamber, posts one veto warning that names the governor and offers the executive's price", () => {
  const g = setup();
  const r = J(g, `(()=>{${PREP}x.ideo=bb.i+3;if(!vetoes(x,b,bb))return {skip:1};afterPass(b,c,b.ver[c]);const it=G.inbox.filter(i=>i.k=="vetow");afterPass(b,c,b.ver[c]);
    return {n:it.length,body:it[0]&&it[0].body,opts:it[0]&&it[0].opts.map(o=>o.id),nm:x.nm,again:G.inbox.filter(i=>i.k=="vetow").length,onDesk:officeWork().inbox.some(i=>i.k=="vetow"&&i.bill==b.id)}})()`);
  assert.ok(!r.skip, "scenario: the governor vetoes this bill");
  assert.equal(r.n, 1);
  assert.ok(r.body.includes(r.nm) && /would not sign/.test(r.body) && /overrid/.test(r.body));
  assert.match(r.body, /will sign it rather than lose the fight/, "says that a wide vote in every chamber makes a price unnecessary");
  assert.deepEqual(r.opts, ["signask", "ok"]);
  assert.equal(r.again, 1, "no second warning");
  assert.equal(r.onDesk, true, "the warning appears on the Office desk, not only in the inbox list");
});
test("no warning when the governor would sign it, and none for another member's bill", () => {
  const g = setup();
  const r = J(g, `(()=>{${PREP}x.ideo=bb.i;const a=vetoes(x,b,bb);afterPass(b,c,b.ver[c]);const n1=G.inbox.filter(i=>i.k=="vetow").length;
    b.sp={id:members(c).find(m=>!m.P&&m.id).id,p:"R"};x.ideo=bb.i+3;G.inbox=[];afterPass(b,c,b.ver[c]);return {a,n1,n2:G.inbox.filter(i=>i.k=="vetow").length}})()`);
  assert.equal(r.a, false, "scenario: this governor would sign");
  assert.equal(r.n1, 0);
  assert.equal(r.n2, 0);
});
test("'Ask what it would take' closes the warning and puts the bill's executive question in front of the player", () => {
  const g = setup();
  const r = J(g, `(()=>{${PREP}x.ideo=bb.i+3;afterPass(b,c,b.ver[c]);const it=G.inbox.find(i=>i.k=="vetow");G.cap=9;inboxAct(it.id,"signask");
    return {st:G.inbox.find(i=>i.id==it.id).st,tab,foc:G.foc==b.id,gotOffer:G.inbox.some(i=>i.k=="sign"&&i.bill==b.id)||G.inbox.some(i=>i.key=="sgx"+b.id)||/no amendment|expected to sign/.test(String(msg||""))}})()`);
  assert.equal(r.st, "done");
  assert.equal(r.tab, "Legislature");
  assert.equal(r.foc, true);
  assert.equal(r.gotOffer, true, "the executive answered with a price or said none would do");
});
test("when the first chamber already passed the bill by more than an override needs, the warning and the price say so", () => {
  const g = setup();
  // Which sample bill the governor can be bargained with depends on the world, so try each candidate until one has a price.
  const r = J(g, `(()=>{let out=null;const c=pch();const srcs=G.bills.filter(x=>x.ch==c&&x.sp.id!=0&&x.p&&x.p.length);
    for(const src of srcs){const b=mkB("Veto Act",JSON.parse(JSON.stringify(src.p)),{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,c,false);b.ver[c]=b.p.map(p=>({...p}));
    G.inbox=[];const bb=bv(b,b.ver[c]),x=G.gov;x.ideo=bb.i+3;const n=members(c).length;b.rc=[{q:dt(),ch:c,kind:"passage",y:Math.ceil(n*.85),n:Math.floor(n*.15),p:0,nv:0}];
    afterPass(b,c,b.ver[c]);const w=G.inbox.find(i=>i.k=="vetow");b.st="calendar";b.ch=chs(false).find(z=>z!=c);G.cap=9;signAsk(b.id);const s=G.inbox.find(i=>i.k=="sign"&&i.bill==b.id);out={w:w&&w.body,s:s&&s.body,tried:srcs.length};if(s)break}
    return out})()`);
  assert.match(r.w, /already passed it by more than that, with votes to spare/);
  assert.match(r.s || "", /already passed it by more than that/, "no candidate bill produced a price out of " + r.tried);
});
