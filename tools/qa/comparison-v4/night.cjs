"use strict";
// Election Night Original/A/B gameplay gate on the built V4 package: real scenarios, live count, skip,
// continue, win/loss/primary/EV, keyboard focus, save + next-quarter equivalence, 4 sizes/DPR and timing.
const assert=require("assert/strict"),fs=require("fs"),path=require("path"),{pathToFileURL}=require("url");
const fx=require("./election-night-fixtures.js");
const url=pathToFileURL(path.resolve("dist/Comparison/Game/index.html")).href;
const SCENARIOS={
 seatWin:[1,"OH","D","seat","strong"],seatLoss:[2,"OH","D","seat","none"],
 houseWin:[1,"OH","D","ush","strong"],houseLoss:[12,"OH","D","ush","modest"],
 govWin:[1,"VT","D","gov","strong"],senateWin:[1,"OH","D","uss","strong"],
 presWin:[1,"OH","D","pres","strong"],presLoss:[3,"OH","D","pres","none"],
 primaryLoss:[4,"OH","D","pres","none"],uncontested:[1,"OH","D","seat","modest"]
};
const fixtures={};
for(const [name,args] of Object.entries(SCENARIOS)){
 const r=fx.runToNight(...args);if(!r||!r.en)throw Error("fixture unavailable: "+name);fixtures[name]=r;
}
const nd=fx.newGame("OH","D",42);nd.run("render=function(){}");const noDataSave=nd.run("saveText()");
const med=a=>{a.sort((x,y)=>x-y);return +a[Math.floor(a.length/2)].toFixed(2)};
const pct=(a,p)=>{const s=a.slice().sort((x,y)=>x-y);return +s[Math.min(s.length-1,Math.floor(s.length*p))].toFixed(2)};
const f1=v=>Number(v).toFixed(1);
function noBad(text,label){assert.doesNotMatch(text,/undefined|NaN|\[object Object\]/,label+" must not render undefined/NaN");}
async function mount(p,save,variant,step){
 return p.evaluate(({save,variant,step})=>{
  const r0=render;render=function(){};
  try{
   if(!loadText(save))throw Error("fixture rejected");
   if(G.en){G.en.seen=0;if(step==="final")G.en.t=99;else if(step!=null)G.en.t=Number(step);}
   tab="Elections";PRO=null;HLP=0;MNU=0;MN.on=0;Preview.night=variant;
  }finally{render=r0}
  render();
  if(typeof ENT!=="undefined"&&ENT){clearInterval(ENT);ENT=null;}
  return saveText();
 },{save,variant,step});
}
async function snap(p){
 return p.evaluate(()=>{
  const n=document.querySelector(".night");if(!n)return {present:false,count:document.querySelectorAll(".night").length};
  const btn=n.querySelector(".broadcast-result button");const adv=n.getAttribute("aria-describedby");
  const rect=btn?btn.getBoundingClientRect():null;
  return {present:true,variant:n.getAttribute("data-night-variant"),classes:n.className,shipped:n.classList.contains("broadcast-night"),
   a:n.classList.contains("nv-a"),b:n.classList.contains("nv-b"),role:n.getAttribute("role"),modal:n.getAttribute("aria-modal"),label:n.getAttribute("aria-label"),
   described:!!(adv&&document.getElementById(adv)),progress:!!n.querySelector('[role="progressbar"]'),map:!!n.querySelector(".usmap"),
   result:!!n.querySelector(".broadcast-result"),next:!!n.querySelector("#election-step"),skip:!!n.querySelector("#election-skip"),cont:!!btn,
   overflow:n.scrollWidth>n.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1,
   buttonAboveFold:rect?rect.top>=0&&rect.bottom<=innerHeight+1:null,
   activeInside:n.contains(document.activeElement),activeText:document.activeElement?String(document.activeElement.textContent||"").trim().slice(0,30):"",
   text:n.innerText,raw:n.textContent,htmlLen:n.innerHTML.length,nodes:n.querySelectorAll("*").length};
 });
}
async function mountAndSnap(p,save,variant,step){await mount(p,save,variant,step);return snap(p);}
(async()=>{
 const b=await require("playwright").chromium.launch({args:["--disable-gpu","--enable-precise-memory-info"]});
 const out={schema:"federalis-graphics-comparison-night-v4",chromium:b.version(),scenarios:{},interactions:{},keyboard:{},saveEquivalence:{},viewport:{},performance:{},errors:[]},errors=out.errors;
 try{
  const p=await b.newPage({viewport:{width:1440,height:900},offline:true});
  p.setDefaultTimeout(20000);
  p.on("pageerror",e=>errors.push("night pageerror: "+e.message));
  p.on("console",e=>{if(e.type()==="error")errors.push("night console: "+e.text().slice(0,180))});
  p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(url+"?look=dusk");
  // Original delegates to the shipped overlay; no-data renders nothing; both variants keep dialog semantics.
  let s=await mountAndSnap(p,fixtures.houseWin.save,"original","final");
  assert.ok(s.present&&s.shipped&&!s.variant&&!s.a&&!s.b,"Original delegates to shipped night overlay");
  assert.equal(s.role,"dialog");assert.equal(s.modal,"true");assert.equal(s.label,"Election night");assert.ok(s.described);
  assert.ok(s.result&&s.cont&&!s.overflow);
  let text=s.raw;noBad(text,"original final");assert.ok(text.includes(fixtures.houseWin.info.w+" wins"));
  assert.ok(text.includes("Official result"),"original shows official result heading");
  if(fixtures.houseWin.info.cons)assert.ok(text.includes(fixtures.houseWin.info.cons.slice(0,50)),"original shows the real race summary");
  for(const v of ["original","A","B"]){
   s=await mountAndSnap(p,noDataSave,v,"final");
   assert.equal(s.present,false,"no-data night renders nothing for "+v);
  }
  await p.goto(url+"?look=dusk");
  // Live count: Next report, Skip to results, Continue and real state changes for A and B.
  out.interactions.count={};
  for(const v of ["A","B"]){
   let c=await mountAndSnap(p,fixtures.houseWin.save,v,0);
   assert.ok(c.present&&!c.shipped&&c.variant===v&&c.next&&c.skip&&!c.cont&&c.progress,"counting controls "+v);
   assert.equal(c.overflow,false,v+" counting no overflow");
   noBad(c.raw,v+" counting");
   await p.locator("#election-step").click();await p.waitForTimeout(60);
   assert.equal(await p.evaluate(()=>G.en.t),1,v+" Next report advances one batch");
   const note1=await p.evaluate(()=>{const en=G.en,fr=en.fr[0];return {note:fr&&fr.note||"",pct:Math.round(fr.pct),variant:document.querySelector(".night")?.getAttribute("data-night-variant")};});
   assert.equal(note1.variant,v);
   const countText=await p.evaluate(()=>{const n=document.querySelector(".night");return n?n.textContent:"";});
   if(note1.note)assert.ok(countText.includes(note1.note),v+" shows the real batch note");
   await p.locator("#election-step").click();await p.waitForTimeout(60);
   assert.equal(await p.evaluate(()=>G.en.t),2,v+" Next report advances again");
   await p.locator("#election-skip").click();await p.waitForTimeout(120);
   assert.equal(await p.evaluate(()=>G.en.t),99,v+" Skip jumps to final");
   c=await snap(p);
   assert.ok(c.result&&c.cont&&!c.next&&!c.skip,v+" final controls");
   assert.ok(c.raw.includes(fixtures.houseWin.info.w+" wins"),v+" real winner");
   assert.ok(c.raw.includes("You won this race."),v+" real personal win");
   if(v==="B")assert.ok(c.raw.includes("Victory"),"B victory verdict");
   if(v==="A")assert.ok(c.text.includes("FINAL"),"A final stamp");
   assert.ok(c.raw.includes(f1(fixtures.houseWin.info.myShare)+"%"),v+" real final share");
   await p.locator(".broadcast-result button").click();await p.waitForTimeout(80);
   const closed=await p.evaluate(()=>({seen:G.en?G.en.seen:null,night:!!document.querySelector(".night"),tab}));
   assert.equal(closed.seen,1,v+" Continue marks the night seen");assert.equal(closed.night,false,v+" Continue closes overlay");assert.equal(closed.tab,"Elections",v+" returns to Elections");
   out.interactions.count[v]={note1:note1.note,pct:note1.pct,skip:99};
   await p.goto(url+"?look=dusk");
  }
  // Win / loss / primary defeat / uncontested / other offices / presidential EV.
  out.scenarios={};
  for(const name of ["seatWin","seatLoss","houseWin","houseLoss","primaryLoss","uncontested","govWin","senateWin","presWin","presLoss"]){
   const f=fixtures[name],info=f.info;const rec={};
   for(const v of ["A","B"]){
    const st=await mountAndSnap(p,f.save,v,"final");
    assert.ok(st.present&&st.variant===v&&st.result,"scenario "+name+" "+v+" renders");
    assert.equal(st.overflow,false,name+" "+v+" no overflow");
    noBad(st.raw,name+" "+v);
    assert.ok(st.raw.includes(info.w+" wins"),name+" "+v+" real winner");
    assert.ok(st.raw.includes(String(info.title||"")),name+" "+v+" real title");
    if(info.mine&&info.myShare!=null){
     assert.ok(st.raw.includes(f1(info.myShare)+"%"),name+" "+v+" real share");
     if(info.w===info.me)assert.ok(st.raw.includes("You won this race."),name+" "+v+" win");
     else assert.ok(st.raw.includes("You lost this race."),name+" "+v+" loss");
    }
    if(name==="seatLoss"||name==="houseLoss"||name==="presLoss"){assert.ok(st.raw.includes("You lost this race."),name+" "+v+" defeat");if(v==="B")assert.ok(st.raw.includes("Defeat"),name+" B defeat tag");}
    if(name==="primaryLoss"){
     assert.match(st.raw,/eliminated in the primary/i,name+" "+v+" primary defeat");
     assert.ok(!st.raw.includes("Your final share was"),name+" "+v+" no fabricated November share");
     if(v==="B"){assert.ok(st.raw.includes("Primary defeat"),"B primary defeat tag");assert.ok(st.raw.includes("Eliminated in the primary"),"B eliminated status");}
    }
    rec[v]={winner:info.w,share:info.myShare??null,cons:(info.cons||"").slice(0,80)};
   }
   if(name==="presWin"||name==="presLoss"){
    const en=f.en,ev=en.ev;
    const a=await mountAndSnap(p,f.save,"A","final");
    assert.ok(a.raw.includes("270 to win"),name+" A EV target");assert.ok(a.raw.includes(String(ev.D)),name+" A real D EV");assert.ok(a.raw.includes(String(ev.R)),name+" A real R EV");
    assert.ok(a.raw.includes("National popular vote"),name+" A national popular vote");
    assert.ok(a.raw.includes(en.close[0]),name+" A real close state");
    const bf=await mountAndSnap(p,f.save,"B","final");
    const bTable=await p.evaluate(()=>!!document.querySelector('.night table[aria-label="Final electoral and popular vote"]'));
    assert.ok(bf.raw.includes("Electoral performance"),name+" B performance");assert.ok(bTable,name+" B EV table");
    assert.ok(bf.raw.includes(String(ev.D))&&bf.raw.includes(String(ev.R)),name+" B real EV counts");
    assert.ok(bf.raw.includes(en.close[0]),name+" B real close state");
    const midA=await mountAndSnap(p,f.save,"A",5);
    assert.ok(midA.map,name+" A mid count uses real US map");
    assert.ok(midA.raw.includes("Latest state calls")&&midA.raw.includes("Closest called states"),name+" A mid lists state calls");
    assert.ok(midA.raw.includes(String(en.fr[4].ev.D)),name+" A mid real EV");
    const midB=await mountAndSnap(p,f.save,"B",5);
    assert.ok(!midB.map,name+" B uses tables, no map");
    assert.ok(midB.raw.includes("Electoral votes called")&&midB.raw.includes("Showing the latest 6 of"),"B mid latest-six table");
   }
   out.scenarios[name]=rec;
  }
  await p.goto(url+"?look=dusk");
  // Keyboard focus trap, wrap, and focus handoff after the last report.
  for(const v of ["A","B"]){
   await mount(p,fixtures.houseWin.save,v,0);
   let st=await snap(p);
   assert.ok(st.activeInside,v+" counting focus starts inside night");
   let stays=true;
   for(let i=0;i<6;i++){await p.keyboard.press("Tab");const a=await p.evaluate(()=>{const n=document.querySelector(".night");return {inside:!!n&&n.contains(document.activeElement),tag:document.activeElement?.tagName,text:(document.activeElement?.textContent||"").trim().slice(0,24)}});if(!a.inside)stays=false;}
   for(let i=0;i<3;i++){await p.keyboard.press("Shift+Tab");const a=await p.evaluate(()=>{const n=document.querySelector(".night");return {inside:!!n&&n.contains(document.activeElement)}});if(!a.inside)stays=false;}
   assert.ok(stays,v+" Tab/Shift+Tab stay inside .night dialog");
   const nFrames=fixtures.houseWin.en.fr.length;
   await mount(p,fixtures.houseWin.save,v,nFrames-1);
   assert.ok((await snap(p)).next,v+" at penultimate batch");
   await p.locator("#election-step").click();await p.waitForTimeout(100);
   st=await snap(p);
   assert.ok(st.result&&st.cont,v+" final after last report");
   assert.ok(st.activeInside&&/Continue/i.test(st.activeText),v+" focus moves to Continue after final report");
   out.keyboard[v]={wrap:true,finalFocus:st.activeText};
  }
  // Render purity and save + next-quarter equivalence across Original/A/B.
  const eq={};
  for(const v of ["original","A","B"]){
   const rec=await p.evaluate(({save,variant})=>{
    const r0=render;render=function(){};
    let before,after;
    try{
     if(!loadText(save))throw Error("fixture rejected");
     G.en.seen=0;G.en.t=99;tab="Elections";MN.on=0;Preview.night=variant;
     before=saveText();render=r0;render();
     if(typeof ENT!=="undefined"&&ENT){clearInterval(ENT);ENT=null;}
     after=saveText();
    }finally{render=r0}
    return {before,after};
   },{save:fixtures.houseWin.save,variant:v});
   assert.equal(rec.before,rec.after,v+" night render is state-pure");
   await p.locator(".broadcast-result button").click();await p.waitForTimeout(80);
   const closed=await p.evaluate(()=>saveText());
   const next=await p.evaluate(()=>{G.inbox=[];tick(1);return saveText()});
   eq[v]={closedLen:closed.length,nextLen:next.length,closed,next};
  }
  assert.equal(eq.A.closed,eq.original.closed,"A close save equals Original");
  assert.equal(eq.B.closed,eq.original.closed,"B close save equals Original");
  assert.equal(eq.A.next,eq.original.next,"A next quarter save equals Original");
  assert.equal(eq.B.next,eq.original.next,"B next quarter save equals Original");
  out.saveEquivalence={original:{closedLen:eq.original.closedLen,nextLen:eq.original.nextLen},A:{sameClosed:true,sameNext:true},B:{sameClosed:true,sameNext:true}};
  await p.close();
  // Four sizes/DPR layout and reachability.
  for(const [w,h,dpr] of [[1280,720,1],[1440,900,1],[1920,1080,1],[2560,1600,1.25]]){
   const q=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:dpr,offline:true});
   q.setDefaultTimeout(15000);
   q.on("pageerror",e=>errors.push(`night ${w}: ${e.message}`));
   q.on("console",e=>{if(e.type()==="error")errors.push(`night ${w}: ${e.text().slice(0,180)}`)});
   q.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   await q.goto(url+"?look=dusk");
   const rec={};
   for(const [name,fixture,step,variants] of [["houseWin",fixtures.houseWin,"final",["original","A","B"]],["presWin",fixtures.presWin,"final",["original","A","B"]],["presWin",fixtures.presWin,4,["A","B"]]]){
    for(const v of variants){
     let st=await mountAndSnap(q,fixture.save,v,step);
     if(step==="final"){await q.waitForTimeout(450);st=await snap(q);}
     const label=`${w} ${name} step=${step} ${v}`;
     assert.ok(st.present&&!st.overflow,label+" no overflow");
     assert.equal(st.overflow,false,label+" horizontal overflow");
     noBad(st.raw,label);
     assert.ok(st.activeInside,label+" keyboard focus starts inside night");
     if(step==="final"&&variants.includes("original")){
      assert.ok(st.buttonAboveFold,label+" focused Continue fully visible");
      if(v==="B"){await q.locator(".night .broadcast-result button").scrollIntoViewIfNeeded();const vis=await q.evaluate(()=>{const n=document.querySelector(".night"),b=n?.querySelector(".broadcast-result button");if(!n||!b)return false;const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1});assert.ok(vis,label+" Continue reachable by scrolling");}
     }
     rec[name+"@"+step+"-"+v]={htmlLen:st.htmlLen,nodes:st.nodes,overflow:st.overflow};
    }
   }
   out.viewport[w+"x"+h+"@"+dpr]=rec;
   await q.close();
  }
  // Render performance on the real fixtures (timer paused so batches cannot advance during sampling).
  const perfPage=await b.newPage({viewport:{width:1440,height:900},offline:true});
  perfPage.on("pageerror",e=>errors.push("night perf: "+e.message));
  await perfPage.goto(url+"?look=dusk");
  for(const [name,step] of [["houseWin","final"],["presWin",4]]){
   for(const v of ["original","A","B"]){
    await mount(perfPage,fixtures[name].save,v,step);
    await perfPage.evaluate(()=>{window.ENT=1;for(let i=0;i<4;i++){render();void document.body.offsetHeight}});
    const r=await perfPage.evaluate(()=>{const a=[];for(let i=0;i<30;i++){const t=performance.now();render();void document.body.offsetHeight;a.push(performance.now()-t)}return {a,nodes:document.querySelectorAll(".night *").length,htmlLen:document.querySelector(".night")?.innerHTML.length||0}});
    const a=r.a;
    out.performance[name+"-"+step+"-"+v]={samples:a.length,medianMs:med(a.slice()),p95Ms:pct(a,0.95),p99Ms:pct(a,0.99),maxMs:Math.max(...a).toFixed(2),nodes:r.nodes,htmlLen:r.htmlLen};
   }
  }
  await perfPage.close();
  assert.deepEqual(errors,[]);
  if(process.env.LOG)fs.writeFileSync(process.env.LOG,JSON.stringify(out,null,2)+"\n");
  console.log(JSON.stringify({scenarios:Object.keys(out.scenarios),interactions:out.interactions,keyboard:out.keyboard,saveEquivalence:out.saveEquivalence,performance:out.performance,errors},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e.message||e,e.stack?.split("\n").slice(-5));process.exitCode=1});
