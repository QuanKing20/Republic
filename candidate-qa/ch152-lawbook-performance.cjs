"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),out=path.resolve(process.argv[3]||"ch152-lawbook");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:48027});
const digest=s=>crypto.createHash("sha256").update(s).digest("hex");
async function snapshot(p){
 const r=await p.evaluate(()=>{
  const w=document.querySelector(".ch67-la"),d=w.querySelector(".ch67-detail:not([hidden])");
  return {rows:[...w.querySelectorAll(".ch67-row:not([hidden])")].map(e=>[e.dataset.law,e.textContent,e.getAttribute("aria-pressed")]),detail:d?{id:d.dataset.id,text:d.textContent,actions:[...d.querySelectorAll("button")].map(e=>e.textContent)}:null,count:w.querySelector(".ch67-count").textContent,save:saveText(),rng:R};
 });r.save=digest(r.save);return r;
}
async function one(browser,eager){
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});await ctx.addInitScript(v=>{window.__ch152EagerLawbook=v},eager);
 const p=await ctx.newPage();const errors=[];p.on("pageerror",e=>errors.push(String(e)));
 try{
 await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy&&!SB.pending);
 await p.evaluate(()=>{
  newGame({st:"OH",pt:"D",sd:45123,nm:"Lawbook QA",start:"office",age:35});G.intro=0;MN.on=0;G.n.q=40;
  const s=G.S[G.home];s.laws=[];
  for(let i=0;i<240;i++){
    const type=i%2?"mw":"tax",p=type==="mw"?{t:"mw",d:1,len:8}:{t:"tax",k:"inc",d:-.5,len:8},L=mkLaw(G.lid++,"Measure "+i,[p],20+i%12,0),it=L.items[0];
    if(i%5===0){it.st="pending";it.start=42;it.end=50}
    else if(i%5===1){it.st="active";it.start=38;it.end=46}
    else if(i%5===2){it.st="ended";it.end=36;L.st="expired"}
    else if(i%5===3){it.st="ended";L.st="repealed"}
    else{it.st="void";it.blk=[{c:100+i,m:"void"}];it.was="active";L.st="struck"}
    if(i%7===0&&it.st!=="pending"){it.rt[type==="mw"?"boundedDelta":"taxDelta"]=0;it.out.revenue=1000+i}
    s.laws.push(L);
  }
  CH67.reset();tab="Laws";CH67.setLaws("A");
 });
 await p.waitForFunction(()=>document.querySelectorAll(".ch67-row").length===240&&!!document.querySelector(".ch67-detail:not([hidden])"));
 const sizes=await p.evaluate(()=>({details:document.querySelectorAll(".ch67-la .ch67-detail").length,nodes:document.querySelectorAll(".ch67-la *").length,viewNodes:document.querySelectorAll("main.view *").length}));
 const timings=[];
 for(let i=0;i<3;i++)timings.push(await p.evaluate(async()=>{const t=performance.now();CH67.setLaws("A");await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return performance.now()-t}));
 const states={all:await snapshot(p)};
 for(const query of ["Measure 17","minimum wage","case #104","last activation","draft a repeal or amendment","no such legislation 909"]){
   await p.locator("#ch67-q").fill(query);states[query]=await snapshot(p);
 }
 await p.locator("#ch67-q").fill("");
 for(const k of ["ended","susp","struck","repealed","inforce"]){const b=p.locator('.ch67-fc[data-f="'+k+'"]');if(await b.isEnabled()){await b.click();states["filter-"+k]=await snapshot(p);await b.click()}}
 const row=p.locator(".ch67-row").filter({hasText:"Measure 17"}).first();await row.click();states.selected=await snapshot(p);
 const selectedNodes=await p.locator(".ch67-detail").count();assert.equal(errors.length,0,errors.join("; "));
 fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,eager?"eager.png":"lazy.png")});
 return {sizes,timings,selectedNodes,states};
 }finally{await ctx.close()}
}
(async()=>{await server.listen();const browser=await chromium.launch({headless:true});try{
 const before=await one(browser,true),after=await one(browser,false);
 assert.deepEqual(after.states,before.states,"visible Lawbook rows, search, selection, controls, saves, RNG");
 assert.equal(before.sizes.details,240);assert.equal(after.sizes.details,1);assert.equal(after.selectedNodes,1);
 assert.ok(after.sizes.nodes<before.sizes.nodes*.5,"large live Lawbook DOM reduction");
 assert.equal(after.states["no such legislation 909"].rows.length,0);assert.equal(after.states["no such legislation 909"].detail,null);
 assert.ok(after.states["last activation"].rows.length>0);assert.ok(after.states["case #104"].rows.length>0);
 const receipt={before:{sizes:before.sizes,timings:before.timings},after:{sizes:after.sizes,timings:after.timings},exactVisibleStateParity:true,checkedStates:Object.keys(after.states)};
 fs.writeFileSync(path.join(out,"receipt.json"),JSON.stringify(receipt,null,2));console.log("PASS",JSON.stringify(receipt));
 }finally{await browser.close();await new Promise(r=>server.server.close(r))}})().catch(e=>{console.error(e.stack);process.exitCode=1});
