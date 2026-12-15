"use strict";
const assert=require("assert/strict"),path=require("path"),fs=require("fs"),{pathToFileURL}=require("url");
(async()=>{
 const b=await require("playwright").chromium.launch({args:["--disable-gpu"]});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},offline:true});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(path.resolve("dist/Comparison/Game/index.html")).href);
  const data=await p.evaluate(save=>{
   if(!loadText(save))throw Error("load");
   MN.on=0;
   const state=saveText(),before=G.n.q;
   const findings=[],seen={};
   function check(page,mode,selector){
    tab=page;render();
    const main=document.querySelector("#main-content"),present=!!document.querySelector(selector);
    seen[page]=(seen[page]||0)+1;
    if(!present||main.scrollWidth>main.clientWidth+2)findings.push([Preview.shell,page,mode,present,main.scrollWidth-main.clientWidth]);
   }
   for(const shell of ["original","A","B"]){
    Preview.shell=shell;
    for(const mode of ["original","A","B","C"]){
     Preview.elections=mode;
     check("Elections",mode,mode==="original"?"header.scene":".el-v-"+mode.toLowerCase());
    }
    for(const mode of ["original","A","B"]){
     Preview.press=mode;
     for(const k of ["led","her","dis","poll"]){
      NWS=k==="poll"?"led":k;PWV=+(k==="poll");
      check("News",mode,mode==="original"?".press-tabs":".mp-"+mode);
     }
    }
    for(const [t] of TABS)if(!["News","Elections"].includes(t))check(t,shell,"main.view");
   }
   return {seen,findings,stable:state===saveText(),sameQuarter:G.n.q===before};
  },fs.readFileSync(process.env.LEGACY,"utf8"));
  console.log(JSON.stringify({data,errors},null,2));assert.deepEqual(errors,[]);assert.deepEqual(data.findings,[]);assert.ok(data.stable);
 }finally{await b.close()}
})()
