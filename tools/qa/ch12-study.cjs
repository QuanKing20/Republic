"use strict";
// Explicit offline study. No production import path or automatic acceptance.
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const assert=require("node:assert/strict"),root=path.resolve(__dirname,"../..");
const base="b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461";
const versions={22:"v22.24.0",26:"v26.14.0",old:"v26.14.0"};
const gate="tests/career-holdout.test.js",legacy="--no-use-std-math-pow";
const arms={p22:[22],p26:[26],pold:["old"],pboth:["old","binary"],preverse:[22,"plain"],k22:[22,"keys"],k26:[26,"keys"]};
const hash=b=>require("node:crypto").createHash("sha256").update(b).digest("hex");
const offsets=[0,12000,22000];
function run(dir,node22,node26,full){
 fs.mkdirSync(dir);
 const f=k=>path.join(dir,k);
 const bin={22:node22,26:node26,old:node26};
 function invoke(v,args,method="native",expected=0){
  const r=cp.spawnSync(bin[v],[...(v==="old"?[legacy]:[]),...args],{encoding:"utf8",cwd:root,
   timeout:600000,maxBuffer:8<<20,env:{...process.env,NODE_OPTIONS:"",CH12_METHOD:method}});
  if(r.error)throw r.error;
  assert.equal(r.status,expected,(r.stderr+r.stdout).slice(0,1200));
  return r.stdout;
 }
 const script="tools/qa/ch12.cjs";
 for(const v of [22,26]){
  assert.equal(invoke(v,["-v"]).trim(),versions[v]);
  invoke(v,["tools/qa/ch12-origin.cjs",f("o"+v+".json")]);
 }
 for(const i of [1,2606,2608])invoke(26,["tools/qa/ch12-origin.cjs",f("check"+i+".json"),f("o22.json"),String(i)]);
 for(const v of [22,26,"old"]){
  console.error("collecting OH301",v);
  invoke(v,[script,"trace",f("t"+v)]);
  invoke(v,[script,"trace",f("a"+v),"0","15"],"audit");
  if(v!=="old")invoke(v,["-r","./tools/qa/ch12-race.cjs",script,"trace",f("r"+v)]);
 }
 for(const method of ["count","identity"])invoke("old",[script,"trace",f(method)],method);
 for(const v of [22,26]){
  const saves=["a22/q14","a26/q14","t22/q30","t26/q30"].map(k=>f(k+".json"));
  fs.writeFileSync(f("res"+v+".json"),invoke(v,["tools/qa/ch12-resume.cjs",...saves]));
 }
 if(!full)return;
 for(const v of [22,26]){
  const log=invoke(v,["--test",gate],undefined,v===22?1:0);
  fs.writeFileSync(f("gate"+v),log);
 }
 for(const [arm,[v,method]] of Object.entries(arms)){
  for(const o of arm==="preverse"?[0]:offsets){
   console.error("collecting Q64",arm,o);
   invoke(v,[script,"panel",f(arm),String(o)],method);
  }
 }
}
function analyze(dir,full){
 const read=k=>JSON.parse(fs.readFileSync(path.join(dir,k+".json")));
 const digest=hash(fs.readFileSync(path.join(root,gate)));
 const result={base,gate:digest};
 const x=read("o22"),y=read("o26");
 const differences=x.powers.map((p,i)=>p[3]===y.powers[i][3]?null:i).filter(i=>i!==null);
 assert.equal(differences[0],1);
 assert.notEqual(x.sha,y.sha);
 result.init={powers:x.powers.length,unequalResults:differences.length,saves:[x.sha,y.sha],ledger:[x.VT,y.VT],
  swaps:[1,2606,2608].map(i=>{
   const after=read("check"+i).sha;
   assert.equal(after,i===2608?x.sha:y.sha);
   return {i,source:x.powers[i],other:y.powers[i],after};
  })};
 const traces={},decisions={},races={};
 for(const v of [22,26,"old"]){
  const t=traces[v]=read("t"+v+"/trace"),a=read("a"+v+"/trace");
  assert.equal(t.length,32);assert.equal(a.length,16);
  assert.deepEqual(a,t.slice(0,16));
  assert.equal(t[0].hash,v===26?y.sha:x.sha);
  const events=read("a"+v+"/sort");
  assert.equal(events.length,1);
  const g=read("a"+v+"/q15").G;
  const press=g.sx.st.find(s=>s.k==="int");
  assert.equal(events[0].order[0],press.d.j);
  decisions[v]={...events[0],storyR:g.sx.r,title:press.t};
  if(v==="old")continue;
  assert.deepEqual(t,read("r"+v+"/trace"));
  const calls=read("t"+v+"/calls"),at=calls.findIndex(z=>z[0]===-1757600245);
  assert(at>0);
  const pool=read("r"+v+"/race").find(z=>z.R===calls[at][0]);
  const m=read("t"+v+"/q30").G.pool[50146];
  races[v]={pool,prior:{name:m.nm,lv:m.lv,out:m.out||null},calls:calls.slice(at-1,at+2)};
 }
 assert.deepEqual(decisions.old,decisions[26]);
 assert.equal(decisions[22].state,decisions[26].state);
 assert.deepEqual(decisions[22].roster,decisions[26].roster);
 assert.equal(traces[22].findIndex((x,i)=>x.hash!==traces.old[i].hash),15);
 assert.equal(traces[22].findIndex((x,i)=>x.R!==traces[26][i].R),31);
 assert.deepEqual(races[22].pool.ids,[50146]);assert.deepEqual(races[26].pool.ids,[]);
 result.oh={traces,decisions,races,controls:{}};
 for(const method of ["identity","count"]){
  const events=read(method+"/sort"),before=read(method+"/q30").G;
  result.oh.controls[method]={first:events[0].override,comparisons:events[0].pairs.length,
   storyQ30:before.sx.r,retirement:before.pool[50146].out||null,mainQ31:read(method+"/301").R};
 }
 result.resume=[22,26].map(v=>{
  const {out,node}=read("res"+v);assert.equal(node,versions[v]);assert.equal(out.length,4);
  return out.map(({branches,...r},i)=>{
   const expected=traces[i%2===0?22:26][i<2?14:30];
   assert.equal(r.input,expected.hash);assert.equal(r.restored,r.input);assert(r.packed);
   return {node,...r};
  });
 });
 if(!full)return result;
 const gateLogs=[22,26].map(v=>fs.readFileSync(path.join(dir,"gate"+v),"utf8"));
 assert.match(gateLogs[0],/1 of 5 hold one/);assert.match(gateLogs[0],/fail 1\b/);
 assert.match(gateLogs[1],/pass 4\b/);assert.match(gateLogs[1],/fail 0\b/);
 result.panels={};
 for(const [arm,[v,method="native"]] of Object.entries(arms)){
  const rows=[];
  for(const o of arm==="preverse"?[0]:offsets)for(let i=301;i<=305;i++){
   const {node,v8,arch,platform,flags,probe,method:actual,gate:g,job,...row}=read(arm+"/"+(o+i));
   assert.equal(g,digest);assert.equal(node,versions[v]);assert.equal(method,actual);
   assert.deepEqual(flags,v==="old"?[legacy]:[]);
   assert.equal(job.sd,i+o);assert.equal(job.q,64);
   if(arm!=="p22")assert.deepEqual(job,result.panels.p22.rows[rows.length].job);
   assert.match(row.save,/^[0-9a-f]{64}$/);
   rows.push({job,...row});
   result.panels[arm]={node,v8,arch,platform,flags,method,probe,rows};
  }
 }
 validate(result.panels);
 return result;
}
function validate(p){
 for(const arm of Object.keys(arms)){
  const rows=p[arm].rows;
  const [v,method="native"]=arms[arm];
  assert.equal(p[arm].method,method);assert.equal(p[arm].node,versions[v]);
  assert.deepEqual(p[arm].flags,v==="old"?[legacy]:[]);
  assert.equal(rows.length,arm==="preverse"?5:15);
  for(const [i,r] of rows.entries()){
   assert.equal(r.job.sd,301+i%5+offsets[Math.floor(i/5)]);
   assert([0,1].includes(r.held)&&r.ms>0&&r.won>=0&&r.lost>=0);
   if(arm==="pboth"||arm==="preverse")assert.equal(r.save,p[arm==="pboth"?"p22":"pold"].rows[i].save);
  }
 }
 assert.equal(p.p22.rows.slice(0,5).map(x=>x.held).join(""),"00001");
 assert.equal(p.p26.rows.slice(0,5).map(x=>x.held).join(""),"11011");
}
if(require.main===module){
 const [action,folder,a,b]=process.argv.slice(2);
 assert(["quick","full","read","read-quick"].includes(action),"quick|full NEW_DIR NODE22 NODE26 or read|read-quick EXISTING_DIR");
 const dir=path.resolve(folder),full=["full","read"].includes(action);
 cp.execFileSync("git",["diff","--exit-code",base,"--","src","tests","tools/career-bench.js","tools/qa/play","tools/qa/lab","tools/qa/diag.js"],{cwd:root});
 if(!action.startsWith("read"))run(dir,a,b,full);
 console.log(JSON.stringify(analyze(dir,full),null,1));
}
module.exports={analyze,validate};
