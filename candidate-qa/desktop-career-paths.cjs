"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{chromium}=require("playwright");
const root=path.resolve(__dirname,"../desktop-preview");
const app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:49331});
(async()=>{
 await app.listen();
 let b;
 try{
  b=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
  for(const width of [1280,1024,1440,1920,1120]){
   const p=await b.newPage({viewport:{width,height:Math.round(width*9/16)}});
   const errors=[];p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(12000);
   await p.goto(app.url);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready);
   const before=await p.evaluate(()=>{
    newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Morgan Ellis",start:"office",pri:["edu","hlt"]});
    MN.on=0;G.intro=0;tab="Office";PRO=null;render();return [saveText(),R];
   });
   const shot=async name=>{
    if(process.env.CAREER_SHOTS){
     await p.waitForTimeout(300);
     await p.screenshot({path:path.join(process.env.CAREER_SHOTS,name+"-"+width+".png")});
    }
   };
   await shot("Office");
   const link=p.locator(".cp-calendar-link");
   assert.match(await link.innerText(),/7 quarters away/i);await link.click();
   await p.locator(".road-time").waitFor();await shot("Elections");
   const brief=p.locator('.road-brief[aria-label*="U.S. House"]');
   assert.equal(await brief.count(),1);
   await brief.click();await p.waitForFunction(()=>document.activeElement?.id==="el-detail-title");
   assert.deepEqual(await p.evaluate(()=>[CD.sel,CD.ask,G.camp?.k||null]),["ush",null,null]);
   assert.deepEqual(await p.evaluate(()=>[saveText(),R]),before);
   await p.locator('nav .nv[aria-label="People"]').click();
   const banner=p.locator(".r80-seats");await banner.waitFor();
   const verify=async ch=>{
    const state=await p.evaluate(ch=>{
     const header=document.querySelector('main.view header.scene');
     const box=selector=>header.querySelector(selector)?.getBoundingClientRect();
     const seats=box(".r80-seats"),portraits=box(".people-strip"),title=box(".scene-heading h2");
     const roster=members(ch);
     return {
      total:roster.length,shown:[...header.querySelectorAll(".r80-seats path")].reduce((n,path)=>n+(path.getAttribute("d").match(/M/g)||[]).length,0),
      first:header.querySelector(".people-strip .ps")?.dataset.t,
      expected:[G.ld[ch].lead,G.ld[ch].min,...G.cm[ch].map(c=>c.chair)].map(id=>roster.find(m=>m.id===id&&!m.P)).find(Boolean)?.nm,
      collision:(portraits.width>0&&seats.right>portraits.left+1)||title.right>seats.left+1
     };
    },ch);
    assert.equal(state.shown,state.total);assert.equal(state.first,state.expected);assert.ok(!state.collision,width+" banner overlap");
   };
   await verify("SH");await shot("People");
   const peers=await p.evaluate(()=>[...new Set(G.cm.SH.filter(c=>c.mem.includes(G.me.id)).flatMap(c=>c.mem).filter(id=>id!==G.me.id))].sort((a,b)=>a-b));
   assert.ok(peers.length>0);
   await p.locator('[data-r80-hist="shared"]').click();
   await p.waitForFunction(n=>document.querySelectorAll(".r80-row").length===n,peers.length);
   assert.deepEqual(await p.locator(".r80-row").evaluateAll(rs=>rs.map(r=>+r.dataset.r80Row).sort((a,b)=>a-b)),peers);
   await p.locator(".people-tabs button").filter({hasText:"U.S. House"}).click();
   await p.waitForFunction(()=>document.querySelectorAll(".r80-row").length===435);
   await verify("USH");await shot("Congress");
   assert.equal(await p.evaluate(()=>S80snap().hist),"all");
   assert.deepEqual(await p.evaluate(()=>[saveText(),R]),before);
   assert.deepEqual(errors,[]);
   console.log("PASS",width,peers.length,"shared committee members, 435 seats, filing preview, unchanged save and RNG");
   await p.close();
  }
 }finally{await b?.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e.message.slice(0,260));process.exitCode=1});
