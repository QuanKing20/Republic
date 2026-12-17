"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {root,hash}=require("../ch20-lib.cjs"),gate=require("./gate.cjs");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const m=require("./math.cjs"),{inventory}=require("./adapter.cjs");
const data=require("../../../docs/ch32/careers.json");
const jobs=[["PA","D","cautious",520219,32],["AZ","R","chaos",660239,32],["WI","D","grassroots",739391,64],
 ["CO","R","cautious",818341,32],["GA","D","chaos",928621,32]];
const baseline=require("../../../docs/ch28/careers.json");
function row(r,q){
 assert.equal(r.q,q,"wrong quarter");
 assert.match(r.sha256,/^[a-f0-9]{64}$/);
 assert(Number.isSafeInteger(r.utf8)&&r.utf8>0);
 assert.equal(r.rng.length,2);
 assert(r.rng.every(Number.isSafeInteger));
 assert(Array.isArray(r.elections)&&Number.isInteger(r.off));
 assert([r.step,r.serialize].every(t=>Number.isFinite(t)&&t>=0));
}
function pair(a,b,claim){
 assert.equal(a.sha256,b.sha256,"digest mismatch");assert.equal(a.utf8,b.utf8,"length mismatch");
 assert.deepEqual(a.rng,b.rng,"stream mismatch");
 assert.equal(a.off,b.off,"office mismatch");assert.deepEqual(a.change,b.change,"transition mismatch");
 assert.deepEqual(a.elections,b.elections,"observer mismatch");
 assert(claim.bytes===true&&claim.rng===true&&claim.outcomes===true,"missing equality");
}
function check(d){
 assert.equal(d.base,"5b7e875f791320e5613962651e657c2639ab53d7");
 assert.equal(d.driver,hash(read("docs/ch28/run.cjs")),"driver changed");
 assert.equal(d.rules,hash(read("tools/qa/ch23/rules.cjs")),"rules changed");
 assert.equal(d.adapter.sha256,baseline.adapter.sha256,"game transforms changed");
 assert.deepEqual(d.contract,inventory(read),"experiment changed");
 assert.equal(d.rows.length,jobs.length,"dropped job");
 for(const [i,r] of d.rows.entries()){
  const {st,pt,strategy,sd,q}=r.job;
  assert.deepEqual([st,pt,strategy,sd,q],jobs[i],"wrong cohort");
  assert(r.job.parity===true&&r.pass===true&&!r.error&&!r.firstMismatch,"incomplete career");
  assert.equal(r.direct.length,q+1,"incomplete career");
  for(const [n,x] of r.direct.entries()){
   row(x.node,n);row(x.browser,n);pair(x.node,x.browser,x);
   const prior=n?r.direct[n-1].node.off:x.node.off;
   assert.deepEqual(x.node.change,prior===x.node.off?null:{from:prior,to:x.node.off},"invalid transition");
  }
  for(const [key,src,dst] of [["browserToNode","browser","node"],["nodeToBrowser","node","browser"]]){
   assert.equal(r[key].length,4,"missing transfer");
   for(const [j,x] of r[key].entries()){
    row(x,16+j);
    if(!j)assert(Number.isFinite(x.loadMs)&&x.loadMs>=0);
    pair(r.direct[16+j][src],x,x.vsSource);
    pair(r.direct[16+j][dst],x,x.vsLocal);
   }
  }
 }
}
test("five complete cross-host careers and both Q16–19 directions",()=>check(data));
test("adverse controls reject for the intended reason",()=>{
 for(const [change,reason] of [
  [d=>d.rows.pop(),/dropped job/],[d=>d.rows.reverse(),/wrong cohort/],
  [d=>d.rows[0].direct.pop(),/incomplete career/],[d=>d.rows[3].nodeToBrowser.splice(1,1),/missing transfer/],
  [d=>d.rows[4].browserToNode[0].sha256="0".repeat(64),/digest mismatch/],
  [d=>d.rows[2].direct[29].browser.utf8++,/length mismatch/],
  [d=>d.rows[1].direct[25].node.rng[0]++,/stream mismatch/],
  [d=>d.rows[1].nodeToBrowser[1].elections.push(d.rows[1].direct[15].node.elections[0]),/observer mismatch/],
  [d=>d.rows[0].direct[0].bytes=false,/missing equality/],
  [d=>d.contract.catalog="0".repeat(64),/experiment changed/]
 ]){
  const d=structuredClone(data);change(d);assert.throws(()=>check(d),reason);
 }
});
test("historical Arizona counterexample and natural transition cursor",()=>{
 const az=baseline.rows[1];
 assert(!az.direct[0].bytes&&!az.direct[25].rng);
 assert.equal(az.browserToNode[1].elections[0].yr,2030);
 for(const direction of ["browserToNode","nodeToBrowser"])assert.deepEqual(data.rows[1][direction][1].elections,[]);
 assert.equal(data.rows[1].direct[15].node.elections[0].yr,2030);
 assert.deepEqual(data.rows[2].direct[15].node.change,{from:-1,to:0});
});
test("reject changed catalog or unreviewed math site",()=>{
 assert.throws(()=>inventory(f=>read(f)+(f.endsWith("/index.js")?" ":"")),/portrait catalog mismatch/);
 assert.throws(()=>inventory(f=>read(f)+(f==="src/econ.js"?"Math.exp(2)":"")),/unreviewed Math inventory/);
});
test("signed zero, boundaries and no native math fallback",()=>{
 for(const f of ["sin","tanh","sqrt"])assert(Object.is(m[f](-0),-0));
 assert.equal(m.exp(-Infinity),0);assert.equal(m.log(0),-Infinity);
 assert.equal(m.sqrt(Number.MIN_VALUE),2**-537);
 assert.equal(m.log10(100),2);
 assert.equal(m.cos(0),1);
 assert.throws(()=>m.sin(2**61),/trig range/);
 assert.throws(()=>m.tanh(NaN),/numeric input/);
 assert.throws(()=>m.log(-1),/negative log/);
 const ctx=require("node:vm").createContext({});
 const run=code=>require("node:vm").runInContext(code,ctx);
 for(const k of Object.keys(m))run('Math.'+k+'=()=>{throw Error("native")}');
 run(read("tools/qa/ch32/math.cjs"));
 for(const k of Object.keys(m))assert.equal(run("Math."+k+"(0.45)"),m[k](.45));
});
test("independent high precision corpus",()=>{
 const ref=require("../../../docs/ch32/reference.json");
 assert.deepEqual(ref.digits,[100,160]);assert.equal(ref.pairs,3716);
 for(const k of Object.keys(m)){
  assert(ref.stats[k].n>=500);
  assert.equal(ref.stats[k].aboveHalf,0);
  assert(ref.stats[k].worst[0]<=.5);
  assert.equal(m[k](ref.stats[k].worst[1]),ref.stats[k].worst[2]);
 }
});
test("immutable LF and CRLF gate checks reject mixed endings, edits and forged pins",()=>{
 const meta=require("../../../docs/ch23/results.json").meta.gate;
 const text=read(meta.path).replaceAll("\r\n","\n");
 assert.equal(gate.verify(text,meta),"LF");
 assert.equal(gate.verify(text.replaceAll("\n","\r\n"),meta),"CRLF");
 for(const bad of [text+" ",text.replace("\n","\r\n")])assert.throws(()=>gate.verify(bad,meta),/unrecognized checkout/);
 assert.throws(()=>gate.verify(text,{...meta,raw:meta.lf}),/wrong Windows receipt/);
 assert.throws(()=>gate.verify(text,{...meta,lf:meta.raw}),/wrong canonical digest/);
 const r=gate.audit();
 assert(r.positive);assert.equal(r.mutationSites.length,45);
});
test("paired PA profile retains every checkpoint and call count",()=>{
 const p=require("../../../docs/ch32/profile.json");
 assert.equal(p.sd,jobs[0][3]);
 assert.deepEqual(p.arms.map(a=>[a.limit,a.matched]),[[0,33],[4096,33]]);
 for(const [k,s] of Object.entries(p.arms[0].stats)){
  assert.equal(s.hits,0);
  const other=p.arms[1].stats[k];
  assert.equal(s.calls,other.calls);
  assert(other.hits>=0&&other.hits<=s.calls);
 }
});
