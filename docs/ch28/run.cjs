"use strict";
// QA only. Run from a trusted checkout with an external temporary output directory.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url"),{execFileSync}=require("node:child_process");
const {chromium}=require("playwright"), {hash,root,diffSaveText}=require("../../tools/qa/ch20-lib.cjs");
const adapter=require("../../tools/qa/ch23/adapter.cjs"),harness=require("../../tests/harness");
const parity=process.argv.includes("--ch32")?require("../../tools/qa/ch32/adapter.cjs"):null;
const base=parity?"5b7e875f791320e5613962651e657c2639ab53d7":"470e1b9d7a750372121e936b2ffa46a0167bdaea";
const jobs=[["PA","D","cautious",520219,32],["AZ","R","chaos",660239,32],["WI","D","grassroots",739391,64]]
 .map(([st,pt,strategy,sd,q])=>({st,pt,strategy,sd,q}));
if(parity){
 for(const j of jobs)j.parity=true;
 jobs.push({st:"CO",pt:"R",strategy:"cautious",sd:818341,q:32,parity:true},
  {st:"GA",pt:"D",strategy:"chaos",sd:928621,q:32,parity:true});
}
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const git=(...a)=>execFileSync("git",a,{cwd:root,encoding:"utf8"}).trim();
const verify=()=>assert.equal(git("diff","--name-only",base,"--","src","assets","index.html","tests","tools",":(exclude)tools/qa/ch32/**"),"");
const out=path.resolve(process.argv[2]||"."),tmp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"ch28-"));
const write=(f,v)=>fs.writeFileSync(path.join(out,f),JSON.stringify(v,null,1)+"\n",{flag:"wx"});
const ms=t=>+(performance.now()-t).toFixed(3);
const result={base,driver:hash(fs.readFileSync(__filename)),node:process.version,v8:process.versions.v8,platform:process.platform,arch:process.arch,
 playwright:require("playwright/package.json").version,rules:hash(read("tools/qa/ch23/rules.cjs")),rows:[]};

if(parity)result.contract=parity.inventory(read);

// Collect the exact transformed sources downstream of CH23 inventory assertions.
function prepare(){
 const original=vm.runInContext, scripts=new Map();
 try{
  vm.runInContext=function(code,ctx,opt){
   if(opt?.filename)scripts.set(opt.filename,code);
   return original(code,ctx,opt);
  };
  adapter.create("portable",jobs[0].sd,load);
 }finally{vm.runInContext=original}
 for(const f of ["index.html","src","assets"])fs.cpSync(path.join(root,f),path.join(tmp,f),{recursive:true});
 const changed=[];
 for(const [name,code] of scripts){
  if(code!==read("src/"+name)){
   changed.push(name);
   assert(read("index.html").includes('src="src/'+name+'"'));
   fs.writeFileSync(path.join(tmp,"src",name),code);
  }
 }
 assert.equal(changed.length,14);
 result.adapter={changed,sha256:hash(JSON.stringify([...scripts]))};
}
// The three registered strategies depend only on game state, config and absolute quarter.
// Use the existing natural Bot and funnel on both hosts. Skip rendering after newGame as Bot does.
function player(job,Bot,strategies,input){
 const s=strategies[job.strategy];
 if(s.controlled||s.setup||s.age)throw Error("unexpected strategy");
 const bot=new Bot({st:job.st,pt:job.pt,sd:job.sd,start:s.start,se:s.se||"comp"});
 const check=()=>{if(bot.dead||bot.crashed||bot.errors.length)throw Error(JSON.stringify(bot.errors.map(e=>e.actual)))};
 check();
 let loadMs=null;
 if(input!==null){
  const t=performance.now();
  if(!bot.g.run("loadText(__qaData)",input))throw Error("load refused");
  loadMs=performance.now()-t;
  // Resume only the observer cursor. Never mutate a game or infer a win from entry.
  if(job.parity)bot.lastEn=bot.g.run("G.en && {yr:G.en.yr,k:G.en.k}");

 }
 let previous=job.parity?bot.state().off:null;
 return (q,advance)=>{
  const t=performance.now();
  if(advance){s.quarter(bot,q-1);bot.tick();check()}
  const step=performance.now()-t;
  if(bot.q!==q)throw Error("quarter mismatch "+bot.q+" vs "+q);
  const start=performance.now(),text=bot.g.run("saveText()"),serialize=performance.now()-start;
  const rng=bot.g.run("[R,G.sx.r]");
  if(!rng.every(Number.isFinite))throw Error("missing stream");
  const off=bot.state().off;
  const change=job.parity&&previous!==off?{from:previous,to:off}:null;
  previous=off;
  return {q,text,rng,step,serialize,loadMs:advance?null:loadMs,
    elections:bot.m.elections.filter(e=>e.q===q),off,...(job.parity?{change}:{})};
 };
}
const load=harness.load;
let seed;
harness.load=()=>adapter.create("portable",seed,parity?()=>parity.loadVM(load):load);
const {Bot}=require("../../tools/qa/play/bot"),{STRATEGIES}=require("../../tools/qa/play/strategies");
function node(job,input){
 seed=job.sd;return player(job,Bot,STRATEGIES,input);
}
// Browser-only module glue for the unchanged scripted player. No report or save is interpreted as code.
function bundle(){
 const wrap=file=>'((module)=>{'+read(file)+'\n;return module.exports})({exports:{}})';
 return `(()=>{
 const modules=Object.create(null);
 const require=id=>{if(!modules[id])throw Error("unexpected QA dependency "+id);return modules[id]};
 modules["../../../tests/harness.js"]={load:()=>({run(code,data){
  if(arguments.length===1)return window.eval(code);
  if(Object.hasOwn(window,"__qaData"))throw Error("nested data");
  window.__qaData=JSON.parse(JSON.stringify(data));
  try{return window.eval(code)}finally{delete window.__qaData}
 }})};
 modules["../diag"]={Collector:${require("../../tools/qa/diag").Collector.toString()}};
 modules["../lab/funnel"]=${wrap("tools/qa/lab/funnel.js")};
 const {Bot}=${wrap("tools/qa/play/bot.js")};
 const {STRATEGIES}=${wrap("tools/qa/play/strategies.js")};
 window.ch28Start=(job,input)=>{window.ch28Step=(${player.toString()})(job,Bot,STRATEGIES,input)};
 })();`;
}
async function web(browser,job,input,fn,init){
 const ctx=await browser.newContext({offline:true,serviceWorkers:"block",viewport:{width:1440,height:900}});
 const errors=[];
 try{
  const p=await ctx.newPage();
  if(init)await p.addInitScript(init);
  p.on("pageerror",e=>errors.push(e.message));
  p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push("external request")});
  await p.addInitScript({content:(parity?parity.script+"\n":"")+read("tools/qa/ch23/rules.cjs")+
    "\nwindow.labPower=RepublicPortableRules.power;window.labChoices=RepublicPortableRules.choice('portable',"+job.sd+");"});
  await p.goto(pathToFileURL(path.join(tmp,"index.html")).href);
  if(parity)assert(await p.evaluate(()=>PFL===PLIB&&PFL.length>0&&typeof labPower==="function"));
  await p.addScriptTag({content:bundle()});
  await p.evaluate(([j,s])=>window.ch28Start(j,s),[job,input]);
  await fn((q,a)=>p.evaluate(([n,b])=>window.ch28Step(n,b),[q,a]),p);
  assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
function record(r){
 const {text,...rest}=r;
 return {...rest,utf8:Buffer.byteLength(text),sha256:hash(text)};
}
function compare(a,b){
 const aa=Buffer.from(a.text),bb=Buffer.from(b.text);
 const same=aa.equals(bb);
 const details={bytes:same,rng:JSON.stringify(a.rng)===JSON.stringify(b.rng),
  outcomes:a.off===b.off&&JSON.stringify(a.change)===JSON.stringify(b.change)&&JSON.stringify(a.elections)===JSON.stringify(b.elections)};
 if(!same){
  let i=0;while(i<aa.length&&aa[i]===bb[i])i++;
  details.offset=i;details.first=diffSaveText(a.text,b.text).first.slice(0,2);
 }
 return details;
}
function equal(c){return c.bytes&&c.rng&&c.outcomes}
async function career(browser,job,row){
 const n=node(job,null), keep=[];
 await web(browser,job,null,async b=>{
  for(let q=0;q<=job.q;q++){
   const left=n(q,q>0),right=await b(q,q>0);
   if(q>=16&&q<=19)keep.push([left,right]);
   const c=compare(left,right);
   row.direct.push({node:record(left),browser:record(right),...c});
   if(!equal(c)&&!row.firstMismatch){row.firstMismatch={q,...c};console.error("first",job.sd,q,c)}
  }
 });
 // The imported state is always sourced from the other runtime.
 async function resume(run,origin){
  const rows=[];
  for(let j=0;j<keep.length;j++){
   const r=await run(16+j,j>0);
   rows.push({...record(r),vsSource:compare(keep[j][origin],r),vsLocal:compare(keep[j][1-origin],r)});
  }
  return rows;
 }
 row.browserToNode=await resume(node(job,keep[0][1].text),1);
 await web(browser,job,keep[0][0].text,async b=>{row.nodeToBrowser=await resume(b,0)});
 row.pass=!row.firstMismatch&&row.direct.length===job.q+1&&[row.browserToNode,row.nodeToBrowser].every(a=>a.length===4&&a.every(x=>equal(x.vsSource)&&equal(x.vsLocal)));
}
if(require.main!==module)module.exports={verify,prepare,web,node,tmp,jobs};
else (async()=>{
 verify();fs.mkdirSync(out);prepare();
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
 try{
  result.browser=browser.version();
  for(const job of jobs){
   const row={job,direct:[]},start=performance.now();
   try{await career(browser,job,row)}catch(e){row.error=e.message.slice(0,500);row.pass=false;console.error(row.error)}
   row.wallMs=ms(start);result.rows.push(row);write(job.st+".json",row);
   console.log(job.sd,row.direct.length,row.pass,row.wallMs);
  }
  verify();write("result.json",result);
  if(!result.rows.every(r=>r.pass))process.exitCode=1;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(tmp,{recursive:true,force:true}));
