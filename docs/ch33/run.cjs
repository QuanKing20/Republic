"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const {hash,root}=require("../../tools/qa/ch20-lib.cjs");
const install=require("./cache.cjs"),ref=require("../ch32/careers.json");
const base="f3aa0c1a3298bbd8ee1582f93106906527fd375b";
const receipt=()=>Object.fromEntries(["run.cjs","cache.cjs","../ch32/careers.json","../ch28/run.cjs"].map(f=>[f,hash(fs.readFileSync(path.join(__dirname,f)))]));
function fingerprint(r){
 return [r.q,r.utf8,r.sha256,...r.rng,r.off,r.change,r.elections];
}
function compare(r,expected,bytes){
 const actual=Buffer.from(r.text);
 assert(actual.equals(bytes),"save bytes");
 const fields=fingerprint({...r,sha256:hash(actual),utf8:actual.length});
 assert.deepEqual(fields,fingerprint(expected),"CH32 state or observer");
 return fields;
}
function peak(pid){
 return Number(fs.readFileSync('/proc/'+pid+'/status','utf8').match(/VmHWM:\s+(\d+) kB/)[1])*1024;
}
async function trial(i,arm,dir){
 process.argv.push("--ch32");
 const adapter=require("../../tools/qa/ch32/adapter.cjs"),load=adapter.loadVM;
 const driver=require("../ch28/run.cjs"),job=driver.jobs[i],gold=ref.rows[i];
 const limit=arm==="B"?4096:0;
 let stats,browser;
 try{
  driver.verify();
  assert.deepEqual(job,gold.job);
  assert.deepEqual(adapter.inventory(f=>fs.readFileSync(path.join(root,f),"utf8")),ref.contract);
  assert.equal(receipt()["../ch28/run.cjs"],ref.driver);
  adapter.loadVM=fn=>{
   const g=load(fn);
   stats=install(g.ctx.Math,limit);
   return g;
  };
  adapter.script+="\nwindow.ch33Stats=("+install.toString()+")(Math,"+limit+");";
  const transfers={};
  async function measure(host,input,run,page){
   const session=page&&await page.context().newCDPSession(page);
   const samples=[],trace=[];
   let heap=0,rss=0;
   for(let q=input?16:0;q<=(input?19:job.q);q++){
    const r=await run(q,q>(input?16:0));
    const used=page?(await session.send("Runtime.getHeapUsage")).usedSize:process.memoryUsage().heapUsed;
    heap=Math.max(heap,used);
    const file=path.join(dir,String(q));
    if(!input&&host==="node"&&arm===order(i)[0]&&!fs.existsSync(file))
     fs.writeFileSync(file,r.text,{flag:"wx",mode:0o600});
    trace.push(compare(r,gold.direct[q][host],fs.readFileSync(file)));
    if(input){
     const other=host==="node"?"browserToNode":"nodeToBrowser";
     assert.deepEqual(trace.at(-1),fingerprint(gold[other][q-16]),"CH32 transfer");
    }else if(q===16)transfers[host]=r.text;
    if(q>(input?16:0))samples.push([+r.step.toFixed(3),+r.serialize.toFixed(3)]);
   }
   if(page){
    const cdp=await browser.newBrowserCDPSession();
    const list=(await cdp.send("SystemInfo.getProcessInfo")).processInfo.filter(x=>x.type==="renderer");
    assert.equal(list.length,1,"ambiguous renderer");
    rss=peak(list[0].id);
    await cdp.detach();
   }else rss=peak(process.pid);
   return {samples,heap,rss,count:trace.length,trace:hash(JSON.stringify(trace)),
    stats:page?await page.evaluate(()=>window.ch33Stats):stats};
  }
  const node=await measure("node",null,driver.node(job,null));
  driver.prepare();
  browser=await require("playwright").chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
  async function web(input){
   let result;
   await driver.web(browser,job,input,async(run,p)=>{result=await measure("browser",input,run,p)});
   return result;
  }
  const chrome=await web(null);
  const toBrowser=await web(transfers.node);
  const toNode=await measure("node",transfers.browser,driver.node(job,transfers.browser));
  return {i,arm,seed:job.sd,node,chrome,toBrowser,toNode,version:browser.version(),runtime:process.version};
 }finally{
  if(browser)await browser.close();
  fs.rmSync(driver.tmp,{recursive:true,force:true});
 }
}
const order=i=>i%2?"BAAB":"ABBA";
function batch(out,i){
 const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"ch33-"));
 try{
  const identity=receipt();
  assert.equal(identity["../ch32/careers.json"],"2349df59951eead89eacc6aa70b50843a665f2152199d06ae0a051d89f7913a9");
  for(const [j,arm] of [...order(i)].entries()){
   const file=path.join(out,i+"-"+j+".json");
   const row=JSON.parse(execFileSync(process.execPath,[__filename,"trial",i,arm,dir],{encoding:"utf8",timeout:300000}));
   assert.deepEqual(receipt(),identity);
   fs.writeFileSync(file,JSON.stringify({base,identity,j,...row})+"\n",{flag:"wx"});
   console.log(new Date().toISOString(),i,j,arm);
  }
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
if(require.main===module){
 const [mode,...args]=process.argv.slice(2);
 if(mode==="trial")trial(+args[0],args[1],args[2]).then(r=>console.log(JSON.stringify(r)));
 else{
  assert.equal(mode,"bench");
  const out=args.shift();
  fs.mkdirSync(out,{recursive:true});
  for(const i of args.length?args.map(Number):[0,1,2,3,4])batch(out,i);
 }
}
module.exports={receipt,base,order,compare,fingerprint};
