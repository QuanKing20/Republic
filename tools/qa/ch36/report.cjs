"use strict";
const {jobs,base,hash}=require("./run.cjs");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const digest=f=>hash(fs.readFileSync(path.join(__dirname,f)));
const hex=s=>typeof s==="string"&&/^[0-9a-f]{64}$/.test(s);
function validate(rows){
 assert.equal(rows.length,jobs.length,"cohort size");
 for(const [i,r] of rows.entries()){
  assert.equal(r.i,i,"job order");
  assert.deepEqual(r.job,jobs[i],"job identity");
  assert(hex(r.a.initial)&&r.a.initial===r.b.initial,"initial state");
  for(const key of ["a","b"]){
   const t=r[key];
   assert.equal(t.on,key==="b","arm");
   assert.equal(t.checks,48,"quarter coverage");
   assert(t.saves.length===2&&t.saves.every(hex),"save receipts");
   assert(t.continuation.length===3&&t.continuation.every(s=>hex(s.live)&&s.live===s.replay),"continuation mismatch");
   assert.equal(t.held,t.office.at(-1)[1]>=0,"retention");
   assert(t.office[0][0]===1&&t.office.every(([q,o],j)=>q<=48&&(!j||q>t.office[j-1][0])&&[-1,0,1,2,3,4,5].includes(o)),"career history");
   assert.deepEqual(t.elections,t.races.map(e=>[e.q,e.k,e.won]),"election observer");
   for(const e of t.races){
    assert(typeof e.won==="boolean"&&e.q>=1&&e.q<=48&&(!e.won||e.nominated),"invalid election");
    if(e.points===undefined)continue;
    const units=e.letters+2*e.broken-e.repair-e.laws;
    assert.equal(e.points,.625*Math.max(0,Math.min(4,units-1)),"cost");
    assert(e.nominated&&e.a>=0&&e.a<=1&&e.b>=0&&e.b<=1&&e.b<=e.a+1e-12,"share");
    if(!e.three)assert(Math.abs(e.b-Math.max(.005,e.a-e.points/100))<1e-10||e.a>=.995,"two-party shift");
    assert.equal(e.won,key==="a"?e.winA:e.winB,"actual result");
   }
  }
 }
}
function summary(rows){
 validate(rows);
 const out={};
 for(const strategy of ["idle","chaos","cautious","statesman","all"]){
  const group=rows.filter(r=>strategy==="all"||r.job.strategy===strategy);
  const s=out[strategy]={};
  for(const key of ["a","b"]){
   const runs=group.map(r=>r[key]),events=runs.flatMap(t=>t.races);
   const defenses=events.filter(e=>e.points!==undefined);
   s[key]={held:runs.filter(r=>r.held).length,safeHeld:group.filter(r=>r.job.se==="safe"&&r[key].held).length,
    wins:events.filter(e=>e.won).length,races:events.length,defenses:defenses.length,
    exposed:defenses.filter(e=>e.points>0).length,flips:defenses.filter(e=>e.winA!==e.winB).length,
    meanCost:+(defenses.reduce((n,e)=>n+e.points,0)/defenses.length).toFixed(3),
    distinct:new Set(runs.map(r=>JSON.stringify(r.office))).size};
  }
  s.changed=group.filter(r=>JSON.stringify(r.a.office)!==JSON.stringify(r.b.office)).map(r=>r.job.sd);
 }
 return out;
}
module.exports={validate,summary,digest};
if(require.main===module){
 const dir=process.argv[2],rows=dir?jobs.map((_,i)=>JSON.parse(fs.readFileSync(path.join(dir,i+".json")))):require("../../../docs/ch36/results.json").rows;
 const stats=summary(rows);
 if(dir){
  const receipt={base,node:process.version,platform:process.platform,rule:digest("rule.cjs"),runner:digest("run.cjs"),stats,rows};
  fs.writeFileSync(path.join(__dirname,"../../../docs/ch36/results.json"),JSON.stringify(receipt,null,1)+"\n",{flag:"wx"});
 }
 console.log(JSON.stringify(stats));
}
