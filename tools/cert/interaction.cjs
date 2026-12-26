"use strict";
// Trusted pointer clicks and browser-reported Event Timing. Unlike two RAFs,
// duration includes input delay and ends at presentation (8 ms granularity).
const H=require("../../candidate-qa/ch151-save-helpers.cjs");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(process.argv[2]),out=process.argv[3];
async function run(){
 const app=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:49530});
 let profile;
 try{
  await app.listen();
  profile=await H.freshCtx("timing");
  const p=profile.ctx.pages()[0]||await profile.ctx.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(String(e)));
  p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await p.goto(app.origin+"/");await H.ready(p);
  const tabs=await p.evaluate(cfg=>{
   newGame(cfg);MN.on=0;G.intro=0;tab="Office";PRO=null;render();
   window.samples=[];
   new PerformanceObserver(list=>{
    for(const e of list.getEntries())if(e.name==="click")samples.push({
     time:e.startTime,ms:e.duration,handler:e.processingEnd-e.processingStart,
     inputDelay:e.processingStart-e.startTime,id:e.interactionId
    });
   }).observe({type:"event",durationThreshold:16});
   return TABS.map(([screen,,label])=>({screen,label}));
  },H.CFG);
  assert.equal(tabs.length,15);
  await H.settle(p);
  const rounds=[];
  for(let pass=0;pass<6;pass++){
   for(const {label,screen} of tabs.slice(1).concat(tabs[0])){
    const button=p.locator('nav .nv[aria-label="'+label+'"]');
    await button.click({timeout:5000});
    await H.settle(p);
    const s=await p.evaluate(()=>({screen:document.querySelector("main.view").dataset.screen,
     current:[...document.querySelectorAll("nav [aria-current=page]")].map(b=>b.ariaLabel),
     retained:TF_UI_STATS.railKept}));
    assert.deepEqual(s.current,[label]);assert.equal(s.screen,screen);
    await p.waitForTimeout(100);
   }
   rounds.push(await p.evaluate(()=>({n:samples.length,retained:TF_UI_STATS.railKept})));
  }
  await p.waitForTimeout(300);
  const all=await p.evaluate(()=>samples);
  const measured=all.slice(rounds[0].n);
  assert.ok(rounds.at(-1).retained>=75,"unexpected rail replacements");
  assert.ok(measured.length&&measured.length<=75&&measured.every(r=>r.handler>=0&&r.ms>0),"invalid event timings");
  assert.deepEqual(errors,[]);
  // Chrome suppresses events below 16 ms. Do not assign zero to missing samples.
  const p95=k=>measured.map(x=>x[k]).sort((a,b)=>a-b)[Math.ceil(.95*measured.length)-1];
  const summary={attempted:75,reported:measured.length,event95:p95("ms"),handler95:p95("handler"),
   ua:await p.evaluate(()=>navigator.userAgent),cpu:require("node:os").cpus()[0].model,inventory:app.receipt.hash};
  console.log(summary);
  fs.writeFileSync(out,JSON.stringify({summary,rounds,measured},null,2));
 }finally{
  app.server.close();app.server.closeAllConnections();
  if(profile){await profile.ctx.close();fs.rmSync(profile.dir,{recursive:true,force:true})}
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
