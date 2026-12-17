"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {base}=require("./run.cjs"),{analyze,validate,digest}=require("./report.cjs");
const data=require("../../../docs/ch39/panel.json"),pilot=require("../../../docs/ch39/pilot.json");
const receipt=require("../../../docs/ch39/summary.json"),diag=require("../../../docs/ch39/continuation.json");
test("all arms, exact code receipts, observed failures and rejection preserved",()=>{
 assert.equal(receipt.base,base);
 for(const [path,sha] of Object.entries(receipt.files))assert.equal(digest(path),sha);
 validate(pilot,true);
 const s=analyze(data);
 assert.deepEqual(s,receipt.summary);
 assert(s.rejection.includes("continuation"));
 assert(s.rejection.includes("active aggregate harm"));
 assert(s.discrepancies.some(([sd,strategy,arm,q])=>sd===391057&&strategy==="selective"&&arm===2&&q===17));
});
test("evidence validator rejects omissions and counter mutations for specific reasons",()=>{
 for(const [f,msg] of [
  [a=>a.pop(),"cohort"],[a=>a[2].job.sd++,"job"],[a=>a[1].row.arm++,"arm"],
  [a=>a[2].row.initial="0".repeat(64),"starting state"],[a=>a[2].row.checks--,"coverage"],
  [a=>a[2].row.saves.pop(),"save evidence"],[a=>a[1].row.resume.pop(),"resume evidence"],
  [a=>a[2].row.elections.pop(),"observer"],[a=>a[2].row.races[0].points=2.501,"share"],
  [a=>a[2].row.races[0].points=1.1,"deduction"],
  [a=>a[2].row.intake.push([1,"help",true,0,true]),"capacity charge"],
  [a=>a[2].row.intake.push(...Array(2).fill([1,"help",true,1,true])),"double intake"]
 ]){
  const d=structuredClone(data);f(d);assert.throws(()=>validate(d),new RegExp(msg));
 }
});
test("NV divergence occurs before tick on stock and v2, isolated chamber reset restores equality",()=>{
 assert.deepEqual(diag.map(r=>[r.arm,r.reset]),[[0,false],[0,true],[2,false],[2,true]]);
 for(const r of diag){
  assert(r.load.same);
  assert.equal(r.afterActions.same,r.reset);
  assert.equal(r.afterTick.same,r.reset);
  assert.deepEqual(r.later.map(x=>x.same),[r.reset,r.reset]);
  assert.equal(r.filings[0].before[1],r.reset?"USH":"SH");
  assert.equal(r.filings[0].ok,r.reset);assert(r.filings[1].ok);
  if(r.arm===2&&!r.reset){
   const row=data.find(t=>t.job.sd===391057&&t.job.strategy==="selective").row;
   assert.deepEqual(row.resume,[r.afterTick,...r.later].map(x=>[x.live,x.reload]));
  }
 }
});
test("all repeated v2 receipts match the initial panel, and spam defers exposure at the same Q7 defense",()=>{
 assert.deepEqual(data.filter(t=>t.row.arm===2),pilot);
 for(const st of ["WI","GA","OH"]){
  const find=strategy=>pilot.find(t=>t.job.st===st&&t.job.strategy===strategy).row;
  assert(find("idle").races.find(e=>e.q===7).points>0);
  for(const strategy of ["help","pledge"]){
   const r=find(strategy),e=r.races.find(x=>x.q===7);
   assert.equal(e.points,0);assert.equal(e.completed,0);assert.equal(e.broken,1);
   assert(r.outcomes.some(([q,end])=>q<7&&end>7));
  }
 }
});
