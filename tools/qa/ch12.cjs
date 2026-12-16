"use strict";
// Standalone process. Reuse the frozen runner and instrument only this VM.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../..");
const hash=s=>require("node:crypto").createHash("sha256").update(s).digest("hex");
const gate=fs.readFileSync(path.join(root,"tests/career-holdout.test.js"),"utf8");
const jobs=[...gate.matchAll(/\{ strategy: "(\w+)", st: "(\w+)", pt: "(\w+)", sd: (\d+), q: 64 \}/g)]
 .map(([,strategy,st,pt,sd])=>({strategy,st,pt,sd:+sd,q:64}));
assert.deepEqual(jobs.map(j=>j.sd),[301,302,303,304,305]);
const [mode,dir,offset="0",target="31"]=process.argv.slice(2);
assert(mode!=="trace"||[15,31].includes(+target));
assert(["0","12000","22000"].includes(offset));
fs.mkdirSync(dir,{recursive:true});
const write=(name,data)=>fs.writeFileSync(path.join(dir,name),typeof data==="string"?data:JSON.stringify(data,null,1)+"\n",{flag:"wx"});
const header={node:process.version,v8:process.versions.v8,arch:process.arch,platform:process.platform,flags:process.execArgv,gate:hash(gate),probe:Math.pow(1.07,3)};
const vm=require("node:vm"),evaluate=vm.runInContext;
const method=process.env.CH12_METHOD||"native";
assert(["native","audit","keys","binary","plain","identity","count"].includes(method));
const comparisons=[];
if(["identity","count"].includes(method))assert(mode==="trace"&&offset==="0"&&+target===31);
const needle="X.jr.slice().sort((a,b)=>(b.skep*rnd())-(a.skep*rnd()))[0]";
function choose(xs,draw,q,state){
 const event={q,state,roster:xs.map(x=>[x.id,x.skep]),pairs:[]};
 function compare(a,b){
  const r1=draw(),r2=draw(),delta=b.skep*r1-a.skep*r2;
  event.pairs.push([a.id,b.id,r1,r2,delta]);
  return delta;
 }
 const a=xs.slice();
 const isolate=method==="identity"||method==="count";
 const order=isolate?(q===15&&method==="count"?"binary":"plain"):method;
 if(method==="audit")a.sort(compare);
 if(method==="keys"){
  const scores=a.map(x=>x.skep*draw());
  return a[scores.indexOf(Math.max(...scores))];
 }
 if(order==="binary"||order==="plain"){
  let n=1;
  if(order==="binary"&&a.length>1){
   const desc=compare(a[1],a[0])<0;
   for(n=2;n<a.length&&(compare(a[n],a[n-1])<0)===desc;n++){}
   if(desc)a.splice(0,n,...a.slice(0,n).reverse());
  }
  for(let i=n;i<a.length;i++){
   const x=a[i];let l=0,r=i;
   while(l<r){const m=(l+r)>>1;if(compare(x,a[m])<0)r=m;else l=m+1}
   a.splice(i,1);a.splice(l,0,x);
  }
 }
 if(isolate&&q===15){
  assert.equal(state,-125957658);
  assert.equal(a[0].id,method==="count"?"J4":"J3");
  const override=method==="count"?"J3":"J4";
  comparisons.push({...event,order:a.map(x=>x.id),override});
  return a.find(j=>j.id===override);
 }
 comparisons.push({...event,order:a.map(x=>x.id)});
 return a[0];
}
if(method!=="native")vm.runInContext=function(code,ctx,options){
 if(options?.filename==="story.js"){
  assert.equal(code.split(needle).length,2);
  ctx.ch12Choose=choose;
  code=code.replace(needle,"ch12Choose(X.jr,rnd,q,R)");
 }
 return evaluate(code,ctx,options);
};
header.method=method;
const harness=require("../../tests/harness"),load=harness.load;
let tick=0,trace=[],calls=[],last;
harness.load=function(...args){
 const g=last=load(...args);
 if(mode==="trace"){
  g.ctx.record=(r,stack)=>calls.push([r,...stack.split("\n").slice(2,7).map(s=>s.trim())]);
  g.run("var originalRand=rnd, recording=false; rnd=function traced(){if(recording)record(R,new Error().stack);return originalRand()}");
  const run=g.run;
  g.run=function(code,...rest){
   const x=run(code,...rest);
   if(code==="newGame(__qaData)")mark(g,0);
   return x;
  };
 }
 return g;
};
function mark(g,q){
 const save=g.run("saveText()");
 trace.push({q,R:g.run("R"),hash:hash(save)});
 if([0,1,2,30,+target-1,+target].includes(q))write("q"+q+".json",save);
}
const {Bot}=require("./play/bot"),{one}=require("../career-bench");
const original=Bot.prototype.tick;
Bot.prototype.tick=function(){
 tick++;
 if(mode==="trace"&&tick===+target)this.g.run("recording=true");
 original.call(this);
 if(mode==="trace"){
  mark(this.g,tick);
  if(tick===+target)this.g.run("recording=false");
 }
};
assert(["trace","panel"].includes(mode));
for(const j of mode==="trace"?jobs.slice(0,1):jobs){
 tick=0;
 comparisons.length=0;
 const job={...j,sd:j.sd+(+offset),q:mode==="trace"?+target:64};
 const start=performance.now(),r=one(job),ms=Math.round(performance.now()-start);
 assert(!r.crashed&&!r.errors.length&&tick===job.q);
 const snap=r.snaps[tick],{held,won,lost,wonOffices,lostOffices,cash}=snap;
 const save=last.run("saveText()");
 write(job.sd+".json",{...header,job,ms,held,won,lost,wonOffices,lostOffices,cash,R:last.run("R"),save:hash(save)});
 if(mode==="trace"){write("sort.json",comparisons);write("trace.json",trace);write("calls.json",calls)}
}
