"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {previewLoader}=require("../tools/qa/play/preview-load");
const load=previewLoader();
// Complement the existing browser test; this is the same actual nomination logic without the wizard/runtime browser dependency.
test("hostile confirmation chamber receives labelled, confirmable consensus options after two rejections",()=>{
 const g=load();g.run('newGame({st:"MA",pt:"R",sd:82,nm:"Dana Whitfield",start:"office",age:40,bg:"owner"});G.intro=0;MN.on=0;render=function(){};G.off=1;syncSeat();setExec("gov",G.me)');
 const r=JSON.parse(g.run(`JSON.stringify((()=>{
  const out={early:0,late:0,cons:0,labelled:0,f0:null,f1:null};
  const M=members(confirmationCh("S"));if(!ctConfirms())throw Error("fixture must confirm nominations");G.me.ideo=.65;for(const m of M){if(!m.P){m.p="D";m.ideo=-.55}}organize(confirmationCh("S"));out.hostile=M.filter(m=>m.p==="D").length>M.length/2;
  const slate=f=>{G.inbox.length=0;G.ex.nom=G.ex.nom.filter(x=>!(x.jud&&x.st==="pick"));ctNom("S",{i:0,q:G.n.q,f});return {n:G.ex.nom.at(-1),it:G.inbox.find(x=>x.sub==="nom"&&x.st==="open")}};
  for(let k=0;k<6;k++){const {n}=slate(0);out.early+=n.proj.filter(o=>o.ok).length}
  for(let k=0;k<6;k++){const {n,it}=slate(2);if(n.cands[2].cons)out.cons++;if(n.proj[2].ok)out.late++;if(/consensus pick/.test(it.opts[2].l))out.labelled++}
  const v={lv:"S",i:0,q:G.n.q};G.ct.vac.push(v);const n={id:9001,l:"S",jud:1,seat:0};
  nFail(n,{nm:"X"},{n:20,y:10,opp:[]});out.f0=v.f;nFail(n,{nm:"X"},{n:20,y:10,opp:[]});out.f1=v.f;
  return out;
 })())`));
 assert.ok(r.hostile);assert.equal(r.f0,1);assert.equal(r.f1,2);assert.equal(r.cons,6);assert.equal(r.labelled,6);assert.ok(r.late>=5,"confirmable consensus picks: "+r.late);assert.ok(r.early<=2,"same-party passes: "+r.early);
});
