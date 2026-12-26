"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright-core");
const root=fs.realpathSync(process.env.POLL_ROOT||path.resolve(__dirname,"../desktop-preview"));
(async()=>{const app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:49361});await app.listen();const b=await chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined,args:["--no-sandbox"]});try{
 for(const viewport of [{width:1440,height:900},{width:1280,height:720},{width:1024,height:576}]){
 const p=await b.newPage({viewport}),errors=[];p.on("pageerror",e=>errors.push(e.message));await p.goto(app.url);
 await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Poll QA",start:"office",pri:["edu","hlt"]});MN.on=0;G.intro=0;G.inbox=[];const r=pwRace();G.pw=[{q:G.n.q,p:0,n:400,moe:4.9,nid:65,fav:35,unf:30,job:51,you:30,opp:20,und:5,k:r.k,rk:r.rk,yr:r.yr,ph:r.ph,sc:r.scope,f:[["Poll QA","D",30,1],["Main rival","R",20],["Leading rival","I",45]],accounting:1}];});
 for(const mode of ["A","C","D"]){
 await p.evaluate(m=>{Preview.press=m;PWV=1;tab="News";render();document.querySelector("main.view").scrollTop=0},mode);await p.evaluate(()=>document.fonts.ready);
 const geom=await p.evaluate(()=>{const main=document.querySelector("main.view"),h=main.querySelector("header.scene"),ballot=main.querySelector(".mp-ballot,.ca-ballot"),first=ballot.querySelector(".mp-vote,.ca-vote"),mast=main.querySelector(".mp-mast,.ca-p-mast-gallery,.ca-p-mast-folio");return {hero:h.getBoundingClientRect().height,mast:mast.getBoundingClientRect().height,ballot:ballot.getBoundingClientRect().top,first:first.getBoundingClientRect().top,mainBottom:main.getBoundingClientRect().bottom,overflow:main.scrollWidth-main.clientWidth};});
 assert.equal(geom.overflow,0);console.log(JSON.stringify({viewport,mode,...geom}));
 if(process.env.POLL_DENSITY_SHOTS){fs.mkdirSync(process.env.POLL_DENSITY_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.POLL_DENSITY_SHOTS,viewport.width+"-"+mode+".png")})}
 }assert.deepEqual(errors,[]);await p.close();}
}finally{await b.close();app.server.close();app.server.closeAllConnections()}})().catch(e=>{console.error(e);process.exitCode=1});
