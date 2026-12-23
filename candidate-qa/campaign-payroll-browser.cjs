"use strict";
const path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47989});
(async()=>{
 await server.listen();let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});
  const errors=[],p=await browser.newPage({viewport:{width:1280,height:720}});
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(server.url);await p.waitForFunction(()=>typeof SB!=="undefined"&&SB.ready&&!SB.busy&&!SB.pending);
  await p.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:42,nm:"Campaign QA",start:"office",age:36});MN.on=0;G.intro=0;tab="Elections";
   G.run="seat";G.camp=buildContest("seat",2028);G.camp.fl=1;
   G.cash=1000;hqHire("mgr",true);hqHire("pol",true);G.cash=5;
   G.cap=0;G.camp.debated=1;
   stSet("ts",125,true);stSet("sc",125,true);render();
  });
  const modes=["original","A","B","C","D","E",1,2,3];
  const rows=[];
  for(const state of ["active","lost"]){
   if(state==="lost")await p.evaluate(()=>{const C=G.camp;C.out="primary";C.ph="gen";C.nom.D=C.hop.D.find(m=>!m.P)||null;C.nom.R=C.hop.R[0];render()});
   for(const mode of modes){
    const row=await p.evaluate(mode=>{
     stSet("elx",typeof mode==="number"?mode:0,true);Preview.elections=typeof mode==="number"?"original":mode;render();
     const before=saveText(),rng=R;render();
     const main=document.querySelector("main.view");
     const controls=Array.from(main.querySelectorAll("button[onclick]"));
     const active=re=>controls.filter(e=>re.test(e.getAttribute("onclick"))&&!e.disabled);
     return {mode,parity:saveText()===before&&rng===R,
      payroll:hqPayroll(),releases:active(/hqHire\(.*false/).length,hires:active(/hqHire\(.*true/).length,
      waste:active(/^(prepDebate|fund|appear|outreach)\(/).length,
      unaffordable:active(/^adBuy/).filter(e=>{const m=e.getAttribute("onclick").match(/,(\d+)/);return m&&adAmt(G.camp,Number(m[1]),"nat")>G.cash}).length,
      short:main.textContent.includes("short of payroll"),overflow:main.scrollWidth-main.clientWidth,
      visible:main.querySelectorAll(".payroll-alert").length};
    },mode);
    if(state==="lost")assert(await p.evaluate(()=>document.querySelector(".payroll-retained")?.textContent.includes("No further salaries")));
    rows.push({...row,state});console.log(state,JSON.stringify(row));
   }
   if(state==="active"){
    await p.locator('main.view button[onclick*="hqHire"][onclick*="mgr"]').first().click({timeout:5000});
    assert(await p.evaluate(()=>G.cash===5&&!G.hq.mgr&&G.hq.pol&&hqPayroll()===4&&!G.hqStaff.mgr));
    assert(await p.evaluate(()=>{const paid=hqPay(G.camp);return paid===4&&G.cash===1&&G.hq.pol}));
    await p.evaluate(()=>{G.cash=1000;hqHire("mgr",true);G.cash=5});
   }
  }
  for(const r of rows){
   assert(r.parity,r.mode+" render mutated state");assert.equal(r.releases,2,r.mode+" release count");
   assert.equal(r.waste,0,r.mode+" enabled blocked schedule actions");
   assert.equal(r.unaffordable,0,r.mode+" unpaid ads enabled");
   assert.equal(r.visible,r.state==="lost"?0:1,r.mode+" payroll forecast");assert.equal(r.short,r.state==="active");
   assert(r.overflow<=3,r.mode+" horizontal overflow "+r.overflow);
   if(r.state==="lost")assert.equal(r.hires,0);
  }
  await p.locator('main.view button[onclick*="hqHire"][onclick*="mgr"]').first().click({timeout:5000});
  assert(await p.evaluate(()=>G.cash===5&&!G.hq.mgr&&G.hq.pol&&hqPayroll()===0&&!G.hqStaff.mgr));
  assert(await p.evaluate(()=>hqPay(G.camp)===0&&G.cash===5&&!G.hq.pol&&!G.hqStaff.pol));
  assert.deepEqual(errors,[]);console.log("PASS 18 active/lost campaign layouts and actual dismissal, budget and payroll");
 }finally{if(browser)await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
