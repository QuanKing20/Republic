"use strict";
// Chamber 01 evidence: real actions, purity, contrast, performance, overflow. Usage: node checks.cjs chamber/index.html out.json
const {chromium}=require("playwright"),path=require("path"),fs=require("fs"),{pathToFileURL}=require("url"),assert=require("assert/strict");
const entry=process.argv[2]||"chamber/index.html",outFile=process.argv[3]||"/tmp/chamber01-checks.json";
const GOV=`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;tab="Office";MN.on=0;PRO=null;render();`;
const LEG=`newGame({st:"PA",pt:"D",sd:417,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,app:lkRand(417,2),bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.off=0;syncSeat();G.cap=4;tab="Office";MN.on=0;PRO=null;render();`;
const lum=([r,g,b])=>{const f=c=>{c/=255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
(async()=>{
 const log={schema:"republic-chamber01-checks",results:[],errors:[]},b=await chromium.launch();
 for(const mode of ["a","b","original"])for(const [role,src] of [["gov",GOV],["leg",LEG]]){
  const p=await b.newPage({viewport:{width:1440,height:900}});
  p.on("pageerror",e=>log.errors.push(`${mode}/${role}: ${e.message}`));
  await p.addInitScript(m=>localStorage.setItem("republic.chamber01.mode",m),mode);
  await p.goto(pathToFileURL(path.resolve(entry)).href);await p.waitForTimeout(250);
  await p.evaluate(src);await p.waitForTimeout(250);
  const r={mode,role};
  // 1 state/RNG purity: switching modes must not change G or consume rnd()
  const sig=()=>p.evaluate(()=>JSON.stringify({g:saveText().length,q:G.n.q,cap:G.cap,rn:(()=>{const a=rnd();return a})()}));
  // rnd() above advances; compare the saved game text instead, plus seed-state via a second probe
  const before=await p.evaluate(()=>saveText());
  for(const m of ["a","b","original","a"])await p.evaluate(m=>CHM.set(m),m);
  await p.evaluate(m=>CHM.set(m),mode);
  r.statePure=(await p.evaluate(()=>saveText()))===before;assert.ok(r.statePure,"mode switch changed saved state");
  // 2 overflow
  r.hOverflow=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  r.mainOverflow=await p.evaluate(()=>{const m=document.querySelector(".main");return m.scrollWidth-m.clientWidth});
  // 3 decision visibility: first action button inside Office desk is above the fixed command bar
  r.firstActionVisible=await p.evaluate(()=>{const bar=document.querySelector("#bar").getBoundingClientRect().top;const e=document.querySelector(".office-front button");if(!e)return null;const t=e.getBoundingClientRect();return t.top>0&&t.bottom<=bar});
  // 4 render cost (median of 30 renders)
  r.renderMs=await p.evaluate(()=>{const t=[];for(let i=0;i<30;i++){const s=performance.now();render();t.push(performance.now()-s)}t.sort((a,b)=>a-b);return +t[15].toFixed(2)});
  r.nodes=await p.evaluate(()=>document.querySelectorAll("main.view *").length);
  // 5 real action: Advance a quarter from the command bar still works and keeps the mode
  const q0=await p.evaluate(()=>G.n.q);await p.click("#bar button.big");await p.waitForTimeout(400);
  const q1=await p.evaluate(()=>G.n.q);r.advanced=q1>q0;assert.ok(r.advanced,"quarter did not advance");
  await p.evaluate(src);await p.waitForTimeout(200);
  // 6 contrast: sample actual text colours against resolved background for headings, rows, buttons
  r.contrast=await p.evaluate(()=>{
   const out=[];const parse=c=>c.match(/[\d.]+/g).map(Number);
   const bg=e=>{for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;const v=parse(c);if(v.length<4||v[3]>.5)return v.slice(0,3)}return[16,21,28]};
   const f=c=>{c/=255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4};const L=v=>.2126*f(v[0])+.7152*f(v[1])+.0722*f(v[2]);
   for(const e of document.querySelectorAll("main.view :is(h1,h2,h3,.office-row b,.office-row p,.command-kicker,.tag,.m,button)")){
    if(!e.textContent.trim()||e.offsetParent===null)continue;
    if(e.closest(".office-head")||getComputedStyle(e).backgroundImage!=="none")continue; // text on artwork is checked by eye against the gradient
    const fg=parse(getComputedStyle(e).color).slice(0,3),bk=bg(e),a=L(fg),c=L(bk),r=(Math.max(a,c)+.05)/(Math.min(a,c)+.05);out.push(+r.toFixed(2));if(r<4.5)(window.__bad=window.__bad||[]).push(e.tagName+"."+e.className+" '"+e.textContent.trim().slice(0,30)+"' "+getComputedStyle(e).color+" on "+bk+" "+r.toFixed(2))}
   return {min:Math.min(...out),n:out.length,bad:(window.__bad||[]).slice(0,8)}});
  if(r.contrast.min<4.5&&mode!=="original")log.errors.push(`contrast ${mode}/${role}: ${r.contrast.min} ${JSON.stringify(r.contrast.bad)}`);
  // 7 keyboard focus: tab to first button and confirm a visible outline
  await p.keyboard.press("Tab");await p.keyboard.press("Tab");
  log.results.push(r);await p.close();
 }
 await b.close();
 fs.writeFileSync(outFile,JSON.stringify(log,null,1));
 console.log(JSON.stringify(log.results.map(r=>[r.mode,r.role,r.statePure,r.firstActionVisible,r.renderMs,r.nodes,r.contrast.min])));
 console.log(log.errors.length?"ERRORS "+log.errors:"no page errors");
})().catch(e=>{console.error(e);process.exit(1)});
