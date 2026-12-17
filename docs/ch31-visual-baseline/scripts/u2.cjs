const path=require("path"),{pathToFileURL}=require("url"),{chromium}=require("playwright");
const [label,root]=process.argv.slice(2);
const gov=`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;`;
const tabs=["Office","Stories","People","Elections","Legislature","Draft","Laws","Executive","Courts","Justice","State","Economy","Energy","News","History"];
(async()=>{const b=await chromium.launch({args:["--disable-gpu"]});const out={};
for(const [name,w,h] of [["200%-of-1280x720",640,360],["200%-of-1920x1080",960,540]]){
 const p=await(await b.newContext({viewport:{width:w,height:h},offline:true})).newPage();
 await p.goto(pathToFileURL(path.join(root,"index.html")).href+"?look=dusk");await p.waitForTimeout(1000);
 await p.evaluate(e=>{(0,eval)("(function(){"+e+"})")()},gov);const rows=[];
 for(const t of tabs){await p.evaluate(t=>{tab=t;render()},t);await p.waitForTimeout(300);
  rows.push([t,await p.evaluate(()=>{const de=document.documentElement;const m=document.querySelector(".shell > .main")||document.body;const clipped=[...document.querySelectorAll("main *")].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+2&&getComputedStyle(e).position!=="fixed"}).length;return {docOverflowX:de.scrollWidth-de.clientWidth,mainOverflowX:m.scrollWidth-m.clientWidth,pastViewport:clipped}})])}
 out[name]=rows;await p.close()}
// keyboard: tab through 30 stops on Office and report focus indicator presence
const p=await(await b.newContext({viewport:{width:1440,height:900},offline:true})).newPage();await p.goto(pathToFileURL(path.join(root,"index.html")).href+"?look=dusk");await p.waitForTimeout(800);
await p.evaluate(e=>{(0,eval)("(function(){"+e+"})")()},gov);await p.waitForTimeout(400);let noRing=[],total=0;
for(let i=0;i<40;i++){await p.keyboard.press("Tab");const r=await p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const s=getComputedStyle(e);return {n:(e.innerText||e.getAttribute("aria-label")||e.tagName).trim().slice(0,25),ol:s.outlineStyle!=="none"&&parseFloat(s.outlineWidth)>0,bs:s.boxShadow!=="none"}});if(!r)continue;total++;if(!r.ol&&!r.bs)noRing.push(r.n)}
out.keyboard={tabStops:total,noVisibleRingByOutlineOrShadow:noRing};
console.log(label,JSON.stringify(out));await b.close()})();
