"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),path=require("node:path");
const {hash,gateHashes}=require("../../tools/qa/ch20-lib.cjs");
const data=require("./careers.json"),diag=require("./diagnosis.json"),trace=require("./trace.json");
const pin="470e1b9d7a750372121e936b2ffa46a0167bdaea";
const jobs=[["PA","D","cautious",520219,32],["AZ","R","chaos",660239,32],["WI","D","grassroots",739391,64]];
function checkRow(r,q){
 assert.equal(r.q,q);
 assert.match(r.sha256,/^[0-9a-f]{64}$/);
 assert(Number.isSafeInteger(r.utf8)&&r.utf8>0);
 assert.equal(r.rng.length,2);assert(r.rng.every(Number.isSafeInteger));
 assert([r.step,r.serialize].every(v=>Number.isFinite(v)&&v>=0));
}
function pair(a,b,reported){
 assert.equal(reported.bytes,a.sha256===b.sha256&&a.utf8===b.utf8,"contradictory bytes");
 assert.equal(reported.rng,JSON.stringify(a.rng)===JSON.stringify(b.rng),"stream discrepancy");
 assert.equal(reported.outcomes,a.off===b.off&&JSON.stringify(a.elections)===JSON.stringify(b.elections),"outcome discrepancy");
}
function check(d){
 assert.equal(d.base,pin);
 assert.equal(d.rows.length,jobs.length);
 for(const [i,r] of d.rows.entries()){
  const {st,pt,strategy,sd,q}=r.job;
  assert.deepEqual([st,pt,strategy,sd,q],jobs[i]);
  assert.equal(r.direct.length,q+1,"missing checkpoint");
  assert.equal(r.error,undefined);
  for(const [n,x] of r.direct.entries()){
   checkRow(x.node,n);checkRow(x.browser,n);pair(x.node,x.browser,x);
  }
  for(const [key,src,local] of [["browserToNode","browser","node"],["nodeToBrowser","node","browser"]]){
   assert.equal(r[key].length,4,"missing continuation");
   for(const [j,x] of r[key].entries()){
    checkRow(x,j+16);
    pair(r.direct[j+16][src],x,x.vsSource);
    pair(r.direct[j+16][local],x,x.vsLocal);
    assert.equal(x.vsSource.bytes,j===0);
   }
  }
  assert.equal(r.direct.some(x=>x.bytes),false);
  assert.equal(r.pass,false,"false acceptance");
 }
}
test("predeclared direct and cross-host comparisons",()=>check(data));
test("reject edited results, dropped rows and false acceptance",()=>{
 for(const [fn,reason] of [
  [r=>r.direct.pop(),/missing checkpoint/],[r=>r.nodeToBrowser.pop(),/missing continuation/],
  [r=>r.browserToNode[0].sha256="0".repeat(64),/contradictory bytes/],
  [r=>r.direct[0].bytes=true,/contradictory bytes/],[r=>r.pass=true,/false acceptance/],
  [r=>r.direct[1].node.rng[0]++,/stream discrepancy/],[r=>r.direct[0].browser.off++,/outcome discrepancy/]
 ]){
  const changed=structuredClone(data);fn(changed.rows[0]);assert.throws(()=>check(changed),reason);
 }
});
test("Q0 isolated exp intervention and negative control",()=>{
 assert.equal(diag.rows.length,3);
 for(const [i,r] of diag.rows.entries()){
  const x=data.rows[i].direct[0];assert.equal(r.seed,jobs[i][3]);
  assert.equal(r.observedBrowser,r.predictedBrowser);
  assert.equal(r.runs[0].hd,r.observedBrowser);assert.notEqual(r.hd,r.observedBrowser);
  assert.equal(r.runs.find(y=>y.label==="log").sha256,x.node.sha256);
  const exp=r.runs.find(y=>y.label==="exp");
  assert.equal(exp.unseenCalls,0);assert.equal(exp.sha256,x.browser.sha256);
 }
});
test("published gate raw hash reconstructed separately from normalized hash",()=>{
 const gate=gateHashes();
 assert.equal(gate.lf,diag.reported.lf);
 const text=fs.readFileSync(path.join(__dirname,"../..",gate.path),"utf8");
 assert.equal(hash(text.replace(/\r?\n/g,"\r\n")),diag.reported.raw);
});
test("Arizona baseline and observed stream deltas",()=>{
 const az=data.rows[1].direct;
 assert.equal(trace.sd,660239);
 assert.equal(az.find(x=>!x.rng).node.q,25);
 assert.equal(az.find(x=>x.node.rng[1]!==x.browser.rng[1]).node.q,32);
 assert.equal((az[25].node.rng[0]-36*0x6D2B79F5)|0,az[25].browser.rng[0]);
 for(const k of [25,32])assert.equal(trace.arms[0]["q"+k].sha,az[k].node.sha256);
});
test("host arithmetic controls do not imply portable power covers all doubles",()=>{
 const {power}=require("../../tools/qa/ch23/rules.cjs");
 assert(Object.is(power(-0,3),-0));
 assert.equal(power(-2,-3),-.125);
 assert.equal(power(2,-1022),2**-1022);
 assert.equal(power(Number.MAX_VALUE,1),Number.MAX_VALUE);
 assert.equal(power(.003,3)*.02,5.4e-10);
 assert.throws(()=>power(-2,.5),/negative base/);
 assert.throws(()=>power(2,-1023),/output exponent|subnormal/);
 assert.throws(()=>power(2,1024),/overflow/);
 assert(Math.sqrt(Number.MIN_VALUE)>2**-1022);
 assert.throws(()=>power(Number.MIN_VALUE,.5),/non-normal base/);
});
test("sine and exponent perturbations separate state from stream agreement",()=>{
 const sine=trace.arms.find(a=>a.use.join()==="sin"),exp=trace.arms.find(a=>a.use.join()==="exp");
 assert.equal(sine.firstRngMismatch,null);assert.equal(sine.hashMatches,0);
 assert.equal(exp.firstRngMismatch,25);assert.equal(exp.hashMatches,1);
 assert.equal(trace.arms.at(-1).residuals[0].fields[0].path,"G.pf");
});
test("Q17 Arizona observer repeats Q15 result in both fresh players",()=>{
 const r=data.rows[1];
 const [event]=r.direct[15].node.elections;
 assert.equal(event.yr,2030);assert.equal(r.direct[17].node.elections.length,0);
 for(const key of ["nodeToBrowser","browserToNode"]){
  const obs=r[key][1];
  assert.equal(obs.off,r.direct[17].node.off);
  assert.deepEqual(obs.elections,[{...event,q:17}]);
 }
});
test("portrait-only control fails and paired diagnostic covers all AZ checkpoints",()=>{
 const a=require("./assets.json");
 assert.equal(a.sd,660239);assert.equal(a.arms.length,3);
 const [catalog,replay,wide]=a.arms;
 assert.equal(catalog.hashMatches,0);
 assert.deepEqual(replay.use,["exp","log","log10","sin"]);
 for(const arm of [replay,wide]){
  assert(arm.portraits);assert.equal(arm.hashMatches,33);
  assert.equal(arm.firstByteMismatch,null);assert.equal(arm.firstRngMismatch,null);
  assert(Object.values(arm.misses).every(n=>n===0));
  for(const q of [25,32])assert.equal(arm["q"+q].sha,data.rows[1].direct[q].browser.sha256);
 }
});
