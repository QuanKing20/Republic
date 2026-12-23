"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47948});
(async()=>{
 await server.listen();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(server.url);await page.waitForFunction(()=>SB.ready&&!SB.busy&&!SB.pending);
  await page.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:731,nm:"Map QA",start:"office",age:42});
   MN.on=0;G.intro=0;G.run="pres";G.me.aff="I";G.camp=buildContest("pres",2028);
   G.camp.nom.D=G.camp.hop.D[0];G.camp.nom.R=G.camp.hop.R[0];G.camp.ph="gen";G.camp.fl=1;
   tab="Elections";G.cash=0;stSet("ts",125,true);stSet("sc",125,true);render()
  });
  let count=0,clickMode=null;
  for(const mode of ["original","A","B","C","D","E",1,2,3]){
   const row=await page.evaluate(mode=>{
    stSet("elx",typeof mode==="number"?mode:0,true);Preview.elections=typeof mode==="number"?"original":mode;render();
    const before=saveText(),rng=R;render();
    const main=document.querySelector("main.view");
    const buttons=[...main.querySelectorAll("button[onclick^='adBuy(']")].filter(b=>b.getAttribute("onclick").split(",").length===3);
    return {mode,count:buttons.length,unlocked:buttons.some(b=>!b.disabled),clipped:buttons.filter(b=>b.offsetWidth&&b.scrollWidth>b.clientWidth+2).length,
     pure:before===saveText()&&rng===R,tiles:main.querySelectorAll("button.rk-tile").length}
   },mode);
   console.log(JSON.stringify(row));count+=row.count;
   assert(row.pure&&!row.unlocked&&!row.clipped);
   if(row.tiles)clickMode=mode;
  }
  assert(count>0&&clickMode!==null);
  await page.evaluate(mode=>{stSet("elx",mode,true);G.cash=900000;render()},clickMode);
  const tiles=page.locator("main.view button.rk-tile");
  assert.equal(await tiles.count(),50);
  await tiles.nth(3).click();
  const quote=await page.evaluate(()=>({st:RKS,cost:adAmt(G.camp,1,RKS),rng:R}));
  await page.locator("main.view .rk-sp button").first().click();
  assert(await page.evaluate(({st,cost,rng})=>G.camp.sa[st].I>0&&!G.camp.sa[st].D&&!G.camp.sa[st].R&&G.cash===900000-cost&&R===rng,quote));
  assert.deepEqual(errors,[]);
  console.log("PASS",count,"state ad controls, 50 tiles, independent purchase",quote.st);
 }finally{if(browser)await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
