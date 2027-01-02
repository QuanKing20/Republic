"use strict";
// Reproducible Legislature render/layout/DOM profile on the built V4 comparison package.
// Usage: node tools/qa/comparison-v4/legislature-perf.cjs [dist/Comparison/Game] [samples]
const {chromium}=require("playwright"),{pathToFileURL}=require("url"),path=require("path"),fs=require("fs");
const root=path.resolve(process.argv[2]||"dist/Comparison/Game"),N=+(process.argv[3]||60);
function setup(){
 newGame({st:"PA",pt:"D",sd:417,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,app:lkRand(417,2),bg:"teacher",pri:["edu","hlt"],start:"office"});
 G.intro=0;G.off=0;syncSeat();G.cap=4;G.inbox=[];MN.on=0;PRO=null;G.cash=120;G.bud=120;
 const ch=pch(),others=members(ch).filter(m=>!m.P),o1=others[0],o2=others[1];
 let b=mkB("Rural Broadband Act",[{t:"sp",k:"inf",d:60,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="committee";
 b=mkB("Clean Schools Bond Act",[{t:"sp",k:"edu",d:48,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";
 b=mkB("Water Systems Bond Act",[{t:"sp",k:"inf",d:70,o:1}],{id:o1.id,p:o1.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";chamberVote(b,ch,b.ver[ch]||b.p,"passage");
 b=mkB("Small Business Relief Act",[{t:"sp",k:"tax",d:55,o:0}],{id:o2.id,p:o2.p},h0(),G.bid++);fileBill(b,ch,false);b.st="committee";
 G.arch=[];for(let i=0;i<12;i++)G.arch.push({id:900+i,t:"Archived Bill "+i,st:"done",sp:{id:o1.id,p:o1.p},why:"Recorded for the benchmark fixture.",q0:"Q1 2026",ch,org:ch,slim:1});
 tab="Legislature";CHV=ch;HM="party";
}
(async()=>{
 const browser=await chromium.launch({args:["--disable-gpu","--enable-precise-memory-info"]});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}}),cd=await p.context().newCDPSession(p);
  p.on("pageerror",e=>{throw e});
  await p.goto(pathToFileURL(path.join(root,"index.html")).href);
  await p.evaluate(setup);
  const med=a=>{a.sort((x,y)=>x-y);return +a[Math.floor(a.length/2)].toFixed(2)};
  const pct=(a,p)=>{const s=a.slice().sort((x,y)=>x-y);return +s[Math.min(s.length-1,Math.floor(s.length*p))].toFixed(2)};
  const out={schema:"federalis-legislature-perf-v4",chromium:browser.version(),viewport:"1440x900",samples:N,modes:{}};
  for(const m of ["original","M1","M2","A","B"]){
   const r=await p.evaluate(async({m,N})=>{
    Preview.legislature=m;render();
    for(let i=0;i<8;i++)render();
    const full=[],build=[],parse=[];
    for(let i=0;i<N;i++){
     let t=performance.now();render();void document.body.offsetHeight;full.push(performance.now()-t);
     t=performance.now();let h="";
     if(m==="A"||m==="B"){LGX.reset();h=LGX.render(m)}else h=legRecoveryView(0);
     build.push(performance.now()-t);
     t=performance.now();const tmp=document.createElement("div");tmp.innerHTML=h;void tmp.offsetHeight;parse.push(performance.now()-t);
     if(i===0)window.__h=h.length;
    }
    const v=document.querySelector("main.view"),rootEl=document.querySelector(".lgx")||v;
    return {full,build,parse,chars:window.__h,nodes:v.querySelectorAll("*").length,rootNodes:rootEl.querySelectorAll("*").length,viewHtml:v.innerHTML.length,seats:rootEl.querySelectorAll("g.seat").length,svgs:rootEl.querySelectorAll("svg").length,detailBodies:rootEl.querySelectorAll("[data-lgx-body]").length,preloadedDetailNodes:[...rootEl.querySelectorAll("[data-lgx-body]")].reduce((n,e)=>n+e.querySelectorAll("*").length,0)};
   },{m,N});
   await cd.send("HeapProfiler.collectGarbage");const heap=(await cd.send("Runtime.getHeapUsage")).usedSize;
   out.modes[m]={fullMedianMs:med(r.full.slice()),fullP90Ms:pct(r.full,0.9),fullP95Ms:pct(r.full,0.95),fullP99Ms:pct(r.full,0.99),fullMaxMs:Math.max(...r.full).toFixed(2),buildMedianMs:med(r.build.slice()),parseLayoutMedianMs:med(r.parse.slice()),chars:r.chars,nodes:r.nodes,rootNodes:r.rootNodes,viewHtml:r.viewHtml,seats:r.seats,svgs:r.svgs,detailBodies:r.detailBodies,preloadedDetailNodes:r.preloadedDetailNodes,heapAfterGC:heap};
  }
  if(process.env.LOG)fs.writeFileSync(process.env.LOG,JSON.stringify(out,null,2)+"\n");
  console.log(JSON.stringify(out,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
