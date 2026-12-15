const {chromium}=require("playwright");const root=process.argv[2];
const SETUP=`(()=>{newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec('gov',G.me);tab='Executive';render()})()`;
(async()=>{const b=await chromium.launch();
for(const [n,w,h] of [["z100",1280,720],["z200",640,360],["z300",427,240],["z400",320,180]]){const p=await b.newPage({viewport:{width:w,height:h}});
await p.goto("file://"+root+"/index.html");await p.waitForFunction("typeof newGame==='function'");await p.evaluate(SETUP);await p.waitForTimeout(600);
const r=await p.evaluate(()=>{const v=document.querySelector("main.view");const vr=v.getBoundingClientRect();const fx=[];document.querySelectorAll("*").forEach(e=>{const s=getComputedStyle(e);if((s.position==="fixed"||s.position==="sticky")&&e.getClientRects().length){const r=e.getBoundingClientRect();fx.push(e.tagName+"."+(e.className+"").slice(0,25)+":"+s.position+" y"+Math.round(r.y)+" h"+Math.round(r.height))}});
return{innerH:innerHeight,viewTop:Math.round(vr.top),viewH:Math.round(vr.height),viewVisible:Math.round(Math.max(0,Math.min(innerHeight,vr.bottom)-Math.max(0,vr.top))),bodyScroll:document.scrollingElement.scrollHeight,fx:fx.slice(0,8)}});
console.log(n,JSON.stringify(r));await p.screenshot({path:`/tmp/shots/page-${n}.png`});await p.close()}await b.close()})();
