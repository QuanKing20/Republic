"use strict";
// CH42 audit. node audit.cjs <gameRoot> <axe.min.js> <outDir>   (NODE_PATH must include playwright)
// Part 1 creator: variants off/A/B x 6 settings x 7 states (unselected + six steps), real clicks. Axe, sideways overflow, small targets,
//   clipped content inside the form, Tab order stops and visible focus rings, plus functional checks (portrait select, step, back, route, same final data).
// Part 2 information: off vs R, citizen and office holder x 6 settings x Office/People/Stories. Axe, overflow, and an information-retention check:
//   every text line the V8.1 screen showed must still exist in the DOM of R (visible or inside a disclosed fold); disclosed lines are counted separately.
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),axeSrc=fs.readFileSync(process.argv[3],"utf8"),out=process.argv[4];fs.mkdirSync(out,{recursive:true});
const SIZES=[[1280,720,1],[1440,900,1],[1920,1080,1],[2560,1600,1],[640,360,2,"1280x720@200%"],[720,450,2,"1440x900@200%"]];
const url=(q)=>pathToFileURL(root+"/index.html").href+q;
const axeRun=(p,sel)=>p.evaluate(async s=>{const ax=await axe.run(document.querySelector(s),{runOnly:["wcag2a","wcag2aa","wcag22aa"]});return{violations:ax.violations.map(x=>x.id+":"+x.nodes.length),incomplete:ax.incomplete.map(x=>x.id+":"+x.nodes.length)}},sel);
const geom=(p,sel)=>p.evaluate(s=>{const m=document.querySelector(s);
 const side=document.documentElement.scrollWidth>innerWidth+1||[...m.querySelectorAll("*")].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1&&getComputedStyle(e).position!=="fixed"}).length>0;
 const small=[...m.querySelectorAll("button,a[href],input,select,[role=tab]")].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.height<24||r.width<24)&&!e.disabled}).length;return{side,small}},sel);
async function tabs(p,scope){await p.evaluate(()=>{document.activeElement&&document.activeElement.blur()});const seen=[];let noRing=0;
 for(let i=0;i<60;i++){await p.keyboard.press("Tab");const f=await p.evaluate(sc=>{const e=document.activeElement;if(!e||e===document.body)return null;const cs=getComputedStyle(e),r=e.getBoundingClientRect();
   return{k:e.tagName+(e.id?"#"+e.id:"")+"|"+((e.getAttribute("aria-label")||e.textContent||e.value||"")+"").trim().slice(0,22),ring:(cs.outlineStyle!=="none"&&parseFloat(cs.outlineWidth)>0)||cs.boxShadow!=="none",inScope:!!e.closest(sc),y:Math.round(r.top),x:Math.round(r.left),vis:r.bottom>0&&r.top<innerHeight}},scope);
  if(!f)break;if(seen.some(s=>s.k===f.k))break;seen.push(f);if(f.inScope&&!f.ring)noRing++;}
 return{stops:seen.filter(s=>s.inScope).length,noRing,offscreen:seen.filter(s=>s.inScope&&!s.vis).length,order:seen.filter(s=>s.inScope).map(s=>s.k).join(" > ").slice(0,400)}}
(async()=>{const b=await chromium.launch({args:["--disable-gpu"]});const creator=[],info=[],func=[];
// ---------- Part 1
for(const v of ["off","A","B"])for(const [w,h,d,zl] of SIZES){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:d,offline:true});const errs=[];p.on("pageerror",e=>errs.push(e.message));
 await p.goto(url("?ch42="+v));await p.waitForTimeout(300);await p.addScriptTag({content:axeSrc});
 await p.evaluate(()=>{MN.v="new";NG=NGD();render()});await p.waitForTimeout(300);
 const rec=async(state)=>{await p.waitForTimeout(250);
  const clip=await p.evaluate(()=>{const s=document.getElementById("stp"),r=s.getBoundingClientRect();return{scrolls:s.scrollHeight>s.clientHeight+2,extra:s.scrollHeight-s.clientHeight}});
  creator.push({variant:v,size:zl||`${w}x${h}`,state,...await geom(p,".op-stage"),...await axeRun(p,".op-stage"),formScrolls:clip.scrolls,formExtraPx:clip.extra,errors:errs.length})};
 await rec("1a-unselected");
 const nextDisabled=await p.evaluate(()=>document.getElementById("wnext").disabled);
 await p.locator("#pfg button.pfo").nth(1).click();
 const sel=await p.evaluate(()=>({pid:NG.app.pid,pressed:document.querySelectorAll('#pfg .pfo[aria-pressed="true"]').length,img:!!document.querySelector("#pv .op-person>img"),nextEnabled:!document.getElementById("wnext").disabled}));
 await rec("1b-selected");
 if(w>=1280&&!zl){const t=await tabs(p,".op-stage");creator.push({variant:v,size:`${w}x${h}`,state:"keyboard-step1",...t});}
 await p.locator("#wnext").click();await rec("2-Identity");
 await p.fill("#ng-nm","Dana Whitfield");await p.evaluate(()=>{const e=document.getElementById("ng-age");e.value=52;e.dispatchEvent(new Event("input",{bubbles:true}))});
 const idAfter=await p.evaluate(()=>({nm:NG.nm,age:NG.age,years:document.querySelectorAll(".ch42-years img,.op-years img").length}));
 await p.locator("#wnext").click();await rec("3-Politics");await p.locator("#wnext").click();await rec("4-Background");await p.locator("#wnext").click();await rec("5-Homestate");await p.locator("#wnext").click();await rec("6-Review");
 const end=await p.evaluate(()=>JSON.stringify({pid:NG.app.pid,nm:NG.nm,age:NG.age,pos:NG.pos,pri:NG.pri,st:NG.st,start:NG.start,bg:NG.bg,step:MN.step}));
 // back / route navigation retains the data
 await p.locator(".op-prev").click();await p.locator(".op-prev").click();await p.locator(".op-prev").click();await p.locator(".op-prev").click();await p.locator(".op-prev").click();
 const back=await p.evaluate(()=>({step:MN.step,pid:NG.app.pid,nm:NG.nm,age:NG.age,selectedShown:document.querySelectorAll('#pfg .pfo.on').length}));
 await p.locator('button[data-k="op-step5"]').click();const route=await p.evaluate(()=>MN.step);
 func.push({variant:v,size:zl||`${w}x${h}`,nextDisabledBeforePortrait:nextDisabled,...sel,identity:idAfter,endState:end,back,routeToReview:route,errors:errs.length});
 await p.close();}
// ---------- Part 2
const boot=st=>`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${st}"});G.intro=0;MN.on=0;`;
const lines=()=>({inner:document.querySelector("main.view").innerText.split("\n").map(s=>s.trim()).filter(s=>s.length>3),all:document.querySelector("main.view").textContent.replace(/\s+/g," ").toLowerCase()});
for(const st of ["citizen","office"])for(const [w,h,d,zl] of SIZES){
 const base={};
 for(const v of ["off","R"]){
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:d,offline:true});const errs=[];p.on("pageerror",e=>errs.push(e.message));
  await p.goto(url(v==="R"?"?ch42i=R":""));await p.waitForTimeout(300);await p.evaluate(boot(st));await p.addScriptTag({content:axeSrc});
  for(const t of ["Office","People","Stories"]){
   await p.evaluate(t=>{tab=t;render()},t);await p.waitForTimeout(400);
   const L=await p.evaluate(lines);const row={start:st,variant:v,size:zl||`${w}x${h}`,tab:t,...await geom(p,"main.view"),...await axeRun(p,"main.view"),errors:errs.length};
   if(v==="off")base[t]=L;else{const miss=base[t].inner.filter(s=>!L.all.includes(s.replace(/\s+/g," ").toLowerCase()));const hidden=base[t].inner.filter(s=>L.all.includes(s.replace(/\s+/g," ").toLowerCase())&&!L.inner.includes(s));
    row.linesInOff=base[t].inner.length;row.missingFromDom=miss.length;row.missingExamples=miss.slice(0,6);row.onlyInsideClosedFold=hidden.length;row.foldExamples=hidden.slice(0,4);}
   info.push(row);}
  await p.close();}
}
fs.writeFileSync(path.join(out,"audit-creator.json"),JSON.stringify(creator,null,1));fs.writeFileSync(path.join(out,"audit-function.json"),JSON.stringify(func,null,1));fs.writeFileSync(path.join(out,"audit-info.json"),JSON.stringify(info,null,1));
const flag=r=>r.side||(r.violations&&r.violations.length)||r.errors||r.noRing;
console.log("creator rows",creator.length,"flagged",creator.filter(flag).length,"| function rows",func.length,"| info rows",info.length,"flagged",info.filter(flag).length);
await b.close()})();
