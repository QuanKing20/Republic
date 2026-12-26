"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function opening(st, pt, seed, mode, reload=false) {
  const run=runtime(ROOT);
  run("render=()=>{};startFresh();newGame("+JSON.stringify({st,pt,sd:seed,nm:"Project QA",start:"citizen",age:45})+");MN.on=0;G.intro=0");
  const id=run(`(()=>{
    G.camp=null;G.me.nid=25;G.me.fav=0;oo().org=10;G.grp.tea.rel=0;
    const m=members("SH").find(x=>!x.P);
    const s=sxRng(()=>STY.prj.mk("edu"));s.stg=3;s.d.inc=m.id;
    const mode=${JSON.stringify(mode)};
    if(mode==="generic")s.d.inc=null;
    if(mode==="early"){s.d.shared=1;delete s.d.sg;STY.prj.auto(s)}
    else sxRng(()=>STY.prj.act(s,mode==="private"?"own":"share"));
    if(mode==="dead")m.out={how:"died"};
    s.d.q=9;G.sx.r=42;
    return s.id;
  })()`);
  if(reload)assert.equal(run("loadText(saveText())"),true);
  return JSON.parse(run("JSON.stringify((()=>{const s=G.sx.st.find(x=>x.id==="+id+");const r=R;sxRng(()=>STY.prj.step(s));return {nid:G.me.nid,closed:!s.open,proj:oo().proj,attendance:JSON.stringify(G.mm).includes('cut the ribbon with you'),rng:G.sx.r,otherRng:R===r}})())"));
}
for(const [st,pt,seed] of [["OH","D",42],["TX","R",43]])test(st+" project opening credit follows actual attendance",()=>{
  const dead=opening(st,pt,seed,"dead"), privateOpening=opening(st,pt,seed,"private"), living=opening(st,pt,seed,"living"), generic=opening(st,pt,seed,"generic"), early=opening(st,pt,seed,"early");
  assert.equal(dead.nid,29);assert.equal(dead.nid,privateOpening.nid);
  assert.equal(living.nid,27.5);assert.equal(generic.nid,27.5);assert.equal(early.nid,27.5);
  assert.equal(dead.attendance,false);assert.equal(living.attendance,true);assert.equal(early.attendance,false);
  for(const x of [dead,privateOpening,living,generic,early]){assert.equal(x.closed,true);assert.equal(x.proj,1);assert.equal(x.otherRng,true);assert.equal(x.rng,living.rng)}
});
test("generic opening survives native save and reload",()=>{
  assert.deepEqual(opening("OH","D",42,"generic",true),opening("OH","D",42,"generic"));
});
