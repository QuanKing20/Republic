"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47949});
(async()=>{
 await server.listen();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(server.url);await page.waitForFunction(()=>SB.ready&&!SB.busy&&!SB.pending);
  await page.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:45231,nm:"Filing QA",start:"citizen",age:28});
   G.intro=0;MN.on=0;tab="Elections";G.n.q=4;G.cap=1;G.cash=6;oo().org=35;
   grS().sig=Math.max(0,grSigNeed()-92);
   stSet("ts",125,true);stSet("sc",125,true);render();
  });
  for(const mode of ["original","A","B","C","D","E",1,2,3]){
   const row=await page.evaluate(mode=>{
    stSet("elx",typeof mode==="number"?mode:0,true);Preview.elections=typeof mode==="number"?"original":mode;render();
    const before=saveText(),rng=R;render();
    const card=document.querySelector("main.view #petition");
    const buttons=card?[...card.querySelectorAll("[data-drive]")]:[];
    return {mode,plan:card?.querySelector(".fd-plan")?.textContent,shown:buttons.length,
      overflow:card?[card,...buttons].some(e=>e.scrollWidth>e.clientWidth+2):null,
      pure:before===saveText()&&R===rng}
   },mode);
   console.log(JSON.stringify(row))
   assert(row.pure&&!row.overflow&&row.shown===4&&row.plan.includes("Volunteer teams"))
  }
  await page.locator('main.view [data-drive="vol"]').first().click();
  assert(await page.evaluate(()=>G.cap===0&&G.cash===6&&petHave("seat")>=grSigNeed()));
  await page.evaluate(()=>{G.n.q=5;grS().sig=0;render()});
  assert.equal(await page.locator('main.view [data-drive]').count(),0);
  assert.deepEqual(errors,[]);
  console.log("PASS 9 layouts, scaled text, volunteer action and filing close")
 }finally{if(browser)await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
