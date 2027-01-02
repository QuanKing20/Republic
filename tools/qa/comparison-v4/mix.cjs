"use strict";
// Render every shell, Elections, Press, Legislature, Executive and Night combination on the consolidated V4 package and check mounting/overflow.
const assert=require("assert/strict"),path=require("path"),fs=require("fs"),{pathToFileURL}=require("url");
const {runToNight}=require("./election-night-fixtures.js");
(async()=>{
 const night=runToNight(1,"OH","D","ush","strong");
 assert.ok(night&&night.save,"real night fixture");
 const b=await require("playwright").chromium.launch({args:["--disable-gpu"]});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},offline:true});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(path.resolve("dist/Comparison/Game/index.html")).href);
  const data=await p.evaluate(({save,nightSave})=>{
   if(!loadText(save))throw Error("load");
   MN.on=0;
   const state=saveText(),before=G.n.q;
   const findings=[],seen={},execSeen={},nightSeen={};
   function check(page,mode,selector){
    tab=page;render();
    const main=document.querySelector("#main-content"),present=!!document.querySelector(selector);
    seen[page]=(seen[page]||0)+1;
    if(!present||main.scrollWidth>main.clientWidth+2)findings.push([Preview.shell,Preview.legislature,page,mode,present,main.scrollWidth-main.clientWidth]);
   }
   const legSel={original:".tabs",M1:".lgs-M1",M2:".lgs-M2",A:'.lgx[data-lg="institutional"]',B:'.lgx[data-lg="operations"]'};
   for(const shell of ["original","A","B"]){
    Preview.shell=shell;
    for(const mode of ["original","A","B","C"]){
     Preview.elections=mode;
     check("Elections",mode,mode==="original"?"header.events-hero,header.scene,main .el-mast":".el-v-"+mode.toLowerCase());
    }
    for(const mode of ["original","A","B"]){
     Preview.press=mode;
     for(const k of ["led","her","dis","poll"]){
      NWS=k==="poll"?"led":k;PWV=+(k==="poll");
      check("News",mode,mode==="original"?".press-tabs":".mp-"+mode);
     }
    }
    for(const leg of ["original","M1","M2","A","B"]){
     Preview.legislature=leg;
     check("Legislature",leg,legSel[leg]);
    }
    Preview.legislature="A";
    for(const [t] of TABS)if(!["News","Elections","Legislature","Executive"].includes(t))check(t,shell,"main.view");
   }
   const stable=state===saveText(),sameQuarter=G.n.q===before;
   // Controlled governor fixture for every shell × Executive Original/A/B combination.
   newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
   G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;
   const execState=saveText(),execQ=G.n.q;
   for(const shell of ["original","A","B"]){
    Preview.shell=shell;
    for(const mode of ["original","a","b"]){
     Preview.executive=mode;tab="Executive";render();
     const main=document.querySelector("#main-content"),xg=main&&main.querySelector(".xg");
     const ok=mode==="original"?!xg&&!!main.querySelector(".xhero"):mode==="a"?!!main.querySelector('.xg-a[data-xg="a"]'):!!main.querySelector('.xg-b[data-xg="b"]');
     const st=ST.exg==="a"||ST.exg==="b"?ST.exg:"";
     const alerts=main?main.querySelectorAll('[role="alert"]').length:0;
     const key=shell+":"+mode;execSeen[key]=(execSeen[key]||0)+1;
     if(!ok||alerts||main.scrollWidth>main.clientWidth+2||st!==(mode==="original"?"":mode)||(mode!=="original"&&ST.ex2))
      findings.push([shell,"executive",mode,ok,alerts,main.scrollWidth-main.clientWidth,st,ST.ex2]);
    }
   }
   const execStable=execState===saveText(),execSameQuarter=G.n.q===execQ;
   // Real night fixture for every shell × Night Original/A/B combination.
   const r0=render;render=function(){};
   try{if(!loadText(nightSave))throw Error("night load");G.en.seen=0;G.en.t=99;MN.on=0;}finally{render=r0}
   const nightState=saveText(),nightQ=G.n.q;
   for(const shell of ["original","A","B"]){
    Preview.shell=shell;
    for(const mode of ["original","A","B"]){
     Preview.night=mode;tab="Elections";render();
     if(typeof ENT!=="undefined"&&ENT){clearInterval(ENT);ENT=null;}
     const n=document.querySelector(".night");
     const ok=mode==="original"?!!n&&n.classList.contains("broadcast-night")&&!n.hasAttribute("data-night-variant"):!!n&&n.getAttribute("data-night-variant")===mode;
     const cont=!!n&&!!n.querySelector(".broadcast-result button");
     const overflow=!!n&&(n.scrollWidth>n.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1);
     const alerts=document.querySelectorAll('[role="alert"]').length;
     const key=shell+":"+mode;nightSeen[key]=(nightSeen[key]||0)+1;
     if(!ok||!cont||overflow||alerts)findings.push([shell,"night",mode,ok,cont,overflow,alerts]);
    }
   }
   const nightStable=nightState===saveText(),nightSameQuarter=G.n.q===nightQ;
   return {seen,execSeen,nightSeen,findings,stable,sameQuarter,execStable,execSameQuarter,nightStable,nightSameQuarter};
  },{save:fs.readFileSync(process.env.LEGACY,"utf8"),nightSave:night.save});
  const out={schema:"federalis-graphics-comparison-v4",data,errors};
  if(process.env.LOG)fs.writeFileSync(process.env.LOG,JSON.stringify(out,null,2)+"\n");
  console.log(JSON.stringify(out,null,2));
  assert.deepEqual(errors,[]);assert.deepEqual(data.findings,[]);assert.ok(data.stable);assert.ok(data.sameQuarter);
  assert.ok(data.execStable);assert.ok(data.execSameQuarter);assert.ok(data.nightStable);assert.ok(data.nightSameQuarter);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
