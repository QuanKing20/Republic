"use strict";
// Controlled real gameplay interactions on the consolidated V4 comparison build (Legislature, Elections and Executive).
const assert=require("assert/strict"),fs=require("fs"),path=require("path"),{pathToFileURL}=require("url");
const url=pathToFileURL(path.resolve("dist/Comparison/Game/index.html")).href;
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
(async()=>{
 const b=await require("playwright").chromium.launch({args:["--disable-gpu","--enable-precise-memory-info"]});
 const out={schema:"federalis-graphics-comparison-v4",legislature:{},elections:{},executive:{},errors:[]},errors=out.errors;
 try{
  const p=await b.newPage({viewport:{width:1440,height:900},offline:true});
  p.setDefaultTimeout(20000);
  p.on("pageerror",e=>errors.push("leg pageerror: "+e.message));p.on("console",e=>{if(e.type()==="error")errors.push("leg console: "+e.text().slice(0,180))});
  p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(url+"?look=dusk");
  await p.evaluate(legFixture);
  await p.evaluate(()=>{window.__legFixture=saveText();window.__legCh=CHV});
  // Rendering purity across every Legislature design and tab.
  await p.evaluate(()=>{window.__legSave=saveText();window.__legR=R});
  for(const leg of ["original","M1","M2","A","B"]){
   await p.evaluate(leg=>{Preview.legislature=leg;tab="Legislature";render()},leg);
  }
  for(const tabName of ["Office","Elections","Chamber","Executive","People","Press","Nation"]){
   await p.locator(`.rail [aria-label="${tabName}"]`).first().click();
   for(const leg of ["original","M1","M2","A","B"]){await p.evaluate(leg=>{Preview.legislature=leg;render()},leg)}
  }
  await p.evaluate(()=>{tab="Legislature";render()});
  assert(await p.evaluate(()=>saveText()===window.__legSave&&R===window.__legR),"Legislature render/navigation purity");
  const ids=await p.evaluate(()=>({ownCom:G.bills.find(b=>b.sp.id===0&&b.st==="committee"&&b.ch===CHV).id,ownCal:G.bills.find(b=>b.sp.id===0&&b.st==="calendar"&&b.ch===CHV).id,otherCal:G.bills.find(b=>b.sp.id!==0&&b.st==="calendar"&&b.ch===CHV).id}));
  async function openRoutine(){
   const sum=p.locator("details > summary").filter({hasText:"Routine business"}).first();
   if(!(await sum.count()))return;
   const open=await sum.evaluate(el=>el.parentElement.open);
   if(!open)await sum.click();
  }
  async function vote(id,val){
   const sel=`[onclick="setAct('v${id}',${val})"]`;
   if(!(await p.locator(sel).first().isVisible().catch(()=>false)))await openRoutine();
   await p.locator(sel).first().click();
  }
  function projectionCount(){
   const el=[...document.querySelectorAll(".lgx-figures > div")].find(x=>/Projected yea/.test(x.textContent));
   if(el){const b=el.querySelector("dd b");return Number(b&&b.textContent)}
   const floor=document.querySelector(".lgx-floor");if(floor){const y=floor.querySelector(".lgx-b-counts > div");return Number(y&&y.querySelector("dd").textContent)}
   const rows=[...document.querySelectorAll(".lg-figures dd,.lg1-figures dd,.lg2-figures dd")];return NaN;
  }
  for(const leg of ["original","M1","M2","A","B"]){
   await p.evaluate(leg=>{if(!loadText(window.__legFixture))throw Error("fixture reset");MN.on=0;tab="Legislature";CHV=window.__legCh;HM="party";Preview.legislature=leg;render()},leg);
   const shape=await p.evaluate(()=>{const v=document.querySelector("main.view");return {lgx:v.querySelector(".lgx")?.getAttribute("data-lg")||null,m1:!!v.querySelector(".lgs-M1"),m2:!!v.querySelector(".lgs-M2"),tabs:v.querySelectorAll(".tabs").length,seats:v.querySelectorAll("g.seat").length,expected:members(CHV).length}});
   assert.equal(shape.seats,shape.expected,leg+" seats");
   await vote(ids.otherCal,1);
   assert.equal(await p.evaluate(id=>G.act&&G.act["v"+id],ids.otherCal),1,leg+" yea click saved");
   await vote(ids.otherCal,0);
   assert.equal(await p.evaluate(id=>G.act&&G.act["v"+id],ids.otherCal),0,leg+" nay click saved");
   const rec={variant:leg,shape,vote:{yea:1,nay:0}};
   if(leg==="A"||leg==="B"){
    // Filter and selected-bill projection.
    await openRoutine();
    const beforeCount=await p.evaluate(projectionCount);
    await p.selectOption("#lgx-filter","trust");
    assert.equal(await p.evaluate(()=>HM),"trust",leg+" filter trust");
    const legend=p.locator(".lgx-legend").first();await legend.scrollIntoViewIfNeeded();await p.waitForFunction(()=>{const e=document.querySelector(".lgx-legend");return e&&/Trusts you/.test(e.innerText)});
    assert.match(await legend.innerText(),/Trusts you/,leg+" legend follows filter");
    await p.selectOption("#lgx-filter","b"+ids.otherCal);
    const figs=p.locator(".lgx-figures,.lgx-floor").first();await figs.scrollIntoViewIfNeeded();await p.waitForFunction(()=>{const e=document.querySelector(".lgx-figures,.lgx-floor");return e&&/Water Systems Bond Act/.test(e.innerText)});
    assert.match(await figs.innerText(),/Water Systems Bond Act/,leg+" selected bill shown");
    await vote(ids.otherCal,1);
    const yeaCount=await p.evaluate(projectionCount);
    await vote(ids.otherCal,0);
    const nayCount=await p.evaluate(projectionCount);
    if(Number.isFinite(beforeCount)&&Number.isFinite(yeaCount)&&Number.isFinite(nayCount))assert.equal(nayCount,yeaCount-1,leg+" projection follows real vote");
    assert.match(await p.locator(".lgx g.seat.me").getAttribute("aria-label"),/Your vote: nay/,leg+" own seat label");
    rec.projection={beforeCount,yeaCount,nayCount};
    // Committee preference is real state.
    await p.selectOption('.lgx [onchange*="setPcm(0"]',{index:1});
    const pcm0=await p.evaluate(()=>G.pcm&&G.pcm[0]);assert.ok(pcm0,leg+" committee preference saved");rec.committee=pcm0;
    // Keyboard member finder and seat activation.
    await p.focus("#lgx-member");await p.keyboard.press("End");
    const mid=Number(await p.inputValue("#lgx-member"));assert.ok(mid>0,leg+" member finder value");
    await p.keyboard.press("Tab");await p.keyboard.press("Enter");
    assert.equal(await p.evaluate(()=>PRO),mid,leg+" keyboard member profile");await p.keyboard.press("Escape");
    const seatId=await p.evaluate(()=>{const el=[...document.querySelectorAll(".lgx g.seat")].find(g=>/openPro\((\d+)\)/.test(g.getAttribute("onclick")||""));return el?Number(/openPro\((\d+)\)/.exec(el.getAttribute("onclick"))[1]):null});
    assert.ok(seatId!=null,leg+" seat handler exists");
    await p.locator(".lgx g.seat").first().focus();
    const focusId=await p.evaluate(()=>{const el=document.activeElement;const m=/openPro\((\d+)\)/.exec(el&&el.getAttribute?el.getAttribute("onclick")||"":"") ;return m?Number(m[1]):null});
    assert.ok(focusId!=null,leg+" seat keyboard focus");await p.keyboard.press("Enter");
    assert.equal(await p.evaluate(()=>PRO),focusId,leg+" Enter opens seat profile");await p.keyboard.press("Escape");
    rec.keyboard={member:mid,seat:focusId};
    // Open campaign, open amendment panel, offer one, meet a member and end the meeting.
    await p.evaluate(id=>{focusBill(id)},ids.ownCom);
    assert.equal(await p.evaluate(()=>G.foc),ids.ownCom,leg+" campaign opens");
    const amend=p.locator(".lgx-own details").filter({hasText:"Amend the bill"}).first();
    await amend.locator("summary").click();
    const budBefore=await p.evaluate(()=>G.bud),amBefore=await p.evaluate(id=>(G.bills.find(b=>b.id===id)||{}).am||0,ids.ownCom);
    await amend.locator('button[onclick^="offerAm("]').first().click();
    const amAfter=await p.evaluate(id=>(G.bills.find(b=>b.id===id)||{}).am||0,ids.ownCom),budAfter=await p.evaluate(()=>G.bud);
    assert.equal(amAfter,amBefore+1,leg+" amendment changes bill");assert.ok(budAfter<budBefore,leg+" amendment charges budget");
    rec.amendment={amBefore,amAfter,budBefore,budAfter};
    await p.locator('.lgx-own button[onclick^="talk("]').first().click();
    assert.ok(await p.evaluate(()=>!!G.cv),leg+" meeting opens");
    assert.equal(await p.locator(".lgx-meeting .meeting-room").count(),1,leg+" meeting rendered");
    await p.locator('.lgx-meeting button[onclick*="leave"]').click();
    assert.ok(await p.evaluate(()=>!G.cv),leg+" meeting ends");
    await p.locator('.lgx-own button[onclick^="focusBill("]').first().click();
    assert.ok(await p.evaluate(()=>!G.foc),leg+" campaign closes");
    // Caucus control changes membership.
    const cauBefore=await p.evaluate(()=>(G.cau&&G.cau[0]?G.cau[0].mem.length:null));
    const cbtn=p.locator(".lgx-caucus button").first();
    if(cauBefore!=null&&await cbtn.count()){await cbtn.click();const cauAfter=await p.evaluate(()=>(G.cau&&G.cau[0]?G.cau[0].mem.length:null));assert.notEqual(cauAfter,cauBefore,leg+" caucus control changes membership");rec.caucus={before:cauBefore,after:cauAfter}}
    // A visible focus indicator reaches the layout controls.
    await p.evaluate(()=>{const el=document.querySelector(".lgx select");if(el)el.focus()});
    const seen=[];for(let i=0;i<8;i++){await p.keyboard.press("Tab");seen.push(await p.evaluate(()=>{const a=document.activeElement;if(!a)return null;const cs=getComputedStyle(a);return {inside:!!a.closest(".lgx"),outline:cs.outlineStyle,shadow:cs.boxShadow!=="none"}}))}
    assert.ok(seen.some(x=>x&&x.inside),leg+" Tab reaches layout controls");assert.ok(seen.filter(x=>x&&x.inside).every(x=>x.outline!=="none"||x.shadow),leg+" focused controls show an indicator");rec.keyboard.tabStops=seen.filter(x=>x&&x.inside).length;
   }else{
    // Existing alternatives still expose shipped controls and a working campaign/campaign opener.
    await openRoutine();
    const beforeCount=await p.evaluate(projectionCount);
    rec.hasExistingControls=await p.evaluate(()=>!!document.querySelector('main.view [onclick^="focusBill("]')&&!!document.querySelector('main.view [onchange^="setPcm("]'));
    assert.ok(rec.hasExistingControls,leg+" keeps shipped controls");
    if(leg==="M1"||leg==="M2"){
     await p.focus("#lg-member");await p.keyboard.press("End");await p.keyboard.press("Tab");await p.keyboard.press("Enter");
     const mid=await p.evaluate(()=>PRO);assert.ok(mid,leg+" member finder works");await p.keyboard.press("Escape");rec.memberProfile=mid;
    }
    rec.projection={beforeCount};
   }
   out.legislature[leg]=rec;
  }
  await p.close();

  // Elections refinement interactions and preservation across default/A/B/C.
  const e=await b.newPage({viewport:{width:1440,height:900},offline:true});
  e.setDefaultTimeout(20000);
  e.on("pageerror",x=>errors.push("elec pageerror: "+x.message));e.on("console",x=>{if(x.type()==="error")errors.push("elec console: "+x.text().slice(0,180))});
  e.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await e.goto(url+"?look=dusk");
  const fixture=await e.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:21,nm:"Dana Whitfield",ix:-40,start:"citizen",pri:["edu","hlt"],se:"comp"});
   G.intro=0;MN.on=0;G.plat=["edu","hlt"];G.me.gr.sig=grSigNeed()+50;G.cash=60;setRun("seat");G.cap=4;tab="Elections";render();return saveText();
  });
  const handlers=["onclick=\"fund()\"","adBuy('rec',0)","adBuy('rec',2)","adBuy('att',0)","adBuy('att',2)","fieldBuy(0)","fieldBuy(2)","appear('u')","appear('s')","appear('r')","onclick=\"outreach()\"","onclick=\"prepDebate()\"","onclick=\"openPro(","onclick=\"cdOpen()\"","onclick=\"cdAsk('none')\"","onclick=\"hqHire(","onclick=\"askEnd(","onclick=\"jumpCamp()\""];
  for(const mode of ["original","A","B","C"]){
   await e.evaluate(({t,mode})=>{if(!loadText(t))throw Error("elec fixture");G.intro=0;MN.on=0;G.cap=4;G.cash=60;tab="Elections";Preview.elections=mode;render()},{t:fixture,mode});
   const rec={variant:mode};
   rec.a11yShape=await e.evaluate(mode=>{
    const v=document.querySelector("main.view"),h=v.innerHTML;
    return {clsA:h.includes("el-v-a"),clsB:h.includes("el-v-b"),clsC:h.includes("el-v-c"),sceneArt:/campaign-hq|assets\/scenes|scene-paint/.test(h),mapNodes:v.querySelectorAll(".usmap path").length,fold:!!v.querySelector(".el-map-fold"),briefFold:!!v.querySelector(".el-brief-fold"),candidateLines:(h.match(/Dana Whitfield/g)||[]).length};
   },mode);
   if(mode==="original"){
    assert.equal(rec.a11yShape.clsA+rec.a11yShape.clsB+rec.a11yShape.clsC,0,"original Elections not a custom design");
    assert.equal(rec.a11yShape.sceneArt,false,"original Elections banner drops campaign-hq art");
   }else{
    assert.ok(rec.a11yShape["cls"+mode],mode+" Elections class present");
    assert.equal(rec.a11yShape.sceneArt,false,mode+" Elections uses no campaign-hq scene art");
    assert.equal(rec.a11yShape.mapNodes,0,mode+" map stays lazy before open");
    assert.ok(rec.a11yShape.briefFold,mode+" priorities fold present");
    assert.ok(rec.a11yShape.fold,mode+" map fold present");
    const html=await e.locator("main.view").innerHTML();
    for(const h of handlers)assert.ok(html.includes(h),mode+" missing handler "+h);
    assert.doesNotMatch(html,/el-kpi|el-b-register|el-act-card/,mode+" removes repetitive cards");
    const head=html.match(/<header class="el-head[^>]*>[\s\S]*?<\/header>/);
    assert.ok(head,mode+" header present");
    assert.equal((head[0].match(/Dana Whitfield/g)||[]).length,1,mode+" one name line in header");
    assert.doesNotMatch(head[0],/el-head-portrait|el-b-seal|class="pt"/,mode+" no duplicate header portrait");
    // On-demand real state map.
    await e.locator(".el-map-fold > summary").first().click();
    await e.waitForFunction(()=>document.querySelectorAll(".usmap path, .atlas-map path").length>40);
    assert.ok(await e.evaluate(()=>document.querySelectorAll(".usmap path, .atlas-map path").length>40),mode+" map opens with real paths");
    await e.locator(".el-map-fold > summary").first().click();
   }
   // Real campaign action: raise money, then buy a record ad slot.
   const cap0=await e.evaluate(()=>G.cap),cash0=await e.evaluate(()=>G.cash);
   await e.locator('[onclick="fund()"]').first().click();
   const cap1=await e.evaluate(()=>G.cap),cash1=await e.evaluate(()=>G.cash);
   assert.equal(cap1,cap0-1,mode+" fund consumes a slot");assert.ok(cash1>cash0,mode+" fund raises cash");
   const adBtn=e.locator('[onclick="adBuy(\'rec\',0)"]').first();
   if(await adBtn.count()&&await adBtn.isEnabled()){
    await adBtn.click();const cap2=await e.evaluate(()=>G.cap),cash2=await e.evaluate(()=>G.cash);
    assert.equal(cap2,cap1,mode+" ad buy keeps slots");assert.ok(cash2<cash1,mode+" ad buy spends cash");rec.ad={cashBefore:cash1,cashAfter:cash2};
   }
   rec.campaign={cap0,cap1,cash0,cash1};
   out.elections[mode]=rec;
  }
  await e.close();

  // Executive #277 overlay: real controls, lazy levers, fallback, read-only legislator and originality.
  const x=await b.newPage({viewport:{width:1440,height:900},offline:true});
  x.setDefaultTimeout(20000);
  x.on("pageerror",v=>errors.push("exec pageerror: "+v.message));x.on("console",v=>{if(v.type()==="error")errors.push("exec console: "+v.text().slice(0,180))});
  x.on("dialog",d=>d.accept());
  x.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await x.goto(url+"?look=dusk");
  const exGov=(mode)=>x.evaluate(mode=>{
   newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
   G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;XGV.open={};XGV.tab="desk";Preview.executive=mode;tab="Executive";render();
  },mode);
  for(const mode of ["a","b"]){
   await exGov(mode);
   await x.evaluate(()=>{window.__exSave=saveText();window.__exR=R;render()});
   assert(await x.evaluate(()=>saveText()===window.__exSave&&R===window.__exR),mode+" Executive render purity");
   const rec={mode};
   if(mode==="a"){
    const lo=await x.evaluate(()=>({ordc:document.querySelectorAll(".xg .ordc").length,open:document.querySelectorAll("details.xg-acc[open]").length,lazy:document.querySelectorAll('[data-xg-lazy="ord"]').length}));
    assert.equal(lo.ordc,0,mode+" closed levers build no order cards");assert.equal(lo.open,0,mode+" no lever open initially");assert.equal(lo.lazy,1,mode+" orders lever lazy placeholder");rec.lazy=lo;
    await x.locator("details.xg-acc summary",{hasText:"Executive orders"}).click();
   }else await x.locator("#xgt-orders").click();
   await x.waitForSelector(".xg .ordc");
   const ord0=await x.evaluate(()=>[G.cap,G.ex.ord.filter(o=>o.st==="active").length]);
   await x.locator(".xg .ordc button",{hasText:"Sign"}).first().click();await x.waitForTimeout(150);
   const ord1=await x.evaluate(()=>[G.cap,G.ex.ord.filter(o=>o.st==="active").length]);
   assert.equal(ord1[0],ord0[0]-1,mode+" order spends a schedule slot");assert.equal(ord1[1],ord0[1]+1,mode+" order is recorded");rec.order={slotsBefore:ord0[0],slotsAfter:ord1[0],ordersBefore:ord0[1],ordersAfter:ord1[1]};
   if(mode==="b")await x.locator("#xgt-desk").click();
   const billId=await x.evaluate(()=>(G.bills.find(b=>b.st==="exec"&&b.lvl==="S"&&!b.req)||{}).id);
   assert.ok(billId,mode+" fixture has a bill on the desk");
   await x.locator(".xg button",{hasText:/^Sign/}).first().click();await x.waitForTimeout(120);
   const signed=await x.evaluate(id=>G.act["x"+id],billId);
   await x.locator(".xg button",{hasText:/^Veto/}).first().click();await x.waitForTimeout(120);
   const vetoed=await x.evaluate(id=>G.act["x"+id],billId);
   assert.equal(signed,1,mode+" Sign records the real bill action");assert.equal(vetoed,0,mode+" Veto records the real bill action");rec.bill={signed,vetoed};
   if(mode==="b")await x.locator("#xgt-cabinet").click();
   const vac0=await x.evaluate(()=>ags("S").filter(a=>!headOf(a)).length);
   await x.locator(".xg button",{hasText:/^Replace/}).first().click();await x.waitForTimeout(150);
   const vac1=await x.evaluate(()=>ags("S").filter(a=>!headOf(a)).length);
   assert.equal(vac1,vac0+1,mode+" Replace opens a real vacancy");rec.replace={before:vac0,after:vac1};
   const n0=await x.evaluate(()=>{for(let i=0;i<2&&!G.ex.nom.some(n=>n.l==="S"&&n.st==="pick"&&!n.jud);i++)tick(1);render();return G.ex.nom.filter(n=>n.l==="S"&&n.st==="pick"&&!n.jud).length});
   assert.ok(n0>0,mode+" vacancy produces a nomination");
   if(mode==="b")await x.locator("#xgt-desk").click();
   await x.locator(".xg button",{hasText:/^Nominate$/}).first().click();await x.waitForTimeout(150);
   const n1=await x.evaluate(()=>G.ex.nom.filter(n=>n.l==="S"&&n.st==="pick"&&!n.jud).length);
   assert.equal(n1,n0-1,mode+" Nominate records the nominee");rec.nomination={before:n0,after:n1};
   const budOpen=await x.evaluate(()=>{for(let i=0;i<8&&!(G.ex.bud&&G.ex.bud.st&&G.ex.bud.st!=="done");i++)tick(1);render();return !!(G.ex.bud&&G.ex.bud.st&&G.ex.bud.st!=="done")});
   assert.ok(budOpen,mode+" budget opens within eight quarters");
   if(mode==="b")await x.locator("#xgt-budget").click();else await x.locator("details.xg-acc summary",{hasText:"Budget"}).click();
   await x.waitForSelector(".xg .stp button");
   const req0=await x.evaluate(()=>JSON.stringify(G.ex.bud.req));
   await x.locator(".xg .stp button",{hasText:"+"}).first().click();await x.waitForTimeout(150);
   const req1=await x.evaluate(()=>JSON.stringify(G.ex.bud.req));
   assert.notEqual(req1,req0,mode+" budget step changes the real request");rec.budget={changed:true};
   if(mode==="b"){
    await x.locator("#xgt-desk").focus();await x.keyboard.press("ArrowRight");await x.waitForTimeout(150);
    const f=await x.evaluate(()=>document.activeElement&&document.activeElement.id),sel=await x.evaluate(()=>document.querySelector("[role=tab][aria-selected=true]").id);
    assert.equal(f,"xgt-cabinet",mode+" arrow key keeps focus on the tab");assert.equal(sel,"xgt-cabinet",mode+" arrow key changes the tab");rec.tabs={focus:f,selected:sel};
   }
   assert(await x.evaluate(()=>{const t=saveText(),before=JSON.stringify(G);const ok=loadText(t);render();return ok!==false&&before===JSON.stringify(G)}),mode+" save/load round trip restores the same game");
   out.executive[mode]=rec;
  }
  // Read-only legislator keeps the chamber banner and sees no executive actions.
  for(const mode of ["a","b"]){
   await x.evaluate(mode=>{newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;XGV.open={};Preview.executive=mode;tab="Executive";render();},mode);
   const ro=await x.evaluate(()=>({xg:!!document.querySelector(".xg"),hero:document.querySelectorAll(".xhero").length,acts:/xFire|xNom|xOrder|bSet|setAct/.test(document.querySelector("main.view").innerHTML)}));
   assert.ok(ro.xg&&ro.hero===1&&!ro.acts,mode+" legislator read-only Executive has no action controls");
  }
  // Injected failures: partial builder and whole layout fallback, on a fresh page without console-error noise.
  const xf=await b.newPage({viewport:{width:1440,height:900},offline:true});
  xf.setDefaultTimeout(10000);
  xf.on("pageerror",v=>errors.push("exec fallback pageerror: "+v.message));
  await xf.goto(url+"?look=dusk");
  await xf.evaluate(()=>{newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;XGV.open={};Preview.executive="a";tab="Executive";render();});
  const partial=await xf.evaluate(()=>({rows:document.querySelectorAll(".xg-tbl tbody tr").length,errors:XGVIEW.state().errors}));
  assert.equal(partial.rows,7,"Executive A cabinet table has seven rows");
  await xf.evaluate(()=>{window.__progH=window.progH;window.progH=()=>{throw new Error("injected failure")};XGV.open={};render()});
  await xf.locator("details.xg-acc summary",{hasText:"Legislative program"}).click();await xf.waitForSelector(".xg-err");
  const part=await xf.evaluate(()=>({text:document.querySelector(".xg-err").innerText,state:XGVIEW.state(),rows:document.querySelectorAll(".xg-tbl tbody tr").length}));
  assert.match(part.text,/could not be drawn/);assert.match(part.text,/injected failure/);assert.ok(part.state.errors>=1);assert.equal(part.rows,7,"partial failure leaves the rest of the screen");
  await xf.evaluate(()=>{window.progH=window.__progH;window.__xgCtx=window.xgCtx;window.xgCtx=()=>{throw new Error("layout down")};render()});
  const whole=await xf.evaluate(()=>({alert:document.querySelector("[role=alert].xg-err")?.innerText||"",brief:document.querySelectorAll("section.career-brief").length,hero:document.querySelectorAll(".xhero").length}));
  assert.match(whole.alert,/original screen is shown/);assert.equal(whole.brief,1,"whole-layout fallback shows shipped Executive");assert.equal(whole.hero,1,"whole-layout fallback keeps the hero");
  await xf.evaluate(()=>{window.xgCtx=window.__xgCtx});
  await xf.close();
  out.executiveFallback={partial:true,whole:true,rows:partial.rows};
  await x.close();
  assert.deepEqual(errors,[]);
  if(process.env.LOG)fs.writeFileSync(process.env.LOG,JSON.stringify(out,null,2)+"\n");
  console.log(JSON.stringify(out,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e.message||e);process.exitCode=1});
