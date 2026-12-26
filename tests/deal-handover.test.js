"use strict";
// A bill stuck behind a chair of the other party can be handed to a willing colleague in the chair's party; the player stays a co-sponsor.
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
// a player bill in committee whose chair belongs to the other party and refuses it, plus a willing colleague in the chair's party
const PREP = `const c=pch(),src=G.bills.filter(x=>x.ch==c&&x.sp.id!=0&&x.p&&x.p.length)[globalThis.SRC||0]||G.bills.find(x=>x.ch==c&&x.sp.id!=0&&x.p&&x.p.length);const b=mkB("Handover Act",JSON.parse(JSON.stringify(src.p)),{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,c,false);
  const C=cmte(c,b.cm),chair=who(C.chair);chair.p=G.me.p=="D"?"R":"D";chair.ideo=0;G.inbox=[];`;
test("the option is offered only when handing over would make the chair hear the bill, and applying it changes the sponsor, keeps the player as co-sponsor and says so", () => {
  // Which sample bill gives this scenario depends on the world, so try each candidate until the scenario exists.
  let r, g;
  for (let k = 0; k < 8; k++) { g = setup(); g.run("globalThis.SRC=" + k); r = RUN(g); if (!r.skip) break; }
  function RUN(g) { return J(g, `(()=>{${PREP}
    const P=b.ver[b.ch]||b.p,ms=members(c).filter(m=>!m.P&&m.id&&m.p==chair.p&&m.id!=chair.id);
    // find a state where the party swap alone flips the chair
    let m=null;for(let k=-6;k<=6&&!m;k+=.05){chair.ideo=k;if(!chairOK(chair,b,0)&&chairOK(chair,{...b,sp:{id:ms[0].id,p:chair.p}},0))m=ms[0]}
    if(!m)return {skip:1};
    // make that colleague a real supporter of the bill (their own stance, not a bonus)
    for(let k=-6;k<=6&&V(m,bv(b,P))<=.3;k+=.25)m.ideo=k;
    if(V(m,bv(b,P))<=.3)return {skip:2};
    G.met={};G.cap=9;m.rel=0;G.cv=null;talk(m.id,b.id);
    const offered=!!G.cv&&G.cv.opts.some(o=>o.id=="handover");
    const label=offered?G.cv.opts.find(o=>o.id=="handover").l:"";
    if(offered)cvAct("handover");
    return {offered,label,sp:b.sp.id==m.id,spp:b.sp.p==m.p,cos0:(b.cos||[]).includes(0),hs:b.hs,hist:b.hist.some(h=>/now the sponsor and you remain a co-sponsor/.test(h.t||h.x||JSON.stringify(h))),bottled:bottled(b)}})()`); }
  assert.ok(!r.skip, "scenario: a chair who refuses only because of the sponsor's party");
  assert.equal(r.offered, true);
  assert.match(r.label, /credit becomes/);
  assert.equal(r.sp, true);
  assert.equal(r.cos0, true);
  assert.equal(r.hist, true);
  assert.equal(r.bottled, false, "the chair would now hear it");
});
test("no hand-over is offered for a colleague in the player's own party, or when the chair already hears the bill", () => {
  const g = setup();
  const r = J(g, `(()=>{${PREP}const own=members(c).find(m=>!m.P&&m.id&&m.p==G.me.p&&m.id!=chair.id);
    const a=handOverOK(b,own,1);chair.p=G.me.p;chair.ideo=b.i;const other=members(c).find(m=>!m.P&&m.id&&m.p!=G.me.p);const f=handOverOK(b,other,1);return {a,f}})()`);
  assert.equal(r.a, false);
  assert.equal(r.f, false);
});
