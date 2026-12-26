"use strict";
const H=require("../../candidate-qa/ch151-save-helpers.cjs");
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const root=path.resolve(process.argv[2]),out=process.argv[3],win=process.platform==="win32";
const state=H.packageState(root);
assert.ok(state.inventoryPinValid);
assert.deepEqual(state.staleInventoryEntries,[]);
async function main(){
 const server=cp.spawn(win?"cmd.exe":process.execPath,win?["/d","/c","START-REPUBLIC.cmd","--no-open"]:["tools/runtime-profile/desktop.cjs","--no-open"],{cwd:root,stdio:["ignore","pipe","pipe"]});
 let profile,log="";
 try{
  server.stdout.on("data",x=>log+=x);
  server.stderr.on("data",x=>log+=x);
  server.on("error",e=>log+=e.message);
  for(let i=0;i<300&&!log.includes("Snapshot "+state.inventoryPin)&&server.exitCode===null;i++)await H.sleep(100);
  assert.ok(log.includes("Snapshot "+state.inventoryPin),log);
  profile=await H.freshCtx("cert");
  const ctx=profile.ctx,errors=[];
  await ctx.route("**/*",r=>{
   const url=r.request().url();
   if(new URL(url).origin===H.ORIGIN)return r.continue();
   errors.push(url);return r.abort();
  });
  const p=ctx.pages()[0]||await ctx.newPage();
  p.on("pageerror",e=>errors.push(String(e)));
  p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
  await p.goto(H.ORIGIN+"/");await H.ready(p);
  // Preserve the browser's monotonic clock before the fixed-date save fixture.
  // Some Playwright versions otherwise advance performance.now only on frames.
  await p.evaluate(()=>{window.__certNow=performance.now.bind(performance)});
  await H.startCareer(p);
  const rows=await p.evaluate(async()=>{
   const now=window.__certNow,frame=()=>new Promise(requestAnimationFrame),samples=[];
   const labels=[...document.querySelectorAll("nav .nv[aria-label]")].map(e=>e.ariaLabel);
   if(labels.length<15||labels.length!==TABS.length||!TF_UI_ON)throw Error("missing tabs or retained renderer disabled");
   let scrolled=0;
   for(let pass=0;pass<6;pass++)for(const label of labels.slice(1).concat(labels[0])){

    const old=tab,main=document.querySelector(".shell > .main");
    if(pass===0){
     main.scrollTop=250;await frame();
     const y=main.scrollTop;
     if(y>1){
      scrolled++;
      render();await frame();await frame();
      if(Math.abs(main.scrollTop-y)>1)throw Error("same-tab position lost: "+old);
     }
    }
    const patches=TF_UI_STATS.patch,expected=TABS.find(t=>t[2]===label)?.[0];
    const button=[...document.querySelectorAll("nav .nv")].find(e=>e.ariaLabel===label);
    await frame();
    const start=now();button.click();
    const handler=now()-start;
    await frame();await frame();
    const twoFrames=now()-start;
    if(tab!==expected||TF_UI_STATS.patch<=patches||main!==document.querySelector(".shell > .main")||tab===old||document.querySelector("main.view")?.dataset.screen!==tab||document.querySelector(".shell > .main").scrollTop>1)throw Error("navigation or scroll: "+label);
    if(pass)samples.push({label,handler,twoFrames});
    await new Promise(r=>setTimeout(r,65));
   }
   if(!scrolled)throw Error("scroll reset was never exercised");
   return samples;
  });
  assert.ok(rows.some(x=>x.handler>0)&&rows.every(x=>x.twoFrames>=x.handler),"invalid browser timing clock");
  await H.advance1(p);
  const before=await p.evaluate(()=>saveText());
  await H.reloadReady(p);await H.clickContinue(p);
  assert.ok(before===await p.evaluate(()=>saveText()),"save changed after reload");
  // A real click focuses the rail. A conversation explicitly requests the top.
  await p.locator('nav .nv[aria-label="Chamber"]').click();
  await H.settle(p);
  await p.evaluate(()=>{
   const m=members("SH").find(x=>!x.P);
   const b=mkB("Test Act",parse("Raise the minimum wage by $2.",h0()).P,G.me,h0(),G.bid++);
   fileBill(b,"SH",false);
   document.activeElement.blur();
   appMain().scrollTop=250;
   if(!appMain().scrollTop)throw Error("expected a scrolled Chamber");
   talk(m.id,b.id);
   if(!G.cv)throw Error("conversation missing");
  });
  await H.settle(p);
  assert.equal(await p.evaluate(()=>appMain().scrollTop),0,"conversation should open at the top");
  await H.startCareer(p);
  await p.locator('nav .nv[aria-label="People"]').click();
  await H.settle(p);
  await p.mouse.move(750,650);await p.mouse.wheel(0,250);
  await H.waitUntil(p,()=>appMain().scrollTop>1);
  await H.settle(p);
  // Platforms differ on focus after a pointer click. Exercise both paths explicitly.
  await p.locator('nav .nv[aria-label="People"]').focus();
  assert.ok(await p.evaluate(()=>document.activeElement?.matches('nav .nv[aria-label="People"]')),"expected focused People tab");
  const y=await p.evaluate(()=>{const top=appMain().scrollTop;render();return top});
  await H.settle(p);
  assert.equal(await p.evaluate(()=>appMain().scrollTop),y,"focused roster refresh");
  for(const type of ["wheel","keydown"]){
   await p.evaluate(t=>{
    appMain().scrollTop=250;render();
    document.dispatchEvent(new Event(t));appMain().scrollTop=0;
   },type);
   await H.settle(p);
   assert.equal(await p.evaluate(()=>appMain().scrollTop),0,type+" cancels restoration");
  }
  assert.deepEqual(errors,[]);
  const p95=k=>rows.map(x=>x[k]).sort((a,b)=>a-b)[Math.ceil(rows.length*.95)-1];
  const summary={platform:process.platform,node:process.version,ua:await p.evaluate(()=>navigator.userAgent),inventory:state.inventoryPin,handler95:p95("handler"),twoFrames95:p95("twoFrames"),samples:rows.length,save:H.sha(before)};
  console.log(summary);
  fs.writeFileSync(out,JSON.stringify({summary,rows},null,2));
 }finally{
  await H.stopDesktop(server);
  if(profile){await profile.ctx.close();fs.rmSync(profile.dir,{recursive:true,force:true})}
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
