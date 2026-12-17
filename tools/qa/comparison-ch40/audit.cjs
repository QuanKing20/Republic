"use strict";
// CH40 audit: variants off/A/B x 4 desktop sizes x Office/People/History/Stories (+creator). Records overflow, axe, keyboard, zoom-emulation.
// node audit.cjs <gameRoot> <axe.min.js> <outDir>   (NODE_PATH must include playwright)
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),axeSrc=fs.readFileSync(process.argv[3],"utf8"),out=process.argv[4];
fs.mkdirSync(out,{recursive:true});
const cit=`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"citizen"});G.intro=0;MN.on=0;`;
const SIZES=[[1280,720,1],[1440,900,1],[1920,1080,1],[2560,1600,1.25],[640,360,2,"1280x720@200%"],[720,450,2,"1440x900@200%"]];
const TABS=["Office","People","History","Stories"],VARS=["off","A","B"];
(async()=>{const b=await chromium.launch({args:["--disable-gpu"]});const rows=[];
for(const v of VARS)for(const [w,h,d,zl] of SIZES){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:d,offline:true});const errs=[];p.on("pageerror",e=>errs.push(e.message));
 await p.goto(pathToFileURL(root+"/index.html").href+"?ch40="+v);await p.waitForTimeout(300);await p.evaluate(cit);
 for(const t of TABS){
  await p.evaluate(t=>{tab=t;render()},t);await p.waitForTimeout(350);
  await p.addScriptTag({content:axeSrc}).catch(()=>{});
  const r=await p.evaluate(async()=>{
   const m=document.querySelector("main.view"),sc=document.querySelector(".shell > .main")||document.scrollingElement;
   const side=[...m.querySelectorAll("*")].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1&&getComputedStyle(e).position!=="fixed"}).length;
   const small=[...m.querySelectorAll("button,a[href],input,select,[role=tab]")].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.height<24||r.width<24)}).length;
   const ax=await axe.run(m,{runOnly:["wcag2a","wcag2aa","wcag22aa"]});
   return {side,small,mainText:m.innerText.length,axe:ax.violations.map(x=>x.id+":"+x.nodes.length)};
  });
  // keyboard: tab through main content, count stops until a primary action, check visible focus ring
  await p.evaluate(()=>{document.activeElement&&document.activeElement.blur();document.querySelector("main.view").focus()});
  let stops=0,noRing=0,first="";const seen=new Set();
  for(let i=0;i<40;i++){await p.keyboard.press("Tab");const f=await p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const cs=getComputedStyle(e);const ring=(cs.outlineStyle!=="none"&&parseFloat(cs.outlineWidth)>0)||cs.boxShadow!=="none";return{k:e.tagName+(e.id?"#"+e.id:"")+"|"+(e.textContent||e.getAttribute("aria-label")||"").trim().slice(0,24),ring,inMain:!!e.closest("main.view")}});
   if(!f)break;if(seen.has(f.k))break;seen.add(f.k);stops++;if(f.inMain&&!f.ring)noRing++;if(!first&&f.inMain)first=f.k;}
  rows.push({variant:v,size:zl||`${w}x${h}`,dpr:d,tab:t,...r,kbStops:stops,kbNoRing:noRing,firstMainStop:first,errors:errs.length});
 }
 await p.close();}
fs.writeFileSync(path.join(out,"audit.json"),JSON.stringify(rows,null,1));
const bad=rows.filter(r=>r.side||r.axe.length||r.kbNoRing||r.errors);
console.log("rows",rows.length,"flagged",bad.length);for(const r of bad.slice(0,30))console.log(r.variant,r.size,r.tab,"side",r.side,"axe",r.axe.join(","),"noRing",r.kbNoRing,"err",r.errors);
await b.close()})();
