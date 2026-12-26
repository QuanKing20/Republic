"use strict";
// Exact packaged lawbook geometry; compare against base candidate with identical seed.
const path=require("node:path"),assert=require("node:assert/strict"),fs=require("node:fs");
const {chromium}=require("playwright");
const [base,candidate,out="/tmp/ch157-lawbook"]=process.argv.slice(2);
if(!base||!candidate)throw Error("usage: node candidate-qa/ch157-lawbook-geometry.cjs BASE_PREVIEW CANDIDATE_PREVIEW [OUT]");
fs.mkdirSync(out,{recursive:true});
async function capture(root,tag,browser,port){
 root=path.resolve(root);const app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:port});
 await app.listen();const rows=[];
 try{
 for(const [width,height] of [[1280,720],[1024,576],[1440,900]]){
 const ctx=await browser.newContext({viewport:{width,height}}),p=await ctx.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url())});
 try{
 await p.goto(app.url);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready);
 await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"CH157 QA",start:"office",pri:["edu","hlt"]});MN.on=0;G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);if(G.en)G.en.seen=1;G.mm=[];tab="Laws";PRO=null;render()});
 await p.locator(".ch67-ws .cp-laws").waitFor();await p.evaluate(()=>document.fonts.ready);
 const row=await p.evaluate(()=>{const c=document.querySelector(".ch67-ws .cp-laws"),plot=c.querySelector(".cpl-cols"),bars=[...c.querySelectorAll(".cpl-col")].map(e=>({n:Number(e.querySelector(".cpl-n").textContent),height:e.querySelector(".cpl-stack").getBoundingClientRect().height}));const search=document.querySelector(".ch67-ws input");return {bars,chartHeight:c.getBoundingClientRect().height,plotHeight:plot.getBoundingClientRect().height,searchTop:search?.getBoundingClientRect().top,overflow:document.documentElement.scrollWidth-innerWidth,searchVisible:!!search}});
 rows.push({width,height,...row,errors});await p.screenshot({path:path.join(out,tag+"-"+width+"x"+height+".png")});
 }finally{await ctx.close()}
 }
 }finally{app.server.close();app.server.closeAllConnections()}
 return rows;
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined,headless:true,args:["--no-sandbox","--disable-gpu","--disable-dev-shm-usage"]});try{
 const before=await capture(base,"before",browser,49355),after=await capture(candidate,"after",browser,49356);
 for(const r of after){assert.deepEqual(r.errors,[]);assert.ok(r.searchVisible);assert.ok(r.overflow<=1);const mx=Math.max(...r.bars.map(x=>x.n));const tallest=r.bars.find(x=>x.n===mx);assert.ok(r.bars.length>=2);for(const b of r.bars){const expected=tallest.height*b.n/mx;assert.ok(Math.abs(b.height-expected)<=1.5,"bar ratio "+JSON.stringify({b,expected}));}}
 assert.ok(before.some(r=>{const m=Math.max(...r.bars.map(x=>x.n)),t=r.bars.find(x=>x.n===m);return r.bars.some(b=>Math.abs(b.height-t.height*b.n/m)>1.5)}),"base must reproduce inaccurate geometry");
 assert.ok(after[1].chartHeight<before[1].chartHeight,"compact screen must free vertical space");
 const result={before,after,pass:true};fs.writeFileSync(path.join(out,"receipt.json"),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
