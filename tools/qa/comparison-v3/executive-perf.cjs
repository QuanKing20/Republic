"use strict";
// Reproducible Executive Original/A/B render profile on the built V3 package (governor fixture, 1440x900).
// Usage: node tools/qa/comparison-v3/executive-perf.cjs [dist/Comparison/Game] [samples]
const {chromium}=require("playwright"),{pathToFileURL}=require("url"),path=require("path"),fs=require("fs");
const root=path.resolve(process.argv[2]||"dist/Comparison/Game"),N=+(process.argv[3]||120);
function setup(){
 newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
 G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;tab="Executive";
}
const med=a=>{a.sort((x,y)=>x-y);return +a[Math.floor(a.length/2)].toFixed(2)};
const pct=(a,p)=>{const s=a.slice().sort((x,y)=>x-y);return +s[Math.min(s.length-1,Math.floor(s.length*p))].toFixed(2)};
(async()=>{
 const browser=await chromium.launch({args:["--disable-gpu","--enable-precise-memory-info"]});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}}),cd=await p.context().newCDPSession(p);
  const errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,200))});
  await p.goto(pathToFileURL(path.join(root,"index.html")).href);
  await p.evaluate(setup);
  const samples={original:[],a:[],b:[]},rounds=6,per=Math.ceil(N/(rounds*3));
  for(let r=0;r<rounds;r++){
   for(const mode of ["original","a","b"]){
    const vals=await p.evaluate(({mode,per})=>{
     Preview.executive=mode;XGV.open={};XGV.tab="desk";tab="Executive";render();
     for(let i=0;i<4;i++){render();void document.body.offsetHeight}
     const out=[];for(let i=0;i<per;i++){const t=performance.now();render();void document.body.offsetHeight;out.push(performance.now()-t)}
     return out;
    },{mode,per});
    samples[mode].push(...vals);
   }
  }
  const modes={};
  for(const mode of ["original","a","b"]){
   await p.evaluate(mode=>{Preview.executive=mode;XGV.open={};XGV.tab="desk";tab="Executive";render()},mode);
   await cd.send("HeapProfiler.collectGarbage");
   const heap=(await cd.send("Runtime.getHeapUsage")).usedSize;
   const meta=await p.evaluate(()=>{const v=document.querySelector("main.view");return {nodes:v.querySelectorAll("*").length,viewHtml:v.innerHTML.length,hero:!!v.querySelector(".xhero"),banner:!!v.querySelector("header.scene")}});
   const a=samples[mode];
   modes[mode]={fullMedianMs:med(a.slice()),fullP95Ms:pct(a,0.95),samples:a.length,...meta,heapAfterGC:heap};
  }
  const out={schema:"federalis-executive-perf-v3",chromium:browser.version(),viewport:"1440x900",fixture:"governor seed 5, 13 ticks, one bill on desk",modes,errors};
  if(process.env.LOG)fs.writeFileSync(process.env.LOG,JSON.stringify(out,null,2)+"\n");
  console.log(JSON.stringify(out,null,2));
  if(errors.length)process.exitCode=1;
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
