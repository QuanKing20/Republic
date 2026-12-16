"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const {hash,choice,select,power,schedule,ticket}=require("./rules.cjs");
const {metadata,resolve}=require("./contract.cjs"),{create}=require("./adapter.cjs");
const data=JSON.parse(require("node:fs").readFileSync(process.env.CH14_REPORT||require("node:path").join(__dirname,"../../../docs/ch14/results.json")));
const roster=[{id:"b",skep:.5},{id:"a",skep:.5},{id:"c",skep:0}];
test("equal weights have canonical order, zero has no tickets, and ties in legacy retain order",()=>{
 for(let q=0;q<128;q++){
  const pick=a=>select(a,2,["test",q],x=>x.skep*2);
  const pair=pick(roster);
  assert.deepEqual(pair,pick(roster.slice().reverse()));
  assert.deepEqual(pair.map(x=>x.id).sort(),["a","b"]);
 }
 assert.deepEqual(schedule(roster,()=>0),roster);
 for(const w of [0,-1,1.5,Infinity,2**32+1])assert.throws(()=>ticket(["test"],w));
 assert.throws(()=>select([roster[0],roster[0]],1,[],()=>1));
 assert.throws(()=>select(roster,1,[],()=>-1));
});
test("unrelated events, order changes and retries cannot perturb a keyed choice",()=>{
 const a=choice("portable",41317),fail=()=>assert.fail("consumed shared RNG");
 const expected=a.shift(roster,15,"S",12,"edu",fail);
 for(let i=0;i<100;i++)a.press(roster,i,fail);
 assert.deepEqual(a.shift(roster.slice().reverse(),15,"S",12,"edu",fail),expected);
 assert.throws(()=>a.shift(roster,15,"S",undefined,"edu",fail));
});
test("unsigned or stale provenance fails closed against the independent receipt",()=>{
 const bytes="original",s=metadata("portable",41317,bytes),r=hash(s);
 assert.deepEqual(resolve(bytes,s,r),{rule:"portable",seed:41317});
 for(const invalid of [null,"",s.replace("portable","unknown"),s.replace("/1","/2"),s.replace("41317","42")]){
  assert.throws(()=>resolve(bytes,invalid,r));
 }
 const future=s.replace("/1","/2");
 assert.throws(()=>resolve(bytes,future,hash(future)));
 assert.throws(()=>resolve("altered",s,r));
 assert.throws(()=>resolve(bytes,s));
});
test("restricted arithmetic and adapter failures never fall back silently",()=>{
 assert.equal(power(0,2),0);assert.equal(power(2,10),1024);
 for(const args of [[-1,.4],[0,-1],[NaN,1],[Infinity,1],[2,2048],[Number.MIN_VALUE,.5]])assert.throws(()=>power(...args));
 const before=vm.runInContext;
 assert.throws(()=>create("portable",99,()=>vm.runInContext("1",vm.createContext(),{filename:"exec.js"})));
 assert.equal(vm.runInContext,before);
});
function check(d){
 for(const rule of ["native","schedule","weighted","portable"]){
  const [a,b]=[22,26].map(v=>{
   const result=d[rule+v];
   assert.equal(result.rule,rule);
   assert.equal(result.gate,hash(require("node:fs").readFileSync(require("node:path").join(__dirname,"../../../tests/career-holdout.test.js"))));
   assert.equal(result.node,v===22?"v22.24.0":"v26.14.0");
   assert.deepEqual(result.rows.map(r=>r.job.sd),[41317,52709,61981,73237,84629]);
   return result.rows;
  });
  a.forEach((x,i)=>{
   const y=b[i];assert.deepEqual(x.job,y.job);assert.equal(x.job.q,32);
   for(const row of [x,y]){
    assert.match(row.digest,/^[a-f0-9]{64}$/);assert.equal(row.won,row.wonOffices.length);
    assert.equal(row.lost,row.lostOffices.length);assert([0,1].includes(row.held)&&row.ms>0);
   }
   assert.equal(x.digest===y.digest,["schedule","portable"].includes(rule));
  });
 }
 for(const source of [22,26])for(const receiver of [22,26]){
  const rows=d["r"+source+"-"+receiver].rows;
  assert.deepEqual(rows.map(r=>r.rule),["native","portable","schedule"]);
  for(const [i,row] of rows.entries()){
   if(!i&&source!==receiver)assert.equal(row.refused,true);
   else{
    assert(row.packed&&row.matches);
    assert.deepEqual(row.continued,d["make"+source].rows[i].direct);
    assert.deepEqual(row.continued.map(c=>c.q),[15,16,17]);
   }
  }
 }
 for(const arm of ["weighted","portable"])assert.deepEqual(d["repeat"+arm].rows.map(r=>r.digest),d[arm+"26"].rows.map(r=>r.digest));
 assert.equal(d.math22.digest,d.math26.digest);
}
test("full evidence matrix and negative controls",()=>{
 check(data);
 for(const damage of [d=>d.native26.rows.pop(),d=>d.portable22.rows.reverse(),
  d=>d.schedule26.rows[0].digest=d.native22.rows[0].digest,d=>d["r22-26"].rows[1].continued.pop(),
  d=>d["r26-22"].rows[0].refused=false]){
  const d=structuredClone(data);damage(d);assert.throws(()=>check(d));
 }
});
test("real shift fixture separates a donor change from RNG count",()=>{
 const a=data.make22.exec,b=data.make26.exec;
 assert.equal(a[0].after,b[0].after);assert.notDeepEqual(a[0].donors,b[0].donors);
 assert.deepEqual(a.slice(1),b.slice(1));
 for(const r of a.slice(2))assert.equal(r.before,r.after);
});
