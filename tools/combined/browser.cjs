"use strict";
// Compare real browser interactions in disposable profiles. No owner data.
const {chromium}=require("playwright"), path=require("node:path"), assert=require("node:assert/strict");
const base=path.resolve(__dirname,"../.."), out=path.resolve(process.argv[2]);
const {cases}=require("../../docs/tech-next/natural-walk.json");
async function sample(browser,root,port,trace) {
 const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{testPort:port,desktop:true});
 await game.listen();
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 try {
  const p=await ctx.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.goto(game.origin+"/");
  await p.waitForFunction(()=>SB.ready&&!SB.busy);
  const readyMs=await p.evaluate(()=>performance.now());
  for(const [action,key,value] of trace.wizard.actions){
   const l=p.locator(key);
   if(action==="click") await l.click();
   else if(action==="fill") await l.fill(value);
   else if(action==="select") await l.selectOption(value);
   else throw Error(action);
  }
  await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
  const metrics=await p.evaluate(async()=>{
   const main=()=>document.querySelector(".shell > .main");
   const nav=key=>document.querySelector('button.nv[onclick*="tab=\''+key+'\'"]').click();
   const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   nav("People");await frame();
   main().scrollTop=220;
   const before=main().scrollTop;
   nav("Office");await frame();
   const after=main().scrollTop;
   const elapsed=[],wide=[];
   for(let i=0;i<5;i++) for(const key of ["People","Office"]){
    const t=performance.now();nav(key);await frame();
    elapsed.push(performance.now()-t);
    if(document.documentElement.scrollWidth>innerWidth)wide.push(key);
   }
   return {before,after,medianMs:elapsed.sort((a,b)=>a-b)[5],heapMB:performance.memory?.usedJSHeapSize/1048576,wide};
  });
  console.log({port,state:trace.wizard.config.home,readyMs,...metrics,errors});
  assert.deepEqual(errors,[]);
  assert.ok(metrics.before>0);
  assert.deepEqual(metrics.wide,[]);
  if(root===out)assert.equal(metrics.after,0);
 } finally {await ctx.close();await new Promise(resolve=>game.server.close(resolve))}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
 try{
  for(const st of ["OH","CA"]){
   const trace=cases.find(c=>c.wizard.config.home===st);
   await sample(browser,base,47890,trace);
   await sample(browser,out,47891,trace);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
