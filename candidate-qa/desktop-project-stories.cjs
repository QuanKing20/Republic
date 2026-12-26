"use strict";
const assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"../desktop-preview");
const app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:49359});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
 try{
  await app.listen();
  for(const [width,height,mode] of [[1280,720,"A"],[1440,900,"B"],[1024,576,"A"]]){
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.setDefaultTimeout(8000);
   p.on("pageerror",e=>errors.push(e.message));
   p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
   await p.goto(app.url);
   await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready);
   const setup=await p.evaluate(mode=>{
    newGame({st:"OH",pt:"D",sd:21,nm:"QA",start:"organizer",pri:["edu"],se:"comp"});
    MN.on=0;G.intro=0;G.cap=4;
    const other=sxOpen().find(s=>s.k==="out");
    sxDo(other.id,"proj");
    const project=sxOpen().find(s=>s.k==="prj");
    SXV=other.id;tab="Stories";CH67.setStories(mode);
    return {id:project.id,cap:G.cap,title:project.t};
   },mode);
   assert.equal(setup.cap,3);
   const card=p.locator('.ch67-ws .cps-card[data-story-id="'+setup.id+'"] button');
   await card.waitFor();
   if(mode==="A"){await card.focus();await p.keyboard.press("Enter")}else await card.click();
   const article=p.locator(mode==="A"?".ch67-sa .ch67-case":'.ch67-sb [data-case-id="'+setup.id+'"]');
   await article.locator(".ch67-progress").waitFor();
   await p.locator(".ch67-case:focus,.ch67-card:focus").waitFor();
   assert.equal(await article.locator("h2,h3").first().textContent(),setup.title);
   const current=article.locator(".ch67-progress [aria-current]");
   assert.match(await current.innerText(),/permits/i);
   assert.ok(await article.locator(".ch67-progress").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   if(process.env.SHOTS)await article.locator(".ch67-progress").screenshot({path:path.join(process.env.SHOTS,width+".png")});
   const action=article.locator('button[onclick*="\'hear\'"]').first();
   await action.click();
   assert.deepEqual(await p.evaluate(id=>{
    const s=G.sx.st.find(x=>x.id===id);
    return [G.cap,s.act.length,s.act[0].id];
   },setup.id),[2,1,"hear"]);
   assert.deepEqual(errors,[]);
   console.log(width,height,mode,"PASS");
   await p.close();
  }
 }finally{await browser.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
