"use strict";
// Independent review of the Legislature off-screen content-visibility optimization:
// keyboard focus reveal, AX-tree semantics while off-screen, scroll/late layout stability, p95 and full interaction cost.
const assert=require("assert/strict"),fs=require("fs"),path=require("path"),{pathToFileURL}=require("url");
const root=path.resolve(process.argv[2]||"dist/Comparison/Game");
function fixture(){
 newGame({st:"PA",pt:"D",sd:417,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,app:lkRand(417,2),bg:"teacher",pri:["edu","hlt"],start:"office"});
 G.intro=0;G.off=0;syncSeat();G.cap=4;G.inbox=[];MN.on=0;PRO=null;G.cash=120;G.bud=120;
 const ch=pch(),others=members(ch).filter(m=>!m.P),o1=others[0],o2=others[1];
 let b=mkB("Rural Broadband Act",[{t:"sp",k:"inf",d:60,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="committee";
 b=mkB("Clean Schools Bond Act",[{t:"sp",k:"edu",d:48,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";
 b=mkB("Water Systems Bond Act",[{t:"sp",k:"inf",d:70,o:1}],{id:o1.id,p:o1.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";chamberVote(b,ch,b.ver[ch]||b.p,"passage");
 b=mkB("Small Business Relief Act",[{t:"sp",k:"tax",d:55,o:0}],{id:o2.id,p:o2.p},h0(),G.bid++);fileBill(b,ch,false);b.st="committee";
 G.arch=[];for(let i=0;i<12;i++)G.arch.push({id:900+i,t:"Archived Bill "+i,st:"done",sp:{id:o1.id,p:o1.p},why:"Recorded for the benchmark fixture.",q0:"Q1 2026",ch,org:ch,slim:1});
 tab="Legislature";CHV=ch;HM="party";
}
const med=a=>{a.sort((x,y)=>x-y);return +a[Math.floor(a.length/2)].toFixed(2)};
const pct=(a,p)=>{const s=a.slice().sort((x,y)=>x-y);return +s[Math.min(s.length-1,Math.floor(s.length*p))].toFixed(2)};
async function reviewDesign(p,design,cd){
 const rec={design};
 // Install the fixture and confirm the design marker.
 await p.evaluate(({fn,design})=>{const run=(0,eval)("("+fn+")");run();Preview.legislature=design;tab="Legislature";CHV="SH";render();if(typeof ENT!=="undefined"){clearInterval(ENT);ENT=null;}},{fn:fixture.toString(),design});
 await p.waitForTimeout(150);
 // 1. Screen-reader semantics while content is off-screen at the top of the page.
 const offscreen=await p.evaluate(()=>{
  const main=document.querySelector(".main");if(main)main.scrollTop=0;
  return [...document.querySelectorAll(".lgx .lgx-panel")].map((el,i)=>{const body=el.querySelector(":scope > :not(summary)");return {i,cls:el.className,head:(el.querySelector("summary")||el.querySelector("h2")||el).textContent.trim().slice(0,60),top:Math.round(el.getBoundingClientRect().top),cv:getComputedStyle(el).contentVisibility,bodyCv:body?getComputedStyle(body).contentVisibility:null};});
 });
 const directCount=await p.evaluate(()=>document.querySelectorAll(".lgx .lgx-panel > summary").length);
 const axMissing=[];const summaries=[];
 for(let i=0;i<directCount;i++){
  const {result}=await cd.send("Runtime.evaluate",{expression:`document.querySelectorAll(".lgx .lgx-panel > summary")[${i}]`});
  const {node}=await cd.send("DOM.describeNode",{objectId:result.objectId});
  const {nodes}=await cd.send("Accessibility.queryAXTree",{backendNodeId:node.backendNodeId});
  const live=nodes.filter(n=>!n.ignored);
  const name=live.map(n=>n.name&&n.name.value).filter(Boolean)[0]||"";
  summaries.push({name:name.slice(0,60),exposed:live.length>0});
  if(!live.length)axMissing.push([i,name.slice(0,60)]);
 }
 rec.panels=directCount;rec.offscreenPanels=offscreen.filter(x=>x.top>=720).length;rec.contentVisibility=offscreen[0]?.cv||null;rec.bodyContentVisibility=offscreen[0]?.bodyCv||null;rec.summaries=summaries;rec.axMissing=axMissing;
 assert.equal(summaries.length,directCount,"every panel has one direct summary in the review");
 assert.deepEqual(axMissing,[],"all panel summaries remain in the accessibility tree before scrolling");
 // 2. Keyboard focus sequence: walk every reachable tab stop inside .lgx and confirm each off-screen control is revealed.
 await p.evaluate(()=>{const main=document.querySelector(".main");if(main)main.scrollTop=0;});
 const expectedFocus=await p.evaluate(()=>{
  const root=document.querySelector(".lgx");if(!root)return 0;let n=0;
  for(const el of root.querySelectorAll("button,select,input,textarea,a[href],summary,[tabindex]")){
   if(el.disabled||el.tabIndex<0)continue;
   let hidden=false;
   for(let p=el.parentElement;p;p=p.parentElement){if(p.tagName==="DETAILS"&&!p.open){if(!(el.tagName==="SUMMARY"&&el.parentElement===p)){hidden=true;break;}}}
   if(hidden)continue;
   const cs=getComputedStyle(el);if(cs.visibility==="hidden"||cs.display==="none")continue;
   if(el.getClientRects().length===0)continue;
   el.setAttribute("data-cv-stop",String(n++));
  }
  return n;
 });
 await p.evaluate(()=>{const el=document.querySelector('.lgx [data-cv-stop="0"]');if(el)el.focus();});
 const initialOffscreen=Object.fromEntries(offscreen.filter(x=>x.top>=720).map(x=>[x.cls,1]));
 async function probeFocus(){
  return p.evaluate(initialCls=>{
   const a=document.activeElement;if(!a)return null;
   const panel=a.closest(".lgx .lgx-panel");const inLgx=!!a.closest(".lgx");const mark=a.getAttribute("data-cv-stop");
   if(!inLgx||mark==null)return {inLgx:false};
   const rect=a.getBoundingClientRect();const cs=getComputedStyle(a);
   const hit=document.elementFromPoint(Math.min(innerWidth-1,Math.max(0,(rect.left+rect.right)/2)),Math.min(innerHeight-1,Math.max(0,(rect.top+rect.bottom)/2)));
   return {inLgx:true,mark,tag:a.tagName,cls:String(a.className||"").slice(0,40),text:String(a.textContent||a.getAttribute("aria-label")||"").trim().slice(0,30),panel:panel?panel.className:"",wasOffscreen:panel?!!(initialCls[panel.className]):false,visible:rect.width>0&&rect.height>0&&rect.bottom>0&&rect.top<innerHeight&&rect.right>0&&rect.left<innerWidth,hit:!!(hit&&(hit===a||a.contains(hit)||hit.contains(a))),outline:cs.outlineStyle!=="none"||cs.boxShadow!=="none",rectTop:Math.round(rect.top),rectBottom:Math.round(rect.bottom),scrollTop:document.querySelector(".main")?.scrollTop||0};
  },initialOffscreen);
 }
 const focusStops=[];const visited=new Set();let cycle=false,escaped=false;
 const first=await probeFocus();
 if(first&&first.inLgx){visited.add(first.mark);focusStops.push(first);}
 for(let i=0;i<800&&visited.size<expectedFocus;i++){
  await p.keyboard.press("Tab");
  const s=await probeFocus();
  if(!s||!s.inLgx){escaped=true;break;}
  if(visited.has(s.mark)){cycle=true;break;}
  visited.add(s.mark);focusStops.push(s);
 }
 rec.focusableCount=expectedFocus;rec.focusStops=focusStops.length;rec.focusEscaped=escaped;rec.focusCycleRepeated=cycle;
 rec.focusOffscreenReached=focusStops.filter(s=>s.wasOffscreen&&s.panel).length;
 rec.focusMissing=[...Array(expectedFocus).keys()].map(String).filter(m=>!visited.has(m)).slice(0,20);
 rec.focusUnvisited=await p.evaluate(ms=>ms.map(m=>{const el=document.querySelector(`[data-cv-stop="${m}"]`);return el?[m,el.tagName,String(el.className||"").slice(0,40),el.textContent.trim().slice(0,30),el.closest("details:not([open])")?.className||""]:[m,"gone"]}),rec.focusMissing);
 rec.focusFailures=focusStops.filter(s=>!s.visible||!s.hit||!s.outline);
 assert.ok(focusStops.length>0,"keyboard reaches legislature controls");
 assert.equal(rec.focusFailures.length,0,"every focused control is visible, hit-testable and has a focus indicator");
 assert.ok(rec.focusOffscreenReached>0,"keyboard focus reaches controls in initially off-screen panels and reveals them");
 assert.equal(rec.focusStops,expectedFocus,"the Tab walk covers every reachable focusable control in the Legislature view exactly once "+JSON.stringify({escaped,cycle,first:!!first,missing:rec.focusUnvisited,stops:rec.focusStops,expected:expectedFocus}));
 // Shift+Tab wraps back into the dialog's own controls rather than getting lost in skipped content.
 await p.keyboard.press("Shift+Tab");
 const back=await p.evaluate(()=>({inLgx:!!document.activeElement?.closest(".lgx"),tag:document.activeElement?.tagName}));
 rec.shiftTab={...back};assert.ok(back.inLgx,"Shift+Tab stays inside the Legislature view");
 // 3. Scrolling/late layout: scroll top->bottom in steps, measuring layout shifts, scroll height changes and step time.
 await p.evaluate(()=>{
  window.__cls=0;window.__cvEvents=0;window.__shifts=[];
  if(window.__obs)window.__obs.disconnect();
  try{window.__obs=new PerformanceObserver(list=>{for(const e of list.getEntries()){if(!e.hadRecentInput){window.__cls+=e.value;window.__shifts.push({value:e.value,t:+e.startTime.toFixed(1)});}}});window.__obs.observe({type:"layout-shift",buffered:false});}catch(e){}
  document.querySelectorAll(".lgx .lgx-panel").forEach(el=>{if(el.__cvHandler)el.removeEventListener("contentvisibilityautostatechange",el.__cvHandler);el.__cvHandler=()=>{window.__cvEvents++;};el.addEventListener("contentvisibilityautostatechange",el.__cvHandler);});
  const main=document.querySelector(".main");if(main)main.scrollTop=0;
 });
 await p.waitForTimeout(100);
 const mainInfo=await p.evaluate(()=>({max:Math.max(0,document.querySelector(".main").scrollHeight-document.querySelector(".main").clientHeight),height:document.querySelector(".main").scrollHeight}));
 const step=Math.max(180,Math.floor(mainInfo.max/14));
 const scrollSteps=[];let lastH=mainInfo.height;
 for(let y=0;y<=mainInfo.max+step;y+=step){
  const r=await p.evaluate(async({y})=>{
   const main=document.querySelector(".main");const t0=performance.now();const before=main.scrollHeight;main.scrollTop=y;
   await new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)));
   return {ms:+(performance.now()-t0).toFixed(2),before,after:main.scrollHeight,top:main.scrollTop};
  },{y:Math.min(y,mainInfo.max)});
  scrollSteps.push(r);lastH=r.after;
 }
 await p.waitForTimeout(250);
 const afterScroll=await p.evaluate(()=>({cls:+window.__cls.toFixed(5),cvEvents:window.__cvEvents,shifts:window.__shifts,height:document.querySelector(".main").scrollHeight,max:Math.max(0,document.querySelector(".main").scrollHeight-document.querySelector(".main").clientHeight),mainScroll:document.querySelector(".main").scrollTop}));
 rec.scroll={steps:scrollSteps.length,heightBefore:mainInfo.height,heightAfter:afterScroll.height,heightDelta:afterScroll.height-mainInfo.height,cls:afterScroll.cls,layoutShifts:afterScroll.shifts.length,cvEvents:afterScroll.cvEvents,stepMs:{median:med(scrollSteps.map(x=>x.ms)),p95:pct(scrollSteps.map(x=>x.ms),0.95),max:Math.max(...scrollSteps.map(x=>x.ms))}};
 // 4. Full interaction cost: render, filter change, scroll reveal and panel toggle, enabled vs disabled control.
 async function interactions(){
  return p.evaluate(async()=>{
   const main=document.querySelector(".main");const samples={render:[],scroll:[],filter:[]};
   for(let i=0;i<24;i++){
    tab="Legislature";if(main)main.scrollTop=0;
    let t=performance.now();render();void document.body.offsetHeight;samples.render.push(performance.now()-t);
   }
   for(let i=0;i<20;i++){
    const t=performance.now();if(main){main.scrollTop=main.scrollHeight*((i%5)/5);}void document.body.offsetHeight;void main.offsetHeight;samples.scroll.push(performance.now()-t);
   }
   for(let i=0;i<20;i++){
    const next=["party","trust","bills"][i%3];const t=performance.now();HM=next;render();void document.body.offsetHeight;samples.filter.push(performance.now()-t);
   }
   const out={};for(const [k,a] of Object.entries(samples)){a.sort((x,y)=>x-y);out[k]={median:+a[Math.floor(a.length/2)].toFixed(2),p95:+a[Math.min(a.length-1,Math.floor(a.length*.95))].toFixed(2),max:+a[a.length-1].toFixed(2)}}
   out.nodes=document.querySelectorAll("main.view *").length;return out;
  });
 }
 const enabled=await interactions();
 await p.addStyleTag({content:".lgx .lgx-panel > :not(summary){content-visibility:visible!important;contain-intrinsic-size:auto!important}",id:"cv-off"});
 const disabled=await interactions();
 await p.evaluate(()=>document.getElementById("cv-off")?.remove());
 rec.interactions={enabled,disabled};
 // Late layout after filter change while scrolled down.
 rec.filterP95=enabled.filter.p95;
 return rec;
}
(async()=>{
 const browser=await require("playwright").chromium.launch({args:["--disable-gpu","--enable-precise-memory-info"]});
 const out={schema:"federalis-content-visibility-review-v4",chromium:browser.version(),viewport:"1440x900",fixture:"PA seed 417, 203-seat chamber, 4 live bills, 12 archived",designs:{},errors:[]};
 try{
  for(const design of ["A","B"]){
   const p=await browser.newPage({viewport:{width:1440,height:900},offline:true});
   p.setDefaultTimeout(20000);
   p.on("pageerror",e=>out.errors.push(e.message));
   p.on("console",e=>{if(e.type()==="error")out.errors.push(e.text().slice(0,180))});
   p.on("request",r=>{if(/^https?:/.test(r.url()))out.errors.push(r.url())});
   await p.goto(pathToFileURL(path.join(root,"index.html")).href+"?look=dusk");
   const cd=await p.context().newCDPSession(p);
   await cd.send("Accessibility.enable");
   out.designs[design]=await reviewDesign(p,design,cd);
   console.log(design,JSON.stringify({focusStops:out.designs[design].focusStops,axMissing:out.designs[design].axMissing.length,scroll:out.designs[design].scroll,interactions:out.designs[design].interactions.enabled,disabled:out.designs[design].interactions.disabled}));
   await p.close();
  }
  if(process.env.LOG)fs.writeFileSync(process.env.LOG,JSON.stringify(out,null,2)+"\n");
  assert.deepEqual(out.errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
