"use strict";
// Institutional integrity (BL-042, BL-043): committees follow the chamber; drawing a screen never writes to the game.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness");
const J = (g, code) => JSON.parse(g.run(`JSON.stringify((()=>{${code}})())`));

test("a member who leaves between elections leaves every committee and leadership post at once, before the next committee vote (BL-042)", () => {
  const g = newGame("OH", "D", 3);
  const r = J(g, `const M=members("SH").filter(m=>!m.P),ids=G.cm.SH.flatMap(c=>c.mem),victim=M.find(m=>G.cm.SH.some(c=>c.chair==m.id))||M[0];
   const was=G.cm.SH.filter(c=>c.mem.includes(victim.id)).length,chairs=G.cm.SH.filter(c=>c.chair==victim.id).length;
   // promoted to the state senate mid-quarter: the seat is filled by someone new, the old one is no longer in this chamber
   const nw=Object.assign(nmem(victim.dl,victim.p),{st:victim.st,dist:victim.dist});members("SH")[members("SH").indexOf(victim)]=nw;IX=null;
   const stale=G.cm.SH.filter(c=>c.mem.includes(victim.id)||c.chair==victim.id||c.rank==victim.id).length;
   const fixed=cmHeal();const after=G.cm.SH.filter(c=>c.mem.includes(victim.id)||c.chair==victim.id||c.rank==victim.id).length;
   const ids2=new Set(members("SH").map(m=>m.id)),bad=G.cm.SH.flatMap(c=>c.mem).filter(id=>!ids2.has(id)).length;
   const again=cmHeal();return{was,chairs,stale,fixed,after,bad,again,ld:ids2.has(G.ld.SH.lead)&&ids2.has(G.ld.SH.min)}`);
  assert.ok(r.was >= 1 && r.stale >= 1, "the departed member really sat on committees: " + JSON.stringify(r));
  assert.deepEqual(r.fixed, ["SH"]); assert.equal(r.after, 0); assert.equal(r.bad, 0); assert.deepEqual(r.again, [], "nothing to repair the second time"); assert.equal(r.ld, true);
});
test("a tick never leaves a committee roster that names someone outside the chamber, over 40 quarters of NPC promotions and replacements", () => {
  const g = newGame("OH", "D", 1);
  for (let q = 0; q < 40; q++) {
    g.run("G.inbox=[];tick()");
    const bad = J(g, `const b=[];for(const c of CHALL){const ids=new Set(members(c).map(m=>m.id));for(const C of(G.cm[c]||[]))for(const id of C.mem.concat([C.chair,C.rank].filter(x=>x!=null)))if(!ids.has(id))b.push(c+":"+C.id+":"+id)}return b`);
    assert.deepEqual(bad, [], "quarter " + (q + 1));
  }
});
test("drawing the Legislature tab (witness panel, bill cards) does not change the saved game (BL-043)", () => {
  const g = newGame("OH", "D", 2);
  g.run(`G.cap=9;const b=mkB('Road Safety Act',[{t:'sp',k:'inf',d:44,o:1}],G.me,h0(),G.bid++);fileBill(b,'SH',false);b.st='committee';tab='Legislature';`);
  const before = g.run("saveText()");
  g.run("render0()");
  g.run("for(const b of G.bills)if(b.sp.id==0)witPanel(b)");
  assert.equal(g.run("saveText()"), before, "rendering must leave the save byte-identical");
  assert.equal(g.run("G.bills.filter(b=>'wit' in b).length"), 0, "no bill got a witness list from being looked at");
});
