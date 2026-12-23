"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47970});
const rows=[],errors=[];
(async()=>{await server.listen();const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:["--no-sandbox"]});
try{
 for(const [width,height] of [[1280,720],[1440,900]]){
  const p=await browser.newPage({viewport:{width,height}});p.on("pageerror",e=>errors.push(String(e)));
  try{
   await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
   p.setDefaultTimeout(4000);
   await p.evaluate(width=>{
    newGame({st:"OH",pt:"D",sd:42,nm:"Avery Reed",start:"office",age:48});
    G.intro=0;MN.on=0;G.run="seat";G.camp=buildContest("seat",2028);
    G.cap=0;G.cash=0;G.inbox=[];tab="Office";
    stSet("sc",width===1280?125:100,true);
    stSet("ts",125,true);
    window.addAttack=()=>{
     post("camp",{sub:"atk",t:"Constituency attack",body:"Test campaign",race:G.camp.id,
      opts:[{id:"ad",l:"Answer with an ad buy"},{id:"town",l:"Explain it at a town hall (1 slot)"},{id:"ign",l:"Ignore it"}]});
     DKS="i"+G.inbox.at(-1).id;render();
    };
    addAttack();
   },width);
   const card=p.locator(".it:visible").filter({hasText:"Constituency attack"}).first();
   const ad=card.getByRole("button",{name:"Answer with an ad buy"});
   await card.waitFor();
   assert(await ad.isDisabled());assert(await card.getByText(/Explain it/).isDisabled());
   assert(await card.getByText("Ignore it").isEnabled());
   assert(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
   const quoted=await p.evaluate(()=>{
    G.cash=10000;G.cap=2;render();
    return campaignAdCost(G.inbox.at(-1),G.camp);
   });
   assert((await card.innerText()).includes(await p.evaluate(q=>hqMoney(q),quoted)));
   await ad.click();
   assert(await p.evaluate(q=>G.cash===10000-q&&G.cap===2&&G.inbox.at(-1).st==="done",quoted));
   await p.evaluate(()=>{addAttack();G.camp.id++;render()});
   assert.equal(await card.locator("button").count(),1);
   const before=await p.evaluate(()=>JSON.stringify([G.cash,G.cap,G.camp,R]));
   await card.getByRole("button",{name:"Dismiss"}).click();
   assert(await p.evaluate(before=>JSON.stringify([G.cash,G.cap,G.camp,R])===before,before));
   assert.deepEqual(errors,[]);console.log("PASS",width,"Office, ad price and spend, blocked actions, stale dismissal");
  }finally{await p.close()}
 }
}finally{await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
