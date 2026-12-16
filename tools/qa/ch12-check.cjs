"use strict";
// Run explicitly with node --test tools/qa/ch12-check.cjs on a full clone.
const {test}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {validate}=require("./ch12-study.cjs");
const e=require("../../docs/ch12/results.json");
const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
test("frozen contract and fixed arms",()=>{
 assert.equal(e.base,"b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461");
 assert.equal(e.gate,hash(fs.readFileSync(path.join(__dirname,"../../tests/career-holdout.test.js"))));
 validate(e.panels);
 for(const [a,b] of [["pold","p26"],["k22","k26"]]){
  const {rows}=e.panels[a];
  const drift=rows.filter((r,i)=>r.R!==e.panels[b].rows[i].R).map(r=>r.job.sd);
  assert.deepEqual(drift,a==="pold"?[12301,12302,22303]:[12304,12305]);
  rows.forEach((r,i)=>{
   const s=e.panels[b].rows[i];
   for(const k of ["held","won","lost","wonOffices","lostOffices"])assert.deepEqual(r[k],s[k]);
   assert.notEqual(r.save,s.save);
  });
 }
});
test("incomplete, duplicated, mislabeled and altered controls fail",()=>{
 for(const change of [p=>p.pold.rows.pop(),p=>p.k22.rows[4]=p.k22.rows[0],p=>p.p22.rows[0].held=1,
  p=>p.pboth.rows[1].save="0".repeat(64),p=>p.preverse.rows[1].save="1".repeat(64),p=>p.p26.method="keys"]){
  const p=structuredClone(e.panels);change(p);assert.throws(()=>validate(p));
 }
});
test("power intervention only restores the initialization bytes at the causal site",()=>{
 const {swaps,saves}=e.init;
 assert.notEqual(...saves);
 assert.deepEqual(swaps.map(s=>s.after),[saves[1],saves[1],saves[0]]);
 assert.equal(swaps[2].source[0],"justice.js:22");
});
test("first differing comparison uses identical random inputs and a different pair",()=>{
 const a=e.oh.decisions[22],b=e.oh.decisions[26];
 assert.deepEqual(a.roster,b.roster);assert.equal(a.state,b.state);
 assert.deepEqual(a.pairs[0],b.pairs[0]);
 assert.deepEqual(a.pairs[1].slice(2,4),b.pairs[1].slice(2,4));
 assert.notEqual(a.pairs[1][1],b.pairs[1][1]);
 assert.deepEqual([a.pairs.length,b.pairs.length,a.order[0],b.order[0]],[11,12,"J4","J3"]);
 assert.deepEqual(b,e.oh.decisions.old);
 assert.equal(e.oh.traces[22].findIndex((x,i)=>x.hash!==e.oh.traces.old[i].hash),15);
 assert.equal(e.oh.traces[22].findIndex((x,i)=>x.R!==e.oh.traces[26][i].R),31);
});
test("packed reload survives transfer but the receiving runtime controls selection",()=>{
 const [a,b]=e.resume;
 assert.equal(a.length,4);assert.equal(b.length,4);
 for(let i=0;i<4;i++){
  for(const x of [a[i],b[i]]){assert(x.packed);assert.equal(x.input,x.restored)}
  assert.equal(a[i].input,b[i].input);assert.notEqual(a[i].next,b[i].next);
  if(i<2)assert.deepEqual([a[i].press,b[i].press],[["J4"],["J3"]]);
 }
});
test("both comparison schedules replay the observed selector distributions",()=>{
 const a=require("../../docs/ch12/cost22.json"),b=require("../../docs/ch12/cost26.json");
 for(const x of [a,b]){
  assert.deepEqual(x.counts.binary,a.counts.native);
  assert.deepEqual(x.counts.plain,b.counts.native);
  assert.deepEqual(x.counts.keys,a.counts.keys);
  for(const tally of Object.values(x.counts))assert.equal(Object.values(tally).reduce((u,v)=>u+v),10000);
 }
 assert.notDeepEqual(a.counts.keys,a.counts.native);
});
