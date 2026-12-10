"use strict";
// Real browser captures of the implementation, not generated concept images.
const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{pathToFileURL}=require("node:url");
const root=path.resolve(__dirname,"../../.."),out=process.env.REPUBLIC_ATLAS_OUT?path.resolve(process.env.REPUBLIC_ATLAS_OUT):path.join(root,"qa-report","gameplay-art"),url=pathToFileURL(path.join(root,"index.html")).href;
// Wait for actual in-viewport portrait painting, not merely the first image request.
// Record screenshot crop coordinates for an independent raster-level QA pass.
async function portraitProof(page,screenshot,selector){
 const nodes=page.locator(selector),count=await nodes.count();assert.ok(count,"No portrait images in "+screenshot);
 const ready=await nodes.evaluateAll(async imgs=>{
  const vis=imgs.filter(i=>{const r=i.getBoundingClientRect(),top=document.querySelector(".top")?.getBoundingClientRect().bottom||0,bar=document.querySelector("#bar")?.getBoundingClientRect().top||innerHeight;return r.width>=24&&r.height>=24&&r.left>=0&&r.right<=innerWidth&&r.top>=top-1&&r.bottom<=bar+1&&getComputedStyle(i).visibility==="visible"});
  for(const i of vis)i.loading="eager";await Promise.all(vis.map(i=>i.decode()));
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  return vis.map(i=>{const r=i.getBoundingClientRect();return {src:i.getAttribute("src"),x:r.x,y:r.y,w:r.width,h:r.height,decoded:i.complete&&i.naturalWidth>0}});
 });
 assert.ok(ready.length>0,"No fully visible portrait to prove "+screenshot);
 assert.ok(ready.every(r=>r.decoded&&/^assets\/portraits\/[A-Za-z0-9_-]+\.webp$/.test(r.src)),"Visible portrait did not decode");
 return {screenshot,portraits:ready};
}
const viewProfile=process.env.REPUBLIC_VIEW_PROFILE||"all";
if(!["all","desktop","mobile"].includes(viewProfile))throw Error("Unknown REPUBLIC_VIEW_PROFILE: "+viewProfile);
// Keep the narrow desktop-context pass for shared reflow assertions pending
// finer-grained accessibility coverage. Do not misclassify it as phone-only.
const widths=viewProfile==="mobile"?[420]:[1440,420];
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({headless:true,args:["--no-sandbox"]}),report=[],proof=[];
 try{
  for(const width of widths){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(url);await page.addStyleTag({content:"*,*::before,*::after{animation:none!important;transition:none!important}"});
   // Actual title, settings and archive paths at both viewport widths.
   {
    const title=page.locator(".mn-title");await title.waitFor();
    const heading=title.getByRole("heading",{level:1,name:"Republic",exact:true});
    assert.equal(await heading.textContent(),"Republic");
    assert.ok(await heading.isVisible(),"Republic title must be visible");
    const paint=title.locator(".menu-paint");if(await paint.count())await paint.evaluate(i=>i.decode());
    const menu=title.locator(".menu");assert.ok(await menu.locator(".menu-action").count()>=4);
    await page.screenshot({path:path.join(out,width+"-cinematic-title.png")});
    await menu.getByRole("button",{name:/^Settings/}).click();
    const settings=page.locator(".settings-pane");await settings.waitFor();
    const reduce=settings.getByRole("switch",{name:"Reduce motion",exact:true}),initial=await reduce.getAttribute("aria-checked");
    await reduce.click();assert.notEqual(await reduce.getAttribute("aria-checked"),initial);
    await reduce.click();assert.equal(await reduce.getAttribute("aria-checked"),initial);
    assert.ok(await settings.evaluate(e=>e.scrollWidth<=e.clientWidth+1),"Settings horizontal overflow");
    await page.screenshot({path:path.join(out,width+"-cinematic-settings.png")});
    await page.getByRole("button",{name:/Back/}).click();
    await title.locator(".menu").getByRole("button",{name:/^Load career/}).click();
    assert.equal(await page.locator(".slotc").count(),4);
    await page.screenshot({path:path.join(out,width+"-cinematic-archive.png")});
    await page.getByRole("button",{name:/Back/}).click();
    await title.locator(".menu").getByRole("button",{name:/^New career/}).click();
    await page.locator(".wz").waitFor();
    await page.screenshot({path:path.join(out,width+"-cinematic-character.png")});
    await page.evaluate(()=>{MN.on=1;MN.v="main";render()});
    report.push({width,case:"cinematic-menus",title:true,settingsSwitch:true,saveSlots:4,characterCreation:true});
   }
   for(const office of [-1,0,1,2]){
    // Office transitions are controlled, not a claim of naturally winning these races.
    await page.evaluate(off=>{ST.pf=1;newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Ellis",ix:-30,start:off===-1?"citizen":"office",se:"comp",pri:["edu","hlt"],app:{...lkRand(42,0),pid:PFL[0]?.i},age:32});G.intro=0;if(off===1||off===2){G.off=off;setExec(off===2?"pres":"gov",G.me);G.me.P=1;syncSeat();refreshDist();CHALL.forEach(organize);G.cap=slotMax()}tab="Office";render();scrollTo(0,0)},office);
    const before=await page.evaluate(()=>saveText());
    const ribbon=await page.evaluate(()=>{
     const r=document.querySelector(".dossier-ribbon"),box=r.getBoundingClientRect(),metrics=[...r.querySelectorAll("[data-metric]")].map(e=>({key:e.dataset.metric,value:e.querySelector(".dossier-value").textContent,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right,tooltip:e.getAttribute("data-t")}));
     return {metrics,within:box.left>=-1&&box.right<=innerWidth+1,overflow:r.scrollWidth-r.clientWidth,officeResources:r.querySelectorAll('[aria-label="Office resources"]').length,pips:r.querySelectorAll(".dossier-slot-track i.on").length,open:G.cap};
    });
    const expectedMetrics=await page.evaluate(holdsOffice=>({
     [holdsOffice?"appr":"nid"]:(holdsOffice?appr():Math.round(pwNid()))+"%",
     slots:G.cap+" / "+slotMax(),
     ...(holdsOffice?{bud:"$"+Math.round(G.bud||0)+"k",staff:String(G.stf||0)}:{org:String(Math.round((G.me.oo?.org||0)*100)/100),allies:String(CHALL.flatMap(members).filter(m=>!m.P&&m.p===G.me.p&&m.rel>=8).length)}),
     funds:"$"+Math.round(G.cash)+"k"
    }),office>=0);
    assert.equal(ribbon.metrics.length,5);
    assert.equal(ribbon.officeResources,office>=0?1:0);
    assert.deepEqual(Object.fromEntries(ribbon.metrics.map(m=>[m.key,m.value])),expectedMetrics);
    assert.ok(ribbon.within&&ribbon.overflow<=1,JSON.stringify(ribbon));
    assert.ok(ribbon.metrics.every(m=>m.left>=-1&&m.right<=width+1&&m.tooltip),JSON.stringify(ribbon));
    assert.equal(ribbon.pips,ribbon.open);
    const geometry=await page.evaluate(()=>{const r=document.querySelector(".dossier-ribbon"),m=[...r.querySelectorAll("[data-metric]")];return {height:r.getBoundingClientRect().height,rows:new Set(m.map(e=>Math.round(e.getBoundingClientRect().top))).size,clipped:m.flatMap(e=>[...e.querySelectorAll(".dossier-label,.dossier-value")].filter(v=>{const b=v.getBoundingClientRect(),a=e.getBoundingClientRect();return b.height<1||b.top<a.top-1||b.bottom>a.bottom+1||b.right>a.right+1||b.left<a.left-1}).map(v=>e.dataset.metric+":"+v.className))}});
    assert.ok(geometry.rows<=(width>=1100?1:2),JSON.stringify(geometry));
    assert.ok(geometry.height<=(width>=1100?120:205),JSON.stringify(geometry));
    assert.deepEqual(geometry.clipped,[],"Dossier labels/values must be fully visible");
    await page.getByRole("button",{name:"Guide to this screen",exact:true}).click();
    await page.getByRole("dialog",{name:"How to Play"}).waitFor();
    await page.getByRole("dialog",{name:"How to Play"}).getByRole("button",{name:"Close",exact:true}).click();
    assert.equal(await page.evaluate(()=>saveText()),before,"ribbon guide mutated game state");
    await page.evaluate(()=>{document.activeElement?.blur();window.tipHide?.()});await page.mouse.move(0,0);
    const header=page.getByRole("region",{name:"Your office",exact:true});
    await header.waitFor();
    const portrait=header.getByRole("button",{name:"Open your own dossier",exact:true});
    assert.equal(await portrait.locator(".pt").count(),1);
    await portrait.locator("img").evaluateAll(async imgs=>{for(const i of imgs){i.loading="eager";await i.decode()}});
    const visiblePortrait=await portrait.locator("img.pt").evaluate(i=>{const r=i.getBoundingClientRect(),s=getComputedStyle(i);return {width:r.width,height:r.height,decoded:i.complete&&i.naturalWidth>0&&i.naturalHeight>0,visible:s.display!=="none"&&s.visibility==="visible"&&Number(s.opacity)>0,source:i.getAttribute("src")}});
    assert.ok(visiblePortrait.decoded&&visiblePortrait.visible&&visiblePortrait.source?.startsWith("assets/portraits/"),"Required painted portrait is missing: "+JSON.stringify(visiblePortrait));
    assert.ok(visiblePortrait.width>=(width>=1100?150:78)-1,"Legacy CSS shrank the Office portrait: "+JSON.stringify(visiblePortrait));
    assert.equal(await header.getByRole("heading",{level:1}).textContent(),"Jordan Ellis");
    const paint=header.locator("img.scene-paint"),paintCount=await paint.count();
    if(process.env.REQUIRE_SCENE_PAINT==="1")assert.equal(paintCount,1,"missing painted scene");
    if(paintCount)await header.locator("img.scene-paint.is-ready").evaluate(i=>i.decode());
    const d=await header.evaluate(e=>{
     const r=e.getBoundingClientRect(), work=officeWork();
     const decision=document.querySelector('section[aria-label="Decisions awaiting you"] .office-count');
     const watch=document.querySelector(".office-watch .office-count");
     const executive=document.querySelector(".office-decide");
     const nominationOrVacancy=executive?.querySelector('button[onclick^="xNom("],button[onclick^="officeNameHead("],button[onclick^="officeCourtNom("]');
     const executiveControls=executive?(nominationOrVacancy?1:executive.querySelectorAll('button[onclick^="xOrder("]').length):null;
     const inboxCount=work.total-(executive?work.inbox.filter(i=>i.sub==="cab").length:0);
     const count=el=>el?Number(el.textContent):null;
     return {role:+e.dataset.office,attention:inboxCount,displayedAttention:count(decision),
      chamberCount:count(watch),movingBills:watch?G.bills.filter(b=>b.ch===pch()&&["committee","calendar","floor"].includes(b.st)).length:null,
      executiveCount:count(executive?.querySelector(".office-count")),executiveControls,
      bounds:{left:r.left,right:r.right},view:innerWidth,sceneKey:officeSceneKey(G.off),
      painted:e.querySelector(".scene-paint.is-ready")?.dataset.scene||null,bodyOverflow:document.documentElement.scrollWidth-innerWidth};
    });
    assert.equal(d.role,office);
    assert.equal(d.displayedAttention,d.attention||null,"Inbox count must match live decisions");
    assert.equal(d.chamberCount,d.movingBills,"Chamber count must match active bills");
    assert.equal(d.executiveCount,d.executiveControls,"Executive count must match signature or nomination decisions");
    assert.equal(await header.getByText(/\b\d+ waiting\b/).count(),0,"Identity must not repeat the desk count");
    if(paintCount)assert.equal(d.painted,d.sceneKey,"Office should paint the current role's scene");
    assert.ok(d.bounds.left>=-1&&d.bounds.right<=d.view+1&&d.bodyOverflow<=1,JSON.stringify(d));
    assert.equal(await page.evaluate(()=>saveText()),before,"presentation altered game state");
    await page.screenshot({path:path.join(out,width+"-office-"+office+".png")});report.push({width,case:"office",...d,ribbon,visiblePortrait});
   }
   // A missing asset must leave a mature neutral surface, not rejected illustration.
   const missing=await page.evaluate(()=>{const key=officeSceneKey(G.off),entry=SCENE_PAINT[key];SCENE_PAINT[key]={file:"wrong-file.webp"};render();const ok=!document.querySelector(".office-head .scene-paint")&&!document.querySelector(".office-head svg.bgs");if(entry)SCENE_PAINT[key]=entry;else delete SCENE_PAINT[key];render();return ok});assert.equal(missing,true,"invalid manifest reintroduced rejected illustration");
   // Citizens can reach the ballot actions without scrolling through the decision desk.
   await page.evaluate(()=>{newGame({st:"OH",pt:"D",sd:42,nm:"Dana Whitfield",age:36,bg:"teacher",start:"citizen",se:"comp",pri:["edu","hlt"]});G.intro=0;for(let q=0;q<4;q++)tick(1);G.en=null;tab="Office";render()});
   const pathPanel=page.locator(".office-path");
   const collect=pathPanel.getByRole("button",{name:"Collect ballot signatures",exact:true});
   assert.ok(await collect.evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector("#bar").getBoundingClientRect().top),"First career action must be above the fixed bottom bar");
   const beforePetition=await page.evaluate(()=>({slots:G.cap,signatures:petHave("seat")}));
   await collect.focus();await page.keyboard.press("Enter");
   const afterPetition=await page.evaluate(()=>({slots:G.cap,signatures:petHave("seat")}));
   assert.equal(afterPetition.slots,beforePetition.slots-1);
   assert.ok(afterPetition.signatures>beforePetition.signatures);
   const afterPetitionSave=await page.evaluate(()=>saveText());
   const steps=pathPanel.locator("summary");
   await steps.focus();await page.keyboard.press("Enter");
   assert.equal(await pathPanel.locator("details").getAttribute("open"),"");
   await pathPanel.getByRole("button",{name:"Build local relationships",exact:true}).click();
   assert.equal(await page.evaluate(()=>tab),"Stories");
   assert.equal(await page.evaluate(()=>saveText()),afterPetitionSave,"Career navigation must not alter the save");
   report.push({width,case:"office-career-actions",beforePetition,afterPetition,roadmap:true,navigationSaveUnchanged:true});
   await page.evaluate(()=>{newGame({st:"OH",pt:"D",sd:42,nm:"Dana Whitfield",start:"organizer",se:"comp",pri:["edu","hlt"]});G.intro=0;for(let q=0;q<6;q++)tick(1);G.en=null;tab="Office";render()});
   const volunteers=await page.locator('.dossier-org .dossier-value').evaluate(e=>({
    value:e.textContent,raw:G.me.oo.org,within:e.getBoundingClientRect().right<=e.parentElement.getBoundingClientRect().right+1
   }));
   assert.ok(volunteers.within,"Volunteer organization value must fit its ribbon cell");
   assert.match(volunteers.value,/^\d+(?:\.\d{1,2})?$/);
   assert.ok(Math.abs(Number(volunteers.value)-volunteers.raw)<=0.0051,"Volunteer organization should reflect live state");
   report.push({width,case:"organizer-ribbon",value:volunteers.value,within:volunteers.within});
   // Controlled presentation review of the owner-prioritized legacy screens.
   await page.evaluate(()=>{newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Ellis",ix:-30,start:"citizen",se:"comp",pri:["edu","hlt"]});G.intro=0;tab="Stories";render();scrollTo(0,0)});
   const beforeStories=await page.evaluate(()=>saveText());
   const decisions=await page.locator(".case .dec").count();
   assert.ok(decisions>0,"Expected initial citizen decision");
   const duplicate=await page.evaluate(()=>[...document.querySelectorAll(".case")].some(c=>{const a=c.querySelector(".cause"),b=c.querySelector(".decision-body");return a&&b&&a.textContent.replace(/^How this started\\.\\s*/,"").trim()===b.textContent.trim()}));
   assert.equal(duplicate,false,"Exact repeated story introduction");
   const contexts=await page.locator(".story-context-image").evaluateAll(async ims=>{await Promise.all(ims.map(i=>i.decode()));return ims.map(i=>({key:i.dataset.scene,decoded:i.naturalWidth>0,caption:i.parentElement.querySelector("figcaption")?.textContent}))});
   assert.ok(contexts.every(x=>x.decoded&&x.caption?.startsWith("Illustrative setting")),"Invalid story setting illustration");
   report.push({width,case:"contextual-story-art",contexts});
   await page.screenshot({path:path.join(out,width+"-stories.png")});
   assert.equal(await page.evaluate(()=>saveText()),beforeStories);
   const beforeDecision=await page.evaluate(()=>({actions:G.sx.st.reduce((n,s)=>n+s.act.length,0),slots:G.cap}));
   const storyChoice=page.locator('.case .dec button[onclick^="sxDo("]:not([disabled])').first();await storyChoice.click();
   const afterDecision=await page.evaluate(()=>({actions:G.sx.st.reduce((n,s)=>n+s.act.length,0),slots:G.cap}));
   assert.ok(afterDecision.actions>beforeDecision.actions,"Controlled story click must record an actual decision");
   const disabled=await page.locator(".case .dec button:disabled").evaluateAll(es=>es.map(e=>({bg:getComputedStyle(e).backgroundColor,fg:getComputedStyle(e).color,detail:e.querySelector("small")?getComputedStyle(e.querySelector("small")).color:null})));
   assert.ok(disabled.length>0,"Expected at least one genuinely locked story choice");
   for(const c of disabled){const rgb=v=>v.match(/\d+/g).slice(0,3).map(Number),lum=v=>rgb(v).map(x=>x/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);assert.ok(lum(c.bg)<.12&&(lum(c.fg)+.05)/(lum(c.bg)+.05)>=4.5,"Locked story choice has poor contrast");if(c.detail)assert.ok((lum(c.detail)+.05)/(lum(c.bg)+.05)>=4.5,"Locked story explanation has poor contrast")}
   await page.screenshot({path:path.join(out,width+"-story-decision.png")});
   report.push({width,case:"story-decision",before:beforeDecision,after:afterDecision});
   await page.evaluate(()=>{tab="Elections";render();scrollTo(0,0)});
   const cards0=page.locator(".candidacy-grid button[data-availability]");assert.equal(await cards0.count(),6);
   const beforeCards=await page.evaluate(()=>saveText());
   const statuses=await cards0.evaluateAll(els=>els.map(e=>({status:e.dataset.availability,selected:e.getAttribute("aria-pressed"),reason:e.querySelector(".candidacy-reason")?.textContent||null})));
   assert.ok(statuses.every(e=>!["ineligible","off-cycle"].includes(e.status)||e.reason));
   await page.screenshot({path:path.join(out,width+"-campaign.png")});
   assert.equal(await page.evaluate(()=>saveText()),beforeCards);
   await page.evaluate(()=>{tab="State";MET="u";render();scrollTo(0,0)});
   const beforeMap=await page.evaluate(()=>saveText());
   assert.equal(await page.locator(".nation-map-legend").count(),1);
   const mapLegend=await page.locator(".nation-map-legend").innerText();
   assert.ok(mapLegend.includes("Home state")&&/Low ·|same recorded value/i.test(mapLegend));
   await page.screenshot({path:path.join(out,width+"-nation.png")});
   assert.equal(await page.evaluate(()=>saveText()),beforeMap);
   report.push({width,case:"legacy-screens",decisions,statuses,mapLegend});
   // Actual portrait assets: preserve their resolved identity and use real, filterable chamber members.
   await page.evaluate(()=>{newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Ellis",ix:-30,start:"office",se:"comp",pri:["edu","hlt"]});G.intro=0;PCH="SH";PPF="all";PRF="all";PSORT="role";PQ="";tab="People";render()});
   const initial=await page.evaluate(()=>({count:members("SH").filter(m=>!m.P).length,visible:[...document.querySelectorAll(".person-card")].map(e=>({id:+e.dataset.person,src:e.querySelector("img.pt")?.getAttribute("src"),expected:pfFile(who(+e.dataset.person))})),state:saveText()}));
   assert.ok(initial.visible.length>0);for(const p of initial.visible)if(p.src)assert.equal(p.src,"assets/portraits/"+p.expected+".webp");
   const cards=page.locator(".person-card");await cards.first().locator("img.pt").evaluate(i=>{i.loading="eager";return i.decode()});
   if(process.env.REQUIRE_SCENE_PAINT==="1"){const im=page.locator("main[data-screen=People]>.scene img.scene-paint");await im.waitFor();await im.evaluate(i=>i.decode());assert.ok(await im.evaluate(i=>i.naturalWidth>0&&i.classList.contains("is-ready")),"People painting did not decode");assert.equal(await im.getAttribute("data-scene"),"legislative-office")}
   // Capture desktop from the top; mobile may need to scroll to the first person card.
   if(width<700)await cards.first().scrollIntoViewIfNeeded();
   const peopleShot=width+"-people.png";proof.push(await portraitProof(page,peopleShot,".person-card img.pt"));
   await page.screenshot({path:path.join(out,peopleShot)});
   // Check real keyboard focus, not just CSS source order. No gameplay actions.
   await page.locator("#people-party").focus();await page.keyboard.press("Tab");
   const focus=await page.evaluate(()=>{const e=document.activeElement,c=getComputedStyle(e);return {id:e.id,outline:c.outlineStyle,width:parseFloat(c.outlineWidth)}});assert.equal(focus.id,"people-trust");assert.notEqual(focus.outline,"none");assert.ok(focus.width>=2,"Keyboard focus lacks visible outline");
   await page.locator("#people-party").selectOption("R");
   assert.ok(await cards.count()>0);assert.ok((await cards.evaluateAll(els=>els.map(e=>e.dataset.party))).every(p=>p==="R"));
   await page.locator("#people-trust").selectOption("neutral");
   assert.ok((await cards.evaluateAll(els=>els.map(e=>e.dataset.trust))).every(p=>p==="neutral"));
   await page.getByRole("button",{name:"Clear filters",exact:true}).click();assert.equal(await cards.count(),initial.visible.length);
   await page.locator("#people-sort").selectOption("name");
   const names0=await cards.evaluateAll(els=>els.map(e=>who(+e.dataset.person).nm));assert.deepEqual(names0,[...names0].sort((a,b)=>a.localeCompare(b)));
   await page.getByRole("button",{name:"Clear filters",exact:true}).click();
   assert.equal(await page.evaluate(()=>saveText()),initial.state,"directory view or filters mutated saved simulation");
   await cards.first().click();const dossier=page.getByRole("dialog",{name:"Profile"});await dossier.waitFor();
   const profileBefore=await page.evaluate(()=>saveText());
   assert.equal(await dossier.locator(".profile-identity").count(),1);
   assert.equal(await dossier.locator(".profile-alignment-track").count(),1);
   assert.ok(await dossier.locator(".profile-alignment").innerText().then(t=>t.includes("Political alignment")));
   const geometry=await dossier.evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth,marker:parseFloat(e.querySelector(".profile-alignment-track i").style.left)}));
   assert.ok(geometry.scroll<=geometry.client+1,"Profile drawer horizontal overflow");assert.ok(geometry.marker>=0&&geometry.marker<=100,"Invalid alignment marker");
   await dossier.locator("img.pt").evaluateAll(async ims=>{for(const i of ims)i.loading="eager";await Promise.all(ims.map(i=>i.decode()))});
   await page.screenshot({path:path.join(out,width+"-profile-dossier.png")});
   await dossier.getByRole("button",{name:"Close",exact:true}).click();
   assert.equal(await page.evaluate(()=>saveText()),profileBefore,"Read-only profile changed career");
   report.push({width,case:"profile-dossier",geometry,readOnly:true});
   await page.getByRole("button",{name:"Former & candidates",exact:true}).click();assert.ok(await page.locator(".former-grid .person-card").count()>0);
   await page.getByRole("button",{name:"State House",exact:true}).click();assert.ok(await page.locator(".people-layout").count()===1);
   report.push({width,case:"people",colleagues:initial.count,cards:initial.visible.length,exactPortraitFiles:initial.visible.filter(p=>p.src).length,filters:true,profile:true,former:true});
   // Actual talk() and cvAct() handlers, with a controlled filed-bill setup.
   await page.evaluate(()=>{newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Ellis",ix:-30,start:"office",se:"comp",pri:["edu","hlt"]});G.intro=0;const bill=mkB("Education opportunity bill",[{t:"sp",k:"edu",d:44,o:1}],G.me,h0(),G.bid++);fileBill(bill,"SH",false);CHV="SH";G.foc=bill.id;tab="Legislature";render()});
   const talk=page.locator('button[onclick^="talk("]').first();await talk.click({timeout:5000});
   const room=page.locator(".meeting-room");await room.waitFor();
   if(process.env.REQUIRE_SCENE_PAINT==="1"){const im=room.locator("img.meeting-stage");await im.waitFor();await im.evaluate(i=>i.decode());assert.ok(await im.evaluate(i=>i.naturalWidth>0&&i.classList.contains("is-ready")),"Meeting painting did not decode");assert.equal(await im.getAttribute("data-scene"),"legislative-office")}
   const meeting=await page.evaluate(()=>{const e=document.querySelector(".meeting-room"),r=e.getBoundingClientRect();return {opts:G.cv.opts.map(o=>o.l),visible:[...e.querySelectorAll(".cho button")].map(x=>x.textContent),portrait:!!e.querySelector(".meeting-portrait .pt"),transcript:e.querySelector(".meeting-transcript").textContent,lines:G.cv.lines.length,right:r.right,viewport:innerWidth,bill:document.querySelector(".meeting-heading h2").textContent}});
   assert.deepEqual(meeting.visible,meeting.opts);assert.ok(meeting.portrait&&meeting.lines&&meeting.transcript);assert.ok(meeting.right<=meeting.viewport+1);assert.equal(meeting.bill,"Education opportunity bill");
   const beforeMeeting=await page.evaluate(()=>saveText());await page.evaluate(()=>render());assert.equal(await page.evaluate(()=>saveText()),beforeMeeting,"rendering negotiation changed save");
   await room.scrollIntoViewIfNeeded();
   const meetingShot=width+"-negotiation.png";proof.push(await portraitProof(page,meetingShot,".meeting-portrait img.pt"));
   await page.screenshot({path:path.join(out,meetingShot)});
   const counter=room.locator("button[onclick=\"cvAct('counter')\"]");
   let counterTested=false;
   if(await counter.count()){await counter.click();assert.equal(await page.evaluate(()=>G.cv.pick),1);await room.locator("button[onclick=\"cvAct('back')\"]").click();assert.equal(await page.evaluate(()=>G.cv.pick),0);counterTested=true}
   await room.getByRole("button",{name:"End meeting",exact:true}).click();assert.equal(await page.evaluate(()=>G.cv),null);assert.equal(await room.count(),0);
   report.push({width,case:"negotiation",lines:meeting.lines,options:meeting.opts.length,counterTested,closed:true});
   // Controlled scenario selection, real handlers: find a colleague whose actual bill
   // objection produces counteroffer options. Don't manufacture dialogue or inject G.cv.
   const target=await page.evaluate(()=>{const b=G.bills.find(x=>x.t==="Education opportunity bill"),P=b.ver[b.ch]||b.p,bb=bv(b,P);
    const candidate=members(b.ch).find(m=>{if(m.P||G.met[m.id]===G.n.q||m.rv&&m.rel<-30||m.rel<30&&G.cap<1||b.cmt&&b.cmt[m.id]>0)return false;const v=V(m,bb);if(v>.45)return false;const f=fixesFor(m,b,P,objOf(m,b,P).key);return f.length>0&&(v>=-.5||f.some(x=>x.ok))});
    if(!candidate)return null;G.foc=b.id;talk(candidate.id,b.id);return {id:candidate.id,options:G.cv?.opts.map(o=>o.id)||[]}
   });
   assert.ok(target&&target.options.includes("counter"),"fixture did not reach an actual counteroffer");
   await room.locator("button[onclick=\"cvAct('counter')\"]").click();
   const offers=await page.evaluate(()=>({pick:G.cv.pick,count:G.cv.fx.length,visible:[...document.querySelectorAll(".meeting-offers button")].length,lines:G.cv.lines.length}));
   assert.equal(offers.pick,1);assert.ok(offers.count>0);assert.equal(offers.visible,offers.count);
   await room.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,width+"-counteroffer.png")});
   await room.locator("button[onclick=\"cvAct('back')\"]").click();assert.equal(await page.evaluate(()=>G.cv.pick),0);
   await room.locator("button[onclick=\"cvAct('counter')\"]").click();
   await room.getByRole("button",{name:"Offer",exact:true}).first().click();
   const outcome=await page.evaluate(()=>({lines:G.cv.lines.length,pick:G.cv.pick,options:G.cv.opts.length,answer:G.cv.lines.at(-1)}));
   assert.ok(outcome.lines>offers.lines,"offer did not generate actual dialogue");
   await room.getByRole("button",{name:"End meeting",exact:true}).click();assert.equal(await room.count(),0);
   report.push({width,case:"counteroffer",offers:offers.count,reply:outcome.answer,closed:true});
   // Controlled election display fixture: all state names and electoral votes come from game data.
   // Deliberately hide some states in the first reporting frame; never reveal the final result early.
   const fixture=await page.evaluate(()=>{enTimer=()=>{};const ids=ORDER_.filter(id=>id==="DC"||G.S[id]),res={},ev={D:0,R:0,I:0},half={D:0,R:0,I:0},called=ids.slice(0,12);
    ids.forEach((id,i)=>{const w=i%2?"R":"D",n=id==="DC"?3:ev_(G.S[id]);res[id]={w,sh:w==="D"?50.5+i/10:49.5-i/10};ev[w]+=n;if(called.includes(id))half[w]+=n});
    G.en={yr:2028,k:"pres",title:"2028 presidential election",D:"Jordan Ellis",R:"Morgan Hayes",w:"Jordan Ellis",wp:"D",seen:0,t:0,fr:[{ids:called,ev:half,pct:24,note:"States are reporting."},{ids,ev,pct:100,note:"All states reporting."}],res,ev,close:[],sum:[],cons:"Controlled visual test"};tab="Elections";render();return {half,called:called.map(id=>sn(id)||id),ev,ids:ids.length}});
   const overlay=page.locator(".night");await overlay.waitFor();const scores=()=>page.locator(".election-score strong").allTextContents();
   assert.deepEqual(await scores(),["0","0"]);assert.equal(await page.locator(".broadcast-call").count(),0);assert.equal(await page.locator(".election-state").count(),0);assert.equal(await page.getByRole("progressbar",{name:"Election reporting"}).getAttribute("aria-valuenow"),"0");assert.equal(await page.locator(".broadcast-result").count(),0);
   await page.screenshot({path:path.join(out,width+"-election-opening.png")});
   await page.getByRole("button",{name:"Next report"}).click();
   assert.deepEqual(await scores(),[String(fixture.half.D),String(fixture.half.R)]);
   assert.equal(await page.locator(".broadcast-call").count(),fixture.called.length);assert.ok((await page.locator(".broadcast-call span").allTextContents()).every(n=>fixture.called.includes(n)));assert.equal(await page.locator(".broadcast-result").count(),0);
   const names=await page.locator(".election-state>span").allTextContents();assert.ok(names.length>0&&names.every(n=>fixture.called.includes(n)),"uncalled results leaked");
   await page.screenshot({path:path.join(out,width+"-election-reporting.png")});
   await page.getByRole("button",{name:"Skip to results"}).click();
   assert.deepEqual(await scores(),[String(fixture.ev.D),String(fixture.ev.R)]);
   assert.equal(await page.locator(".broadcast-live").innerText(),"FINAL");assert.equal(await page.getByRole("progressbar",{name:"Election reporting"}).getAttribute("aria-valuenow"),"100");assert.equal(await page.locator(".broadcast-result").count(),1);
   assert.ok(await page.locator(".broadcast-desk").evaluate(e=>e.scrollWidth<=e.clientWidth+1),"Broadcast horizontal overflow");
   await page.screenshot({path:path.join(out,width+"-election-final.png")});
   await page.getByRole("button",{name:"Continue",exact:true}).click();assert.equal(await overlay.count(),0);
   report.push({width,case:"election",openingZero:true,manualReport:true,finalStatus:true,partialVisible:names.length,states:fixture.ids,final:fixture.ev,continued:true});
   // Full-screen inventory, intentionally separate from natural careers and nested interaction proof.
   await page.evaluate(()=>{ST.pf=1;newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Ellis",ix:-30,start:"office",se:"comp",pri:["edu","hlt"],app:{...lkRand(42,0),pid:PFL[0]?.i},age:32});G.intro=0;enTimer=()=>{};render()});
   // Controlled economic subviews: separate, unscaled debt and deficit with real values.
   await page.evaluate(()=>{tab="Economy";ESUB="ov";render()});
   const initialFiscal=await page.evaluate(()=>(G.n.hist||[]).length);
   assert.equal(await page.locator(".fiscal-chart").count(),2);
   if(initialFiscal<2)assert.equal(await page.getByRole("img",{name:"Federal debt as a percentage of GDP"}).count(),0,"No fabricated trend at career start");
   const fiscalHistory=await page.evaluate(()=>{for(let i=0;i<3&&(G.n.hist||[]).length<2;i++)tick(1);G.mm=[];if(G.en)G.en.seen=1;tab="Economy";ESUB="ov";render();return (G.n.hist||[]).filter(row=>Number.isFinite(row[7])&&Number.isFinite(row[8])).length});
   assert.ok(fiscalHistory>=2,"Real quarterly fiscal history required for trend test");
   const econBefore=await page.evaluate(()=>saveText());
   const econViews=[];
   for(const [key,label] of [["ov","The nation"],["st","Your state"],["fed","Federal budget"]]){
    await page.getByRole("button",{name:label,exact:true}).click();
    assert.equal(await page.evaluate(()=>ESUB),key);
    const selected=page.locator(".economic-report .subnav button[aria-pressed=true]");assert.equal(await selected.count(),1);
    if(key!=="st"){assert.equal(await page.locator(".fiscal-chart").count(),2);const debt=page.getByRole("figure",{name:"Federal debt as a percentage of GDP"});assert.equal(await debt.count(),1);const history=await page.evaluate(()=>G.n.hist.length);if(history===0){assert.match(await debt.innerText(),/chart fills in/)}else if(history===1){assert.equal(await debt.locator(".onept").count(),1);assert.equal(await debt.locator("svg.chart").count(),0)}else assert.equal(await debt.getByRole("img",{name:"Federal debt as a percentage of GDP"}).count(),1);assert.ok(!(await page.locator(".economic-report").innerText()).includes("GDP ÷ 10"));}
    assert.equal(await page.evaluate(()=>saveText()),econBefore,"Economic navigation mutated simulation state");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1),`Economy ${key} overflows at ${width}px`);
    await page.evaluate(()=>{document.querySelector(".view")?.scrollTo(0,0);document.activeElement?.blur()});await page.mouse.move(0,0);
    await page.screenshot({path:path.join(out,width+"-economy-"+key+".png")});econViews.push(key);
   }
   report.push({width,case:"economic-subviews",views:econViews,initialFiscal,fiscalHistory,unscaledFiscalCharts:true});
   // All institutional subviews are real controls, not just top-level screenshots.
   for(const [screen,selector,labels] of [["Energy","[aria-label='Energy report']",["Your grid","The nation","Policy"]],["Justice","[aria-label='Justice report']",["Your state","Compare states"]],["Courts","[aria-label='Judicial report']",["Federal courts","Ohio courts"]],["History","[aria-label='Historical record']",["Your career","The world"]]]){
    await page.evaluate(t=>{tab=t;render()},screen);
    const scope=page.locator(selector);assert.equal(await scope.count(),1);
    const entries=[];
    for(const label of labels){const target=scope.locator(".subnav").first().getByRole("button",{name:label,exact:true});await target.click();assert.equal(await target.getAttribute("aria-pressed"),"true");await page.evaluate(()=>{document.querySelector(".view")?.scrollTo(0,0);document.activeElement?.blur()});await page.mouse.move(0,0);const file=width+"-"+screen+"-"+entries.length+".png";await page.screenshot({path:path.join(out,file)});entries.push({label,file});}
    report.push({width,case:"institutional-subviews",screen,entries});
   }
   // Editorial redesign: actual interaction and computed appearance, not only static markup.
   {
   await page.evaluate(()=>{tab="Legislature";CHV="SH";HM="party";PRO=null;render()});
   const seatCount=await page.evaluate(()=>members("SH").length),seats=page.locator(".hemi .seat");
   assert.equal(await seats.count(),seatCount);assert.equal(await page.locator(".hemi .seat-tile").count(),seatCount);
   assert.equal(await page.locator(".hemi .seat circle").count(),0);
   const target=seats.nth(Math.floor(seatCount/2)),member=Number((await target.getAttribute("onclick")).match(/\d+/)[0]);
   await target.locator(".seat-tile").click();assert.equal(await page.evaluate(()=>PRO),member);
   await page.getByRole("button",{name:"Close",exact:true}).click();
   await page.screenshot({path:path.join(out,width+"-editorial-chamber.png")});
   // Controlled vote fixture: actual chamberVote, not an invented animation or natural career claim.
   const recorded=await page.evaluate(()=>{const p=[{t:"sp",k:"edu",d:44,o:1}],b=mkB("Recorded Education Vote",p,G.me,h0(),G.bid++);fileBill(b,"SH",false);chamberVote(b,"SH",p,"passage");render();return {counts:[b.rcl.y.length,b.rcl.n.length,b.rcl.p.length,b.rcl.nv.length],ids:[...b.rcl.y,...b.rcl.n,...b.rcl.p,...b.rcl.nv],save:saveText()}});
   const roll=page.getByRole("region",{name:"Recorded roll call"});assert.equal(await roll.count(),1);
   assert.deepEqual(await roll.locator("[data-count]").evaluateAll(es=>es.map(e=>+e.dataset.count)),recorded.counts);
   await roll.getByText("View individual recorded votes",{exact:true}).click();
   assert.deepEqual(await roll.locator("[data-member]").evaluateAll(es=>es.map(e=>+e.dataset.member)),recorded.ids);
   assert.equal(await page.evaluate(()=>saveText()),recorded.save,"Roll-call disclosure must not change the save");
   await roll.screenshot({path:path.join(out,width+"-recorded-rollcall.png")});
   report.push({width,case:"recorded-rollcall",scope:"controlled actual engine roll call",counts:recorded.counts,members:recorded.ids.length,saveUnchanged:true});
   await page.evaluate(()=>{tab="State";MET="u";SSEL="";render()});
   const states=page.locator(".atlas-states .st");assert.equal(await states.count(),await page.evaluate(()=>Object.keys(MAPD).length));
   const colorado=page.locator('.atlas-states [data-id="CO"]');await colorado.focus();await colorado.press("Enter");
   assert.equal(await page.evaluate(()=>SSEL),"CO");assert.equal(await colorado.getAttribute("aria-pressed"),"true");
   await page.screenshot({path:path.join(out,width+"-editorial-nation.png")});
   await page.evaluate(()=>{tab="News";PWV=0;NWS="led";render()});
   const edition=page.locator(".press-edition").first();assert.equal(await edition.count(),1);
   const colors=await edition.evaluate(e=>{const c=getComputedStyle(e),parse=v=>v.match(/[\d.]+/g).slice(0,3).map(Number),lum=v=>parse(v).map(x=>x/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0),bg=lum(c.backgroundColor),fg=lum(c.color);return{bg,contrast:(Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)}});
   assert.ok(colors.bg<.1&&colors.contrast>=4.5,"Press must remain dark and readable");
   for(const name of ["Commonwealth Herald","The Free Dispatch"]){await page.getByRole("button",{name,exact:true}).click();assert.equal(await page.locator(".press-edition").count(),1);}
   await page.getByRole("button",{name:"The Capitol Ledger",exact:true}).click();
   await page.screenshot({path:path.join(out,width+"-editorial-press.png")});
   report.push({width,case:"editorial-redesign",seats:seatCount,selectedMember:member,selectedState:"CO",pressContrast:colors.contrast,scope:"controlled fresh game; actual clicks and keyboard, computed colors; visual review pending"});
   }
   // Dedicated graphics cohesion proof. Fresh controlled career; no artificial story or court outcomes.
   for(const vw of width===1440?[1920,1440,1280]:[420]){
    const vh=vw===1920?1080:vw===1280?720:900;
    await page.setViewportSize({width:vw,height:vh});
    await page.evaluate(()=>{newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Ellis",ix:-30,start:"office",se:"comp",pri:["edu","hlt"]});G.intro=0;tab="Stories";render()});
    const check=async(selector,label)=>{
     const el=page.locator(selector).first();assert.ok(await el.count(),label+" missing");
     const color=await el.evaluate(e=>{const c=getComputedStyle(e),rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number),lum=s=>rgb(s).map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);return {background:c.backgroundColor,image:c.backgroundImage,foreground:c.color,fg:lum(c.color)}});
     assert.ok(color.fg>.40,label+" text must remain light/readable on dark surfaces");
     assert.ok(!/rgb\((?:24[0-9]|25[0-5]), (?:24[0-9]|25[0-5]), (?:24[0-9]|25[0-5])\)/.test(color.image+" "+color.background),label+" bright paper regression");
     const overflow=await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth));
     assert.ok(overflow<=1,label+" overflow "+overflow+" at "+vw);
     await page.screenshot({path:path.join(out,vw+"-cohesion-"+label+".png")});
     return color;
    };
    await page.evaluate(()=>{tab="Office";render()});
    const facts=await page.locator(".constituency-record .row.n").evaluateAll(es=>es.map(e=>{const a=e.querySelector("span").getBoundingClientRect(),b=e.querySelector("b").getBoundingClientRect();return {gapX:b.left-a.right,gapY:b.top-a.bottom}}));
    assert.equal(facts.length,3,"Expected three constituency facts");
    assert.ok(facts.every(x=>x.gapX>=8||x.gapY>=2),"Constituency labels collide with values");
    await page.screenshot({path:path.join(out,vw+"-constituency-facts.png")});
    await page.evaluate(()=>{tab="Stories";render()});
    const story=await check(".story-command","stories");
    if(await page.locator(".case").count())await check(".case","story-case");
    await page.evaluate(()=>{tab="Draft";render()});
    await page.locator("#ttl").fill("School Access Act");await page.locator("#tx").fill("Increase education spending by $50 million.");
    assert.equal(await page.locator(".draft-toolbar h2").count(),0,"Duplicate drafting header returned");
    const editor=await check("#tx","draft-editor");
    await page.getByRole("button",{name:"Analyze bill",exact:true}).click();
    await check(".draft-analysis-title","draft-analysis");
    await page.evaluate(()=>{tab="Courts";CTV="F";render()});
    for(const label of ["Federal courts","Ohio courts"]){
     await page.getByRole("button",{name:label,exact:true}).click();
     const expected=await page.evaluate(()=>{const L=benchOf(CTV).filter(Boolean);return [L.filter(m=>m.ph<-.15).length,L.filter(m=>Math.abs(m.ph)<=.15).length,L.filter(m=>m.ph>.15).length]});
     assert.deepEqual(await page.locator(".judicial-band strong").evaluateAll(es=>es.map(e=>+e.textContent)),expected);
     assert.equal(await page.locator(".judicial-bench .spec").count(),0);
     await check(".judicial-alignment",label==="Federal courts"?"federal-court":"state-court");
    }
    await page.evaluate(()=>{tab="News";PWV=0;NWS="led";render()});
    // The Press workspace is its own paper: a press front with a newsroom plate and an edition switch,
    // not the generic editorial hero it replaced. These read that front's real identity and computed ink.
    // The Press workspace is its own paper: a press front with a newsroom plate and an edition switch,
    // not the generic editorial hero it replaced. The reader-facing checks use accessible roles (the
    // running head and the Editions navigation); only the computed ink and plate need the explicit
    // component contract, and that selector is the section's own class.
    for(const [label,key,outlet] of [["The Capitol Ledger","ledger","led"],["Commonwealth Herald","herald","her"],["The Free Dispatch","dispatch","dis"]]){
     await page.getByRole("button",{name:label,exact:true}).click();
     await check(".press-edition","press-"+key);
     const editions=page.getByRole("navigation",{name:"Editions"});
     assert.equal(await editions.count(),1,"the paper has one edition switch");
     assert.equal(await editions.getByRole("button").count(),4,"three outlets and the poll switch");
     assert.equal(await editions.getByRole("button",{name:label,exact:true}).getAttribute("aria-pressed"),"true","the switch marks the visible paper");
     assert.equal(await page.getByRole("heading",{level:2,name:label,exact:true}).count(),1,"the running head names "+label);
     assert.equal(await page.evaluate(()=>NWS),outlet,"the edition switch reads the real outlet");
     const front=await page.evaluate(()=>{
      const lum=v=>{const c=v.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)});return c.reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)};
      const paper=document.querySelector("main.view>.press-front"),head=paper?.querySelector("h2"),art=paper?.querySelector("img.press-front-art");
      return {papers:document.querySelectorAll("main.view>.press-front").length,generic:document.querySelectorAll("main.view>.scene").length,
       ink:head?lum(getComputedStyle(head).color):0,paper:paper?lum(getComputedStyle(paper).backgroundColor):1,
       scene:art?art.dataset.scene:null,ready:!!(art&&art.complete&&art.naturalWidth>0)};
     });
     assert.equal(front.papers,1,"the press front is the screen's only masthead");
     assert.equal(front.generic,0,"no generic scene banner sits above the paper");
     assert.equal(front.scene,"news-room","the front draws the newsroom plate");
     assert.ok(front.ready,"the newsroom plate decoded");
     assert.ok(front.paper<.1&&front.ink>.4,"the press front must not fall back to parchment paper");
    }
    report.push({width:vw,height:vh,case:"graphics-cohesion",story,editor,courtDistributionVerified:true});
   }
   await page.setViewportSize({width,height:900});
   const registered=await page.evaluate(()=>TABS.map(t=>t[0]));
   const inventory=[];
   for(const screen of registered){
    assert.match(screen,/^[A-Za-z]+$/);
    await page.evaluate(t=>{tab=t;PRO=null;render();document.querySelector(".view")?.scrollTo(0,0);scrollTo(0,0);document.activeElement?.blur();window.tipHide?.()},screen);
    await page.mouse.move(0,0);
    // Only in evidence capture, request visible portraits early and wait for real decoding.
    const renderTiming=await page.evaluate(async()=>{const t=performance.now();render();const js=performance.now()-t;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {renderMs:Math.round(js*10)/10,frameSettledMs:Math.round((performance.now()-t)*10)/10,domNodes:document.querySelectorAll(".view *").length}});
    const portraitReadiness=await page.evaluate(async()=>{const ims=[...document.querySelectorAll(".view img")].filter(e=>{const r=e.getBoundingClientRect();return e.getAttribute("src")?.includes("assets/portraits/")&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight});for(const i of ims)i.loading="eager";await Promise.allSettled(ims.map(i=>i.decode()));return {visible:ims.length,decoded:ims.filter(i=>i.complete&&i.naturalWidth>0).length}});
    if(["Economy","Justice","Energy","Courts","History"].includes(screen)){assert.equal(await page.locator("main.view .report-hero").count(),1,`${screen} requires one dedicated hero at ${width}px`);assert.equal(await page.locator("main.view>.scene").count(),0,`${screen} has duplicate generic title banner at ${width}px`);}
    // Each of these screens owns a different banner in production: Elections a painted editorial hero,
    // State the report masthead, Press its press front. Check the banner that really exists, at the top
    // of the view, and that no generic scene banner is stacked above it.
    const owned={Elections:".editorial-hero",State:".rp-mast",News:".paper.press-edition.press-front"}[screen];
    if(owned){assert.equal(await page.locator("main.view>"+owned).count(),1,`${screen} dedicated ${owned} missing at ${width}px`);if(screen!=="Elections")assert.equal(await page.locator("main.view>.scene").count(),0,`${screen} has a duplicate generic title banner at ${width}px`);}
    const row=await page.evaluate(async()=>{
     const v=document.querySelector(".view");if(!v)throw Error("Missing screen content");
     const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=="hidden"};
     const scene=[...v.querySelectorAll("img.scene-paint")].filter(visible);
     await Promise.allSettled(scene.map(e=>e.decode()));
     const controls=[...v.querySelectorAll("button,input,select,textarea,[role=button]")].filter(visible);
     const all=[...v.querySelectorAll("h1,h2,h3,h4,button,p,small,label")].filter(visible);
     const fonts={};for(const e of all){const k=getComputedStyle(e).fontFamily;fonts[k]=(fonts[k]||0)+1}
     return {scene:scene.map(e=>({key:e.dataset.scene,decoded:e.complete&&e.naturalWidth>0})),controls:controls.length,disabled:controls.filter(e=>e.disabled).length,headings:[...v.querySelectorAll("h1,h2,h3")].slice(0,12).map(e=>e.textContent.trim().slice(0,150)),fonts,textChars:v.innerText.length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),visualReview:"pending"};
    });
    assert.ok(row.overflow<=1,`${screen} overflows by ${row.overflow}px at ${width}px`);
    assert.equal(portraitReadiness.decoded,portraitReadiness.visible,`${screen}: visible portraits failed to decode`);
    const screenshot=width+"-atlas-"+screen+".png";await page.screenshot({path:path.join(out,screenshot)});inventory.push({screen,screenshot,...row,portraitReadiness,renderTiming});
   }
   assert.equal(new Set(inventory.map(x=>x.screen)).size,registered.length);
   report.push({width,case:"screen-atlas",scope:"controlled legislator, top-level only; nested interactions require separate proof",registered,inventory});
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close()}
 fs.writeFileSync(path.join(out,"portrait-raster-proof.json"),JSON.stringify(proof,null,2));
 assert.ok(widths.every(w=>report.some(r=>r.width===w&&r.case==="screen-atlas")),"Missing expected atlas viewport");
 fs.writeFileSync(path.join(out,"viewport-profile.json"),JSON.stringify({profile:viewProfile,widths,narrowDesktopReflowRetained:viewProfile!=="mobile"},null,2));
 fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,2));console.log("Gameplay art verification:",JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
