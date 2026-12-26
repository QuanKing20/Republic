"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(__dirname,"../desktop-preview");
const app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:49336});
(async()=>{
 let browser;
 try{
  await app.listen();
  browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
  const p=await browser.newPage();
  const failures=[];
  p.on("pageerror",err=>failures.push(err.message));
  p.on("response",r=>{if(!r.ok() && r.status()!==304)failures.push([r.status(),r.url()])});
  p.setDefaultTimeout(15000);
  await p.goto(app.url);
  await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready);
  const sizes=[[1024,576],[1280,720],[1440,900],[1920,1080],[2560,1600]];
  const check=async selector=>{
   await p.locator(selector).first().waitFor();
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    const problems=await p.evaluate(async selector=>{
     await document.fonts.ready;
     await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)));
     const issues=[];
     const rect=e=>e.getBoundingClientRect();
     const crosses=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
     if(document.documentElement.scrollWidth>innerWidth+1)issues.push("horizontal overflow");
     for(const el of document.querySelectorAll(selector)){
      const box=rect(el);
      if(!box.width||box.right>innerWidth+1||box.left< -1)issues.push("offscreen "+el.className);
      if(el.matches(".road-brief")){
       const th=el.closest("th");
       const range=document.createRange();range.selectNodeContents(th.firstChild);
       if(crosses(box,rect(th.querySelector("small")))||crosses(box,range.getBoundingClientRect()))issues.push("brief hides race details");
      }
      if(el.matches(".dk-print")){
       if(getComputedStyle(el).backgroundImage==="none")issues.push("missing art");
       const action=el.closest("button");
       if(crosses(rect(action.querySelector("b")),rect(action.querySelector("i"))))issues.push("price over title");
      }
      if(el.matches(".xhero .ht")){
       const frame=rect(el.closest(".xhero"));
       if(box.top<frame.top-1||box.bottom>frame.bottom+1)issues.push("executive heading cropped");
      }
     }
     return issues;
    },selector);
    if(problems.length)failures.push({selector,width,problems});
   }
  };
  await check(".op-film .op-act");
  await p.locator('button[onclick="mnNew()"]').first().click();
  await check(".op-unset");
  await p.locator(".pfgrid .pfo").first().click();
  await check(".op-person>img,.op-person>svg");
  await p.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Morgan Ellis",start:"office",age:36,pri:["edu","hlt"]});
   MN.on=0;G.intro=0;tab="Office";PRO=null;render();window.deskSnapshot=[R,saveText()];
  });
  await check(".dk-clear .dk-print");
  for(const [name,selector] of [["Elections",".road-brief"],["Executive",".xhero .ht"],["Courts",".cp-bench-faces .cpf"],["Energy",".grid-ring"]]){
   await p.evaluate(t=>{tab=t;PRO=null;render()},name);
   await check(selector);
  }
  assert.ok(await p.evaluate(()=>R===deskSnapshot[0]&&saveText()===deskSnapshot[1]),"viewing desks must preserve save and RNG");
  assert.deepEqual(failures,[]);
  console.log("PASS opening, portrait selection, office action costs, ballot labels, executive heading, bench and energy chart at five widths");
 }finally{await browser?.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
