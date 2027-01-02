"use strict";
// Consolidated Graphics Recovery 08 comparison V2 — browser journeys, role/design switches, saves and captures.
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),assert=require("assert/strict");
const root=path.resolve(process.argv[2]||"dist/Comparison"),out=path.join(root,"Screens");
fs.mkdirSync(out,{recursive:true});
const log={schema:"federalis-graphics-comparison-v3",runs:[],errors:[]},errors=log.errors;
const url=pathToFileURL(path.join(root,"Game/index.html")).href;
const PRESETS=["original","ink","studio","dusk"];
const LEGS=["original","M1","M2","A","B"];
const EXECS=["original","a","b"];
const SCENES=["title","office","elections","press","poll","executive","legislature"];
function legFixture(){
 newGame({st:"PA",pt:"D",sd:417,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,app:lkRand(417,2),bg:"teacher",pri:["edu","hlt"],start:"office"});
 G.intro=0;G.off=0;syncSeat();G.cap=4;G.inbox=[];MN.on=0;PRO=null;G.cash=120;G.bud=120;
 const ch=pch(),others=members(ch).filter(m=>!m.P),o1=others[0],o2=others[1];
 let b=mkB("Rural Broadband Act",[{t:"sp",k:"inf",d:60,o:1}],{id:0,p:G.me.p},h0(),G.bid++);
 fileBill(b,ch,false);b.st="committee";
 b=mkB("Clean Schools Bond Act",[{t:"sp",k:"edu",d:48,o:1}],{id:0,p:G.me.p},h0(),G.bid++);
 fileBill(b,ch,false);b.st="calendar";
 b=mkB("Water Systems Bond Act",[{t:"sp",k:"inf",d:70,o:1}],{id:o1.id,p:o1.p},h0(),G.bid++);
 fileBill(b,ch,false);b.st="calendar";chamberVote(b,ch,b.ver[ch]||b.p,"passage");
 b=mkB("Small Business Relief Act",[{t:"sp",k:"tax",d:55,o:0}],{id:o2.id,p:o2.p},h0(),G.bid++);
 fileBill(b,ch,false);b.st="committee";
 // One real caucus drawn from shared member categories, with the player included.
 const counts={};members(ch).forEach(m=>{if(!m.P&&m.cat)(counts[m.cat]=counts[m.cat]||[]).push(m)});
 const k=Object.keys(counts).sort((x,y)=>counts[y].length-counts[x].length||(x<y?-1:1))[0];
 if(k){
  const set=counts[k].slice().sort((x,y)=>(y.yrs+3*y.amb)-(x.yrs+3*x.amb)||x.id-y.id);
  const lead=set.find(m=>m.p===G.me.p)||set[0];
  const mem=[lead.id].concat(set.filter(m=>m!==lead).slice(0,6).map(m=>m.id),[0]);
  const c={id:1,k,nm:(CATS[k][0].toUpperCase()+CATS[k].slice(1))+" Caucus",lead:lead.id,mem,q:G.n.q,bip:new Set(mem.map(id=>(id===0?G.me:who(id))).filter(Boolean).map(m=>m.p)).size>1};
  G.cid=1;G.cau=[c];try{cauEval(ch)}catch(e){}
 }
 tab="Legislature";CHV=ch;HM="party";
}
function legShape(){
 const v=document.querySelector("main.view");
 return {st:ST.lg,lgx:v.querySelector(".lgx")?.getAttribute("data-lg")||null,
  m1:!!v.querySelector(".lgs-M1"),m2:!!v.querySelector(".lgs-M2"),tabs:v.querySelectorAll(".tabs").length,
  seats:v.querySelectorAll("g.seat").length,expected:members(CHV).length};
}
function execFixture(){
 newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
 G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;tab="Executive";
}
function execShape(){
 const v=document.querySelector("main.view");
 return {xg:v.querySelector(".xg")?.getAttribute("data-xg")||null,a:!!v.querySelector(".xg-a"),b:!!v.querySelector(".xg-b"),
  hero:v.querySelectorAll(".xhero").length,banner:!!v.querySelector("header.scene"),stexg:ST.exg,ex2:ST.ex2};
}
function assertExecShape(shape,mode){
 const exp=mode==="a"?"a":mode==="b"?"b":null;
 assert.equal(shape.xg,exp,mode+" Executive data-xg");
 assert.equal(shape.stexg,exp==="a"||exp==="b"?exp:"",mode+" ST.exg");
 if(mode==="a")assert(shape.a&&!shape.b&&shape.hero===1&&!shape.banner,mode+" Executive A shape");
 if(mode==="b")assert(shape.b&&!shape.a&&shape.hero===1&&!shape.banner,mode+" Executive B shape");
 if(mode==="original")assert(!shape.xg&&!shape.a&&!shape.b&&shape.hero>=1,mode+" Executive original shape");
}
function assertLegShape(shape,leg){
 assert.equal(shape.st,{original:0,M1:1,M2:2,A:3,B:4}[leg],leg+": ST.lg");
 if(leg==="original")assert(shape.tabs===1&&!shape.lgx&&!shape.m1&&!shape.m2,leg+" shape");
 if(leg==="M1")assert(shape.m1&&!shape.m2&&!shape.lgx&&!shape.tabs,leg+" shape");
 if(leg==="M2")assert(shape.m2&&!shape.m1&&!shape.lgx&&!shape.tabs,leg+" shape");
 if(leg==="A")assert.equal(shape.lgx,"institutional",leg+" shape");
 if(leg==="B")assert.equal(shape.lgx,"operations",leg+" shape");
 assert.equal(shape.seats,shape.expected,leg+" every seat drawn");
}
async function run(b,width,height,dpr,initial){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:dpr,offline:true});
 const row={width,height,dpr,initial,shots:[],timing:{},legTiming:{},actionVisibility:{},exec:[],axe:[]};log.runs.push(row);
 const cd=await p.context().newCDPSession(p);
 p.setDefaultTimeout(20000);
 p.on("pageerror",e=>errors.push(e.message));p.on("console",e=>{if(e.type()==="error")errors.push(e.text().slice(0,180))});
 p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const loc=s=>p.locator(s),click=s=>loc(s).first().click(),act=s=>click('[onclick="'+s+'"]'),nav=s=>click('.rail [aria-label="'+s+'"]');
 await p.goto(url+"?look="+initial);
 await p.evaluate(()=>{for(const k of ["rpsA","rps1","rpm1","rpsSet","rpsLast"])localStorage.setItem(k,"protected");localStorage.setItem("federalis.compare06.rps1","protected-v2");localStorage.setItem("federalis.compare05.rps1","protected-v1")});
 if(width===1280)await p.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
 async function capture(name,scope){
  await p.mouse.move(1,1);await p.waitForTimeout(300);
  const layout=await p.evaluate(async()=>{
   await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.width&&x.complete).map(x=>x.decode()));
   const el=document.querySelector("#main-content")||document.documentElement;
   const nav=document.querySelector(".rail nav");
   return [document.documentElement.scrollWidth-innerWidth,el.scrollWidth-el.clientWidth,nav?nav.scrollWidth-nav.clientWidth:0];
  });
  if(layout.some(n=>n>2))errors.push([width,name,layout]);
  if(width===1440||width===1280)await p.screenshot({path:path.join(out,width+"-"+name+".jpg"),quality:88,animations:"disabled"});
  row.shots.push(name);
  if(width===1280&&scope){
   const issues=await p.evaluate(async s=>(await axe.run(s,{preload:false,runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(0,210)]),scope);
   row.axe.push([name,issues]);if(issues.length)console.log(name,JSON.stringify(issues).slice(0,700));
  }
 }
 async function choose(key){
  await p.keyboard.press("Alt+g");
  const values=await p.evaluate(k=>Preview.presets[k],key);
  const fields=await p.evaluate(()=>Preview.fields);
  for(const [i,f] of fields.entries())await loc("#designs [name="+f+"]").selectOption(values[i]);
  await click("#designs [value=apply]");
  assert(await p.evaluate(k=>Preview.fields.every((f,i)=>Preview[f]===Preview.presets[k][i]),key));
 }
 async function chooseLeg(leg){
  await p.keyboard.press("Alt+g");
  await loc('#designs [name="legislature"]').selectOption(leg);
  await click("#designs [value=apply]");
  assert.equal(await p.evaluate(()=>Preview.legislature),leg);
 }
 async function chooseExec(mode){
  await p.keyboard.press("Alt+g");
  await loc('#designs [name="executive"]').selectOption(mode);
  await click("#designs [value=apply]");
  assert.equal(await p.evaluate(()=>Preview.executive),mode);
 }
 async function actionVisibility(){
  return p.evaluate(()=>{const bar=document.getElementById("bar").getBoundingClientRect(),c=document.getElementById("campaign");
   if(!c)return {buttons:0,visible:0,campaign:false};
   const btns=[...c.querySelectorAll("button")];const visible=btns.filter(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=bar.top+0.5&&r.left>=0&&r.right<=innerWidth+0.5});
   return {buttons:btns.length,visible:visible.length,campaign:true};});
 }
 await choose("original");await capture("original-title",null);
 for(const k of ["ink","studio","dusk"]){await choose(k);await capture(k+"-title",".op")}
 await choose(initial);
 await loc('[onclick="mnNew()"]').first().press("Enter");
 await loc(".pfo").nth(4).press("Space");const pid=await p.evaluate(()=>NG.app.pid);
 await capture(initial+"-portrait");
 await click("#wnext");await loc("#ng-nm").fill("Jordan Brooks");
 for(let i=0;i<3;i++)await click("#wnext");
 await loc("#ng-st").selectOption("OH");await click("[data-g=start][data-v=office]");await click("#wnext");await loc("#ng-sd").fill("42");await click("#wnext");
 await p.waitForFunction(()=>!!G&&!MN.on);await p.waitForTimeout(400);
 assert.deepEqual(await p.evaluate(()=>[G.n.q,G.me.nm,G.me.app.pid]),[0,"Jordan Brooks",pid]);
 await nav("Elections");await click("#bar button.big");await p.waitForFunction(()=>G.n.q===1);
 assert(await p.evaluate(()=>G.camp?.ph==="prim"));
 await p.evaluate(()=>{window.startState=saveText()});
 for(const k of PRESETS){
  await choose(k);await nav("Office");await capture(k+"-office",k==="original"?null:".rail");
  await nav("Elections");await capture(k+"-elections",k==="original"?null:".elw");
  assert.equal(await p.evaluate(()=>elVariant()),({ink:"A",studio:"B",dusk:"C",original:"base"})[k]);
  if(width===1280&&k!=="original"){
   const av=await actionVisibility();row.actionVisibility[k]=av;
   assert.ok(av.campaign&&av.buttons>=15&&av.visible===av.buttons,k+" campaign actions visible above command bar at 1280");
  }
  await nav("Press");await capture(k+"-press",k==="original"?null:".mp");
  await click(k==="original"?'.press-tabs button:last-of-type':'[data-mp=poll]');
  await capture(k+"-poll",k==="original"?null:".mp");
  await click(k==="original"?'.press-tabs button:first-child':'[data-mp=outlet]');
  assert(await p.evaluate(()=>saveText()===startState),"navigation mutated save");
 }
 await choose(initial);await nav("Elections");
 const cap=await p.evaluate(()=>G.cap);
 await click('[onclick="fund()"]');assert.equal(await p.evaluate(()=>G.cap),cap-1);
 row.campaign={capBefore:cap,capAfter:await p.evaluate(()=>G.cap),cash:await p.evaluate(()=>G.cash)};
 // Real quarter advance from the command bar, then slot save/reload.
 const q0=await p.evaluate(()=>G.n.q);
 await click("#bar button.big");await p.waitForFunction(q=>G.n.q===q+1,q0);
 row.quarter={before:q0,after:await p.evaluate(()=>G.n.q),autosavePrefix:await p.evaluate(()=>!!localStorage.getItem("federalis.compare07.rpsA"))};
 assert(row.quarter.autosavePrefix,"quarter autosave uses compare07 namespace");
 await p.evaluate(()=>{sv("1",1);sessionStorage.verify=saveText()});
 await p.reload();await act("mnGo('load')");await act("mnLoad('1')");
 assert(await p.evaluate(()=>saveText()===sessionStorage.verify),"slot roundtrip");
 assert(await p.evaluate(()=>!!localStorage.getItem("federalis.compare07.rps1")),"slot stored in compare07");
 await p.reload();await act("mnGo('load')");await loc("#imp").setInputFiles(path.resolve(process.env.LEGACY));
 await p.waitForFunction(()=>!!G&&!MN.on);
 assert(await p.evaluate(t=>saveText()===t,fs.readFileSync(process.env.LEGACY,"utf8")),"legacy #264 save import roundtrip");
 if(width===1280)await p.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
 assert(await p.evaluate(()=>["rpsA","rps1","rpm1","rpsSet","rpsLast"].every(k=>localStorage.getItem(k)==="protected")&&localStorage.getItem("federalis.compare06.rps1")==="protected-v2"&&localStorage.getItem("federalis.compare05.rps1")==="protected-v1"),"normal and earlier namespaces untouched");
 // Controlled, real chamber fixture for all preset and Legislature alternative captures.
 await p.evaluate(legFixture);await p.evaluate(()=>{window.legState=saveText()});
 for(const k of PRESETS){
  await choose(k);await nav("Chamber");
  const shape=await p.evaluate(legShape);
  const expectedPresetLeg={original:"original",ink:"A",studio:"B",dusk:"A"}[k];
  assert.equal(await p.evaluate(()=>Preview.legislature),expectedPresetLeg,k+" Legislature preset");
  assertLegShape(shape,expectedPresetLeg);
  await capture(k+"-legislature","main.view");
  assert(await p.evaluate(()=>saveText()===legState),"Legislature switch mutated save");
 }
 for(const leg of LEGS){
  await choose("original");await chooseLeg(leg);await nav("Chamber");
  assertLegShape(await p.evaluate(legShape),leg);
  await capture("leg-"+leg,"main.view");
  assert(await p.evaluate(()=>saveText()===legState),"Legislature design switch mutated save");
 }
 // Timing and heap after GC for every preset's screens, then every Legislature design on the same fixture.
 for(const k of PRESETS){
  await choose(k);
  for(const tab of ["Elections","Press","Chamber"]){
   await nav(tab);
   const stats=await p.evaluate(()=>{
    const a=[];for(let i=0;i<24;i++){let t=performance.now();render();void document.body.offsetHeight;if(i>=4)a.push(performance.now()-t)}
    a.sort((x,y)=>x-y);return {median:+a[10].toFixed(2),max:+a[19].toFixed(2),nodes:document.querySelectorAll("main.view *").length};
   });
   await cd.send("HeapProfiler.collectGarbage");stats.heap=(await cd.send("Runtime.getHeapUsage")).usedSize;
   row.timing[k+tab]=stats;
  }
 }
 await choose("original");
 for(const leg of LEGS){
  await chooseLeg(leg);
  const stats=await p.evaluate(()=>{
   const a=[];for(let i=0;i<24;i++){let t=performance.now();render();void document.body.offsetHeight;if(i>=4)a.push(performance.now()-t)}
   a.sort((x,y)=>x-y);return {median:+a[10].toFixed(2),max:+a[19].toFixed(2),nodes:document.querySelectorAll("main.view *").length};
  });
  await cd.send("HeapProfiler.collectGarbage");stats.heap=(await cd.send("Runtime.getHeapUsage")).usedSize;
  row.legTiming[leg]=stats;
 }
 // Controlled real governor fixture for all preset and Executive alternative captures.
 await p.evaluate(execFixture);await p.evaluate(()=>{window.execState=saveText()});
 row.exec=[];
 for(const k of PRESETS){
  await choose(k);await nav("Executive");
  const exp={original:"original",ink:"a",studio:"b",dusk:"a"}[k];
  assert.equal(await p.evaluate(()=>Preview.executive),exp,k+" Executive preset");
  assertExecShape(await p.evaluate(execShape),exp);
  await capture(k+"-executive",exp==="original"?null:".xg");
  assert(await p.evaluate(()=>saveText()===window.execState),"Executive switch mutated save");
  row.exec.push({preset:k,mode:exp});
 }
 for(const ex of EXECS){
  await choose("original");await chooseExec(ex);await nav("Executive");
  assertExecShape(await p.evaluate(execShape),ex);
  await capture("exec-"+ex,ex==="original"?null:".xg");
  assert(await p.evaluate(()=>saveText()===window.execState),"Executive design switch mutated save");
  row.exec.push({design:ex});
 }
 assert(await p.evaluate(()=>["rpsA","rps1","rpm1","rpsSet","rpsLast"].every(k=>localStorage.getItem(k)==="protected")&&localStorage.getItem("federalis.compare06.rps1")==="protected-v2"&&localStorage.getItem("federalis.compare05.rps1")==="protected-v1"),"normal and earlier namespaces still untouched");
 console.log(width,"done",JSON.stringify(errors).slice(0,400));await p.close();
}
async function importPreviousCheck(b){
 const p=await b.newPage({viewport:{width:1280,height:720},offline:true});
 p.setDefaultTimeout(15000);
 p.on("pageerror",e=>errors.push("importPrevious pageerror: "+e.message));p.on("console",e=>{if(e.type()==="error")errors.push("importPrevious console: "+e.text().slice(0,180))});
 p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push("importPrevious remote: "+r.url())});
 await p.goto(url+"?look=dusk");
 const legacy=fs.readFileSync(process.env.LEGACY,"utf8");
 await p.evaluate(t=>{
  for(const k of ["rpsA","rps1","rpm1","rpsSet","rpsLast"])localStorage.setItem(k,"protected");
  localStorage.setItem("federalis.compare06.rps2",t);
  localStorage.setItem("federalis.compare06.rpm2",JSON.stringify({nm:"V2 Preview Career",off:"State Representative",when:"Q2 2027",ts:12345}));
  localStorage.setItem("federalis.compare05.rps3",t);
  localStorage.setItem("federalis.compare05.rpm3",JSON.stringify({nm:"Earlier Preview Career",off:"State Senator",when:"Q3 2028",ts:54321}));
 },legacy);
 assert.ok(await p.evaluate(()=>typeof G==="undefined"||!G),"previous previews are not auto-loaded");
 assert.equal(await p.evaluate(()=>slotMeta("2")),null,"compare07 slot 2 is empty before explicit import");
 assert.equal(await p.evaluate(()=>slotMeta("3")),null,"compare07 slot 3 is empty before explicit import");
 await p.keyboard.press("Alt+g");
 await p.click("#prev-import-btn");
 assert.equal(await p.locator("#prev-import-list .prev-slot").count(),2,"both earlier preview namespaces listed");
 assert.match(await p.locator("#prev-import-list .prev-slot").nth(0).innerText(),/V2 preview \(compare06\).*V2 Preview Career/);
 assert.match(await p.locator("#prev-import-list .prev-slot").nth(1).innerText(),/Earlier preview \(compare05\).*Earlier Preview Career/);
 await p.locator("#prev-import-list .prev-slot").nth(0).click();
 await p.waitForFunction(()=>!!G&&!MN.on);
 assert(await p.evaluate(t=>saveText()===t,legacy),"compare06 preview imported explicitly");
 assert(await p.evaluate(t=>localStorage.getItem("federalis.compare06.rps2")===t&&localStorage.getItem("federalis.compare06.rpm2")!==null,legacy),"compare06 copy left intact");
 assert(await p.evaluate(()=>!!localStorage.getItem("federalis.compare07.rps2")),"copied into compare07 from compare06");
 await p.keyboard.press("Alt+g");
 await p.click("#prev-import-btn");
 await p.locator("#prev-import-list .prev-slot").nth(1).click();
 await p.waitForFunction(()=>!!G&&!MN.on);
 assert(await p.evaluate(t=>saveText()===t,legacy),"compare05 preview imported explicitly");
 assert(await p.evaluate(t=>localStorage.getItem("federalis.compare05.rps3")===t&&localStorage.getItem("federalis.compare05.rpm3")!==null,legacy),"compare05 copy left intact");
 assert(await p.evaluate(()=>!!localStorage.getItem("federalis.compare07.rps3")),"copied into compare07 from compare05");
 assert(await p.evaluate(()=>["rpsA","rps1","rpm1","rpsSet","rpsLast"].every(k=>localStorage.getItem(k)==="protected")),"normal namespace untouched by import");
 // Export the loaded career through the real Save & Load export control.
 await p.evaluate(()=>{mnGo("load")});
 const [download]=await Promise.all([p.waitForEvent("download"),p.getByRole("button",{name:/Export career to file/i}).click()]);
 const exportPath=await download.path();
 const exported=fs.readFileSync(exportPath,"utf8");
 assert(await p.evaluate(t=>{const ok=loadText(t);return ok&&saveText()===t},exported),"exported save reloads exactly");
 await p.close();
}
(async()=>{
 const b=await require("playwright").chromium.launch({args:["--disable-gpu","--enable-precise-memory-info"]});
 log.chromium=b.version();
 try{
  for(const test of [[1280,720,1,"dusk"],[1440,900,1,"studio"],[1920,1080,1,"ink"],[2560,1600,1.25,"original"]]){
   if(!process.env.ONLY||process.env.ONLY.includes(String(test[0])))await run(b,...test);
  }
  await importPreviousCheck(b);
  assert.deepEqual(errors,[]);
 }finally{fs.writeFileSync(process.env.LOG||"/tmp/report.json",JSON.stringify(log,null,2));await b.close()}
})().catch(e=>{console.error(e.message.slice(0,900),e.stack.split("\n").slice(-5));process.exitCode=1});
