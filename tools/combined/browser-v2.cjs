"use strict";
const {chromium}=require("playwright"),path=require("node:path"),assert=require("node:assert/strict");
const {cases}=require("../../docs/tech-next/natural-walk.json");
const root=path.resolve(process.argv[2]),old=path.resolve(process.argv[3]),out=path.resolve(process.argv[4]);
const fs=require("node:fs");
fs.mkdirSync(out,{recursive:true});
async function sample(browser,game,trace,kind,w){
 const ctx=await browser.newContext({viewport:{width:w,height:900}}),p=await ctx.newPage(),errors=[],missing=[];
 ctx.on("weberror",e=>errors.push(e.error().message));p.on("response",r=>{if(r.status()>=400)missing.push(r.url())});
 p.setDefaultTimeout(12000);
 try {
  await p.goto(game.url);await p.waitForFunction(()=>SB.ready&&!SB.busy);
  for(const [action,key,value] of trace.wizard.actions){const l=p.locator(key);if(action==="click")await l.click();else if(action==="fill")await l.fill(value);else await l.selectOption(value)}
  await p.waitForFunction(()=>G&&!MN.on&&SB.ready&&!SB.pending&&!SB.busy);
  const data=await p.evaluate(async()=>{
   const main=()=>document.querySelector(".shell > .main"),nav=k=>document.querySelector('button.nv[onclick*="tab=\''+k+'\'"]').click(),frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   nav("People");await frame();main().scrollTop=220;const before=main().scrollTop;nav("Office");await frame();const after=main().scrollTop;
   const dt=[],fault=[];
   for(let i=0;i<5;i++)for(const k of ["People","Office"]){let t=performance.now();nav(k);await frame();dt.push(performance.now()-t)}
   const tabs=[...document.querySelectorAll("button.nv[onclick^='tab=']")].map(e=>e.getAttribute("onclick").match(/tab='([^']+)'/)[1]);
   for(const k of tabs){nav(k);await frame();const bad=[...document.images].filter(i=>i.complete&&!i.naturalWidth).length;if(bad||document.documentElement.scrollWidth>innerWidth)fault.push([k,bad,document.documentElement.scrollWidth])}
   return {before,after,medianMs:dt.sort((a,b)=>a-b)[5],tabs:tabs.length,fault};
  });
  for(const k of ["Office","Legislature","Justice"]){
    await p.locator('button.nv[onclick*="tab=\''+k+'\'"]').click();await p.waitForTimeout(150);
    await p.screenshot({path:path.join(out,[kind,trace.wizard.config.home,w,k].join("-")+".png")});
  }
  // Actual projection invocation for the exposed US House seat-map renderer.
  const projection=await p.evaluate(()=>{
   const M=members("USH"),bill=G.bills.find(b=>b.ch==="USH")||G.bills[0];
   if(!bill)return {members:M.length,ms:null};
   const t=performance.now();let markup="";for(let i=0;i<4;i++)markup=hemi("USH",{bill});
   return {members:M.length,ms:performance.now()-t,bytes:markup.length};
  });
  const result={kind,state:trace.wizard.config.home,width:w,...data,projection,errors,missing};console.log(JSON.stringify(result));
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(data.fault,[]);
  return result;
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
 const a=require(path.join(old,"START-FEDERALIS.cjs")).start(old,{testPort:47931});
 const b=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{testPort:47932,desktop:true});
 try{await a.listen();await b.listen();const r=[];
 for(const state of ["OH","CA"])for(const w of [1280,1440,1920]){
 const trace=cases.find(c=>c.wizard.config.home===state);
 r.push(await sample(browser,a,trace,"CH110",w),await sample(browser,b,trace,"combined",w));
 }
 fs.writeFileSync(path.join(out,"receipt.json"),JSON.stringify(r,null,2));
 }finally{await browser.close();a.server.close();b.server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
