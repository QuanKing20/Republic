"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const install=require("./cache.cjs"),math=require("../../tools/qa/ch32/math.cjs");
const {compare}=require("./run.cjs"),{validate,summarize}=require("./analyze.cjs");
const {hash}=require("../../tools/qa/ch20-lib.cjs");
test("cache preserves values, zero signs and errors under repeated eviction",()=>{
 for(const limit of [0,1,4096]){
  const m={...math},stats=install(m,limit);
  for(const key of Object.keys(m)){
   for(const x of [-0,0,Number.MIN_VALUE,0.75,0.75,3.8,1,Infinity,NaN,null,-2,-2,2**61]){
    let expected;
    try{expected=math[key](x)}
    catch(e){assert.throws(()=>m[key](x),{name:e.name,message:e.message});continue}
    assert(Object.is(m[key](x),expected));
   }
  }
  for(let i=1;i<=8200;i++){
   const x=i/1000;
   const y=math.sin(x);
   assert.equal(m.sin(x),y);
   assert.equal(m.sin(x),y);
  }
  assert.equal(stats.sin.peak,limit);
  assert(stats.sin.evicted>=(limit?8192:0));
  if(limit)assert(stats.sin.hits>=8200);
  else assert.equal(stats.sin.hits+stats.sin.evicted,0);
 }
 for(const cap of [4097,Infinity,-1,0.1])assert.throws(()=>install({...math},cap),/cache capacity/);
});
test("cache is local to instance and function and cannot mask a cold error",()=>{
 const a={...math},b={...math};
 const left=install(a,4096),right=install(b,4096);
 a.sin(1);a.sin(1);a.cos(1);b.sin(1);
 assert.equal(left.sin.hits,1);assert.equal(left.cos.hits+right.sin.hits,0);
 for(let i=0;i<2;i++)assert.throws(()=>a.log(-1),/negative log/);
 assert.equal(left.log.peak,0);
});
test("live comparison detects changed bytes, hash, streams, office and observer",()=>{
 const sample={q:17,text:"π",rng:[1,2],off:0,change:null,elections:[]};
 const expected={...sample,utf8:2,sha256:hash(sample.text)};
 const bytes=Buffer.from(sample.text);
 compare(sample,expected,bytes);
 assert.throws(()=>compare({...sample,text:"σ"},expected,bytes),/save bytes/);
 for(const patch of [{sha256:"0".repeat(64)},{rng:[3,2]},{rng:[1,3]},{off:1},{change:{}},{elections:[{yr:2030}]}])
  assert.throws(()=>compare(sample,{...expected,...patch},bytes),/CH32 state or observer/);
});
test("balanced receipts reproduce frozen CH32 transcripts",()=>{
 const summary=summarize(require("./runs.json"));
 for(const host of ["node","chrome"])for(const arm of ["A","B"])assert.equal(summary.all[host][arm].n,384);
});
test("tampered or incomplete receipts fail at the intended control",()=>{
 for(const [mutate,reason] of [
  [r=>r.pop(),/missing trial/],[r=>r.reverse(),/trial order/],
  [r=>r[0].identity={},"source receipt"],[r=>r[0].node.samples.pop(),/sample count/],
  [r=>r[1].chrome.stats.sin.peak=4097,/cache bounds/],
  [r=>r[2].chrome.stats.sin.calls++,/changed sine misses/],
  [r=>r[0].node.stats.sin.calls++,/different workload/],
  [r=>r[0].node.stats.sin.hits++,/uncached activity/],
  [r=>r[3].chrome.rss=0,/memory receipt/],
  [r=>r[7].node.samples[0][0]=-1,/invalid timings/],
  [r=>r[4].toNode.trace="invalid",/state transcript/],
  [r=>r[19].toBrowser.count--,/checkpoint coverage/]
 ]){
  const r=structuredClone(require("./runs.json"));
  mutate(r);assert.throws(()=>validate(r),new RegExp(reason));
 }
});
