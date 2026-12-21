"use strict";
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47996});
(async()=>{await server.listen();const b=await chromium.launch({headless:true,args:["--no-sandbox"]});try{
 for(const [width,height,scale,ts] of [[1280,800,100,100],[1440,900,125,120],[1920,1080,100,100]]){
 const p=await b.newPage({viewport:{width,height}}),errors=[];p.on("pageerror",e=>errors.push(String(e)));
 try{await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
 await p.evaluate(([scale,ts])=>{newGame({st:"OH",pt:"D",sd:1,nm:"Avery Reed",start:"office",age:42});G.intro=0;MN.on=0;G.me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;G.me.hi=2;G.me.nid=60;G.run="pres";G.camp=null;ensureCamp(1);G.cash=1e8;cs(G.camp,G.me).gnd=97;G.hq.fld=1;tab="Elections";render();stSet("sc",scale,true);stSet("ts",ts,true)},[scale,ts]);
 const buttons=p.locator("button[onclick^='fieldBuy(']:visible");assert.ok(await buttons.count()>=3);
 const quote=await p.evaluate(()=>{const s=cs(G.camp,G.me);return {labels:[0,1,2].map(t=>fieldOfferLabel(fieldOffer(G.camp,s,t))),raw:saveText(),rng:R,sp:s.sp,cash:G.cash,offer:fieldOffer(G.camp,s,0)}});
 const tier=buttons.filter({hasText:quote.labels[0]}).first();assert.ok(await tier.count()>0);assert.ok(!(await tier.isDisabled()));
 const geom=await buttons.evaluateAll(es=>es.map(e=>{let r=e.getBoundingClientRect(),v=document.querySelector("main.view").getBoundingClientRect();return {text:e.innerText,clipped:e.scrollWidth>e.clientWidth+3||r.right>v.right+3||r.left<v.left-3}}));
 assert.ok(geom.every(e=>!e.clipped),JSON.stringify(geom));assert.deepEqual(await p.evaluate(()=>({raw:saveText(),rng:R})),{raw:quote.raw,rng:quote.rng});
 if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await tier.locator("..").screenshot({path:path.join(process.env.STUDIO_SHOTS,"field-offers-"+width+".png")})}
 await tier.click();assert.equal(await p.evaluate(()=>cs(G.camp,G.me).gnd),quote.offer.after);assert.equal(await p.evaluate(()=>G.cash),quote.cash-quote.offer.cost);assert.equal(await p.evaluate(()=>cs(G.camp,G.me).sp),quote.sp+quote.offer.cost);assert.equal(await p.evaluate(()=>R),quote.rng);
 assert.ok(await buttons.evaluateAll(es=>es.every(e=>e.disabled)));assert.deepEqual(errors,[]);console.log("PASS actual campaign quotes, disabled capacity, no clipping, exact accounting",width,scale,ts,geom);
 }finally{await p.close()}
 }
}finally{await b.close();await new Promise(r=>server.server.close(r))}})().catch(e=>{console.error(e);try{server.server.close()}catch{};process.exitCode=1});
