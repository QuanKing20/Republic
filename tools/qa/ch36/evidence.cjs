"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {summary,validate,digest}=require("./report.cjs");
const {base,hash}=require("./run.cjs");
const data=require("../../../docs/ch36/results.json"),probe=require("../../../docs/ch36/probe.json");
test("locked panel, receipt hashes and both observed election paths",()=>{
 assert.equal(data.base,base);assert.equal(data.rule,digest("rule.cjs"));assert.equal(data.runner,digest("run.cjs"));
 assert.deepEqual(summary(data.rows),data.stats);
 const changed=[];
 for(const r of data.rows){
  const j=r.a.races.findIndex((e,i)=>e.won!==r.b.races[i]?.won);
  if(j<0)continue;
  const x=r.a.races[j],y=r.b.races[j];
  assert.deepEqual([x.q,x.k,x.a,x.b,x.lean,x.approval],[y.q,y.k,y.a,y.b,y.lean,y.approval]);
  assert(x.won&&!y.won&&x.winA&&!x.winB);
  changed.push(r.i);
 }
 assert.deepEqual(changed,[7,11,12]);
});
test("missing, misleading and corrupt evidence fails for the expected reason",()=>{
 for(const [mutate,msg] of [
  [a=>a.pop(),"cohort size"],[a=>a[1].job.sd++,"job identity"],[a=>a[2].b.on=false,"arm"],
  [a=>a[3].a.checks--,"quarter coverage"],[a=>a[4].b.saves.pop(),"save receipts"],
  [a=>a[0].a.continuation[0].live="0".repeat(64),"continuation mismatch"],
  [a=>a[0].b.elections.pop(),"election observer"],[a=>a[0].a.races[0].points++,"cost"],
  [a=>a[0].b.races[0].b=1.1,"share"],[a=>a[0].a.held=!a[0].a.held,"retention"]
 ]){
  const a=structuredClone(data.rows);mutate(a);assert.throws(()=>validate(a),new RegExp(msg));
 }
});
test("supplementary casework diagnostic is distinct from the panel",()=>{
 assert.deepEqual(probe.map(x=>x.sd),data.rows.filter(x=>x.job.strategy==="idle").map(x=>x.job.sd));
 assert(probe.every(r=>r.cash===0&&r.capacity===0&&r.actions>0&&r.events.length===2));
 assert.equal(probe.reduce((n,r)=>n+r.actions,0),35);
 assert.equal(probe.flatMap(r=>r.events).filter(x=>x.points===0).length,11);
});
test("stock Bot without either wrapper independently matches first idle and active Q16 saves",{timeout:120000},()=>{
 const {Bot}=require("../play/bot"),{STRATEGIES}=require("../play/strategies");
 for(const i of [0,3]){
  const {job,a}=data.rows[i],{st,pt,sd,se}=job,s=STRATEGIES[job.strategy];
  const b=new Bot({st,pt,sd,se,start:s.start,...(s.age?{age:s.age}:{})});
  for(let j=0;j<16;j++){s.quarter(b,j);b.tick()}
  assert.equal(b.errors.length,0);
  assert.equal(hash(b.g.run("saveText()")),a.saves[0]);
 }
});
