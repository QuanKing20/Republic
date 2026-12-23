"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47966});
const rows=[],errors=[];
(async()=>{await server.listen();const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:["--no-sandbox"]});
try{
 for(const [width,height] of [[1280,800]]){
  const p=await browser.newPage({viewport:{width,height}});p.on("pageerror",e=>errors.push(String(e)));
  try{
   await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
   const k=width===1280?"ss":"ush";await p.evaluate(k=>{newGame({st:"OH",pt:"D",sd:42,nm:"Avery Reed",start:"office",age:48});G.intro=0;MN.on=0;G.n.q++;G.pw=[];pwRecord();G.pw[0].nid=99;G.pw[0].fav=98;G.pw[0].unf=1;G.n.q++;G.camp=buildContest(k,NEXTY());G.run=k;G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;G.camp.nom.R=G.camp.hop.R[0];cs(G.camp,G.me).nid=31;tab="News";PWV=1;render()},k);
   const reminder=await p.evaluate(()=>{
    stSet("sc",125,true);stSet("ts",125,true);tab="Office";render();
    const nx=document.querySelector("#bar .nx"),bar=nx.parentElement;
    const before=saveText(),rng=R;
    nx.style.flex="0 0 143px";
    nx.textContent="Next: General election · Q4 2028";
    const r=nx.getBoundingClientRect(),b=bar.getBoundingClientRect();
    const fit=nx.scrollWidth<=nx.clientWidth+1&&nx.scrollHeight<=nx.clientHeight+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1;
    const result={fit,box:nx.clientWidth,height:nx.clientHeight,unchanged:before===saveText()&&rng===R};
    nx.style.removeProperty("flex");stSet("sc",100,true);stSet("ts",100,true);tab="News";render();
    return result;
   });
   assert(reminder.fit&&reminder.unchanged&&Math.abs(reminder.box-143)<=1,JSON.stringify(reminder));
   console.log("PASS election reminder",reminder);
   await p.evaluate(()=>{G.n.q++;pwRecord();delete G.pw.at(-1).moe});
   for(const kind of ["tie","absent","solo"]){
    await p.evaluate(kind=>{
     const x=G.pw.at(-1),mine=[G.me.nm,G.me.p,90,1],other=["Other","R",90];
     Object.assign(x,{you:kind==="absent"?0:kind==="solo"?90:45,opp:kind==="solo"?0:kind==="absent"?90:45,und:10,
       f:kind==="absent"?[other]:kind==="solo"?[mine]:[[G.me.nm,G.me.p,45,1],["Other","R",45]]});
    },kind);
    for(const mode of ["original","A","B","C","D"]){
     const result=await p.evaluate(mode=>{
      const before=saveText(),rng=R;
      Preview.press=mode;PWV=1;render();
      const main=document.querySelector("main.view");
      return {same:before===saveText()&&rng===R,text:main.textContent,overflow:main.scrollWidth-main.clientWidth};
     },mode);
     const tag=kind+" "+mode;
     assert(result.same,tag+" mutated state");
     assert(result.overflow<=2,tag+" overflow "+result.overflow);
     assert(!/undefined|NaN|you lead by 0\.0|Estimates are not surveys/.test(result.text),tag+" misleading label");
     const label=kind==="tie"?(mode==="original"?"tied at 45.0%":"Toss-up"):kind==="absent"?(mode==="original"?"Not on ballot":"You are not listed"):(mode==="original"?"Only candidate listed":"Only one candidate");
     assert(result.text.includes(label),tag+" missing "+label);
     rows.push(tag);
    }
   }
  }finally{await p.close()}
 }
 assert.deepEqual(errors,[]);console.log("PASS",rows.length,"published poll views, save/RNG parity and layout");
}finally{await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
