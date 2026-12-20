"use strict";
// Independent Windows qualification of the actual repository source (not the ZIP package):
// renderer parity, persistent legacy export/import, hosted ?storage=idb worker and rollback,
// two-tab conflicts, orphan labels, bounded queue, worker failure, quota failure and migration.
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),os=require("node:os"),crypto=require("node:crypto"),assert=require("node:assert/strict"),cp=require("node:child_process");
const ROOT=path.resolve(__dirname,"../../..");
const OUT=path.resolve(process.argv[2]||path.join(ROOT,"docs/tech-default/windows.json"));
const SHOTS=path.resolve(process.argv[3]||path.join(ROOT,"docs/tech-default/windows-shots"));
const {chromium}=require(path.join(ROOT,"node_modules/playwright"));
const trace=JSON.parse(fs.readFileSync(path.join(ROOT,"docs/tech-next/natural-walk.json"),"utf8"));
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg",".svg":"image/svg+xml"};
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const shaText=t=>crypto.createHash("sha256").update(String(t)).digest("hex");
const normText=t=>{const x=JSON.parse(t);if(x.G&&x.G.en)delete x.G.en.t;return JSON.stringify(x)};
const normSha=t=>shaText(normText(t));
const CHROME=["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(p=>fs.existsSync(p));
const LAUNCH={executablePath:process.env.CHROME_PATH||CHROME||undefined,headless:true,args:["--disable-gpu","--force-color-profile=srgb","--font-render-hinting=none","--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows"]};
const result={schema:"republic.tech-default.windows-qualification/1",createdAt:new Date().toISOString(),ok:false,environment:{},renderer:{rows:[],keyboard:[],interactions:[],errors:[]},storage:{cases:{},errors:[]},power:{cases:{},errors:[]},limitations:[]};
const save=()=>{fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify(result,null,2)+"\n")};
function host(){return new Promise((ok,no)=>{const s=http.createServer((req,res)=>{try{const u=new URL(req.url,"http://x"),f=path.resolve(ROOT,"."+decodeURIComponent(u.pathname));if(!f.startsWith(ROOT+path.sep)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}res.setHeader("Content-Type",types[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch(e){res.writeHead(404).end()}});s.once("error",no);s.listen(0,"127.0.0.1",()=>ok(s))})}
async function settle(p,images=true){
 await p.waitForFunction(()=>typeof SB!=="undefined"&&(!SB.enabled||(SB.ready&&!SB.busy&&!SB.pending)));
 await p.evaluate(()=>document.fonts.ready);
 if(images){
  await p.waitForFunction(()=>[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth}).every(i=>i.complete&&i.naturalWidth>0),null,{timeout:10000}).catch(()=>{});
  await p.evaluate(async()=>{await Promise.all([...document.images].filter(i=>i.complete&&i.naturalWidth>0).map(i=>Promise.race([i.decode().catch(()=>{}),new Promise(r=>setTimeout(r,2000))])));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))});
 } else await p.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
}
async function wizard(p,rec,name){
 for(const [type,sel,value] of rec.wizard.actions){
  const l=p.locator(sel);
  if(type==="click"){
   if(sel.includes('data-g="pid"')){for(let i=0;i<20;i++){if(await l.isVisible().catch(()=>false))break;await p.locator('button[data-k="pf-next"]').click();await p.waitForTimeout(50)}}
   await l.click();
   if(sel.includes("mnNew")){await p.waitForTimeout(80);const fresh=p.locator('button[onclick="startFresh()"]');if(await fresh.count())await fresh.click()}
  }else if(type==="fill")await l.fill(sel==="#ng-nm"&&name?name:value);
  else if(type==="select")await l.selectOption(value);
  else throw Error(type);
 }
 await p.waitForFunction(()=>G&&!MN.on);await settle(p);
}
async function digest(p){return p.evaluate(()=>{const state=JSON.parse(saveText());if(state.G&&state.G.en)delete state.G.en.t;return {state:JSON.stringify(state),app:document.querySelector("#app").innerHTML,bar:document.querySelector("#bar").innerHTML,focus:document.activeElement?document.activeElement.outerHTML.slice(0,400):null,viewScroll:document.querySelector("main.view")?.scrollTop??null,mainScroll:document.querySelector(".shell > .main")?.scrollTop??null,drawer:!!document.querySelector("div.drawer"),overflow:document.documentElement.scrollWidth>innerWidth,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.getAttribute("src"))}})}
async function shot(p){const b=await p.screenshot({animations:"disabled"});return {hash:sha(b),buffer:b}}
async function clickTab(p,tab){await p.locator('aside.rail button[onclick="tab=\''+tab+'\';PRO=null;render()"]').click();await settle(p)}
async function openArchive(p){if(await p.locator("aside.rail").count()){await p.getByRole("button",{name:"Main menu",exact:true}).click();await settle(p)}await p.locator('button[onclick="mnGo(\'load\')"]').last().click();await settle(p)}
const storeState=p=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage[k]])));
const record=(p,k="A")=>p.evaluate(k=>new Promise((resolve,reject)=>{const r=indexedDB.open("republic-careers-v1");r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction("slots"),g=t.objectStore("slots").get(k);t.oncomplete=()=>{db.close();resolve(g.result||null)};t.onerror=()=>reject(t.error)}}),k);
async function launchPersistent(dir,viewport={width:1440,height:900}){return chromium.launchPersistentContext(dir,{...LAUNCH,viewport,acceptDownloads:true})}
async function runRenderer(b,base){
 const tabs=["Office","Stories","People","Elections","Legislature","Draft","Laws","Executive","Courts","Justice","State","Economy","Energy","News","History","Office"];
 const resolutions=[[1280,720],[1440,900],[1920,1080]],careers=[{key:"OH",rec:trace.cases[0],name:"Explorer North"},{"key":"CA",rec:trace.cases[1],name:"Explorer West"}];
 fs.mkdirSync(SHOTS,{recursive:true});
 for(const car of careers)for(const [w,h] of resolutions){
  const xs={};
  for(const k of ["standard","optimized"]){
   const c=await b.newContext({viewport:{width:w,height:h}});const p=await c.newPage();const errors=[];p.on("pageerror",e=>errors.push(String(e)));
   await p.goto(base+(k==="optimized"?"?tfui=1":""));await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await settle(p);await wizard(p,car.rec,car.name);
   xs[k]={c,p,errors};
  }
  const sampleSet=new Set((w===1440&&car.key==="OH")?["Office","Legislature"]:(w===1440&&car.key==="CA")?["Office","State"]:[]);
  for(const tab of tabs){
   const snap={};
   for(const k of ["standard","optimized"]){
    const p=xs[k].p;await clickTab(p,tab);
    const im=await shot(p);const d=await digest(p);snap[k]={im,d};
    if(sampleSet.has(tab)&&tabs.indexOf(tab)===tabs.lastIndexOf(tab))fs.writeFileSync(path.join(SHOTS,`${car.key}-${w}x${h}-${tab}-${k}.png`),im.buffer);
   }
   const a=snap.standard,c=snap.optimized;
   const row={id:`${car.key}-${w}x${h}-${tab}`,career:car.key,w,h,tab,pixelExact:a.im.hash===c.im.hash,domExact:a.d.app===c.d.app&&a.d.bar===c.d.bar,focusExact:a.d.focus===c.d.focus,scrollExact:a.d.viewScroll===c.d.viewScroll&&a.d.mainScroll===c.d.mainScroll,stateExact:a.d.state===c.d.state,drawer:[a.d.drawer,c.d.drawer],overflow:[a.d.overflow,c.d.overflow],broken:[a.d.broken,c.d.broken],hashes:{standard:a.im.hash,optimized:c.im.hash},stateHash:shaText(a.d.state)};
   result.renderer.rows.push(row);
   if(!row.pixelExact||!row.domExact||!row.focusExact||!row.scrollExact||!row.stateExact||row.overflow.some(Boolean)||row.broken.some(x=>x.length))result.renderer.errors.push({id:row.id,pixelExact:row.pixelExact,domExact:row.domExact,focusExact:row.focusExact,scrollExact:row.scrollExact,stateExact:row.stateExact,overflow:row.overflow,broken:row.broken});
   if(sampleSet.has(tab)&&tabs.indexOf(tab)===tabs.lastIndexOf(tab)){// keep first occurrence only
    sampleSet.delete(tab);result.renderer.samples??=[];result.renderer.samples.push({id:row.id,standard:path.relative(ROOT,path.join(SHOTS,`${car.key}-${w}x${h}-${tab}-standard.png`)),optimized:path.relative(ROOT,path.join(SHOTS,`${car.key}-${w}x${h}-${tab}-optimized.png`)),hash:a.im.hash})}
  }
  result.renderer.samples??=[];
  // keyboard parity
  const kb={};
  for(const k of ["standard","optimized"]){
   const p=xs[k].p;
   await p.locator('aside.rail button[onclick="tab=\'Office\';PRO=null;render()"]').focus();await p.keyboard.press("Enter");await settle(p);
   await p.keyboard.press("Tab");const focus=await p.evaluate(()=>({tag:document.activeElement?.tagName,label:document.activeElement?.getAttribute("aria-label"),text:(document.activeElement?.textContent||"").trim().slice(0,80)}));
   await p.getByRole("button",{name:"Main menu",exact:true}).focus();await p.keyboard.press("Enter");await settle(p);
   const menu=await p.getByRole("button",{name:/Resume career/}).count();
   await p.getByRole("button",{name:/Resume career/}).focus();await p.keyboard.press("Enter");await settle(p);
   const resumed=await p.evaluate(()=>!!G&&!MN.on);
   kb[k]={focus,menu,resumed};
  }
  const kbRow={career:car.key,w,h,standard:kb.standard,optimized:kb.optimized,exact:JSON.stringify(kb.standard)===JSON.stringify(kb.optimized)&&kb.standard.resumed};
  result.renderer.keyboard.push(kbRow);
  if(!kbRow.exact)result.renderer.errors.push({keyboard:kbRow});
  // scroll parity on People: open/close Save drawer preserves the scroll container position
  const sc={};
  for(const k of ["standard","optimized"]){
   const p=xs[k].p;await clickTab(p,"People");
   await p.evaluate(()=>{const m=document.querySelector(".shell > .main");m.scrollTop=220});
   await p.locator('aside.rail button[aria-label="Save and load"]').click();await settle(p);
   await p.keyboard.press("Escape");await settle(p);
   sc[k]=await p.evaluate(()=>({main:document.querySelector(".shell > .main").scrollTop,focus:document.activeElement?.outerHTML.slice(0,300),drawer:!!document.querySelector("div.drawer")}));
  }
  const scRow={career:car.key,w,h,standard:sc.standard,optimized:sc.optimized,exact:JSON.stringify(sc.standard)===JSON.stringify(sc.optimized)&&sc.standard.main>0&&!sc.standard.drawer};
  result.renderer.interactions.push({type:"scroll-drawer",...scRow});
  if(!scRow.exact)result.renderer.errors.push({scroll:scRow});
  // element interactions at 1440 only
  if(w===1440){
   const names=["drawer_save","drawer_help","draft_typed","people_search","main_menu","resumed"];
   const store={},tabScroll={};
   for(const k of ["standard","optimized"]){
    const p=xs[k].p;store[k]={};
    const capture=async name=>{await p.mouse.move(1,1);await p.evaluate(()=>{const t=document.getElementById("tip");if(t)t.classList.remove("on")});await p.waitForFunction(()=>{const t=document.getElementById("tip");return !t||getComputedStyle(t).opacity==="0"},{timeout:1000}).catch(()=>{});await settle(p);const im=await shot(p);if(process.env.WQ_DEBUG)fs.writeFileSync(path.join(process.env.WQ_DEBUG,`${car.key}-${w}-${k}-${name}.png`),im.buffer);const d=await digest(p);store[k][name]={hash:im.hash,d}};
    await clickTab(p,"Office");tabScroll[k]=await p.evaluate(()=>document.querySelector(".shell > .main").scrollTop);
    await p.locator('aside.rail button[aria-label="Save and load"]').click();await settle(p);await capture("drawer_save");
    await p.keyboard.press("Escape");await settle(p);await p.getByRole("button",{name:"How to Play"}).click();await settle(p);await capture("drawer_help");
    await p.keyboard.press("Escape");await settle(p);await clickTab(p,"Draft");
    const ta=p.locator("textarea").first();if(await ta.count()){await ta.click();await ta.fill("Raise the minimum wage by $2. ");await capture("draft_typed")}
    await clickTab(p,"People");const search=p.locator('input[type="search"],input[placeholder*="Search"],input[aria-label*="Search"]').first();if(await search.count()){await p.evaluate(()=>{document.querySelector(".shell > .main").scrollTop=320});await search.focus();await p.keyboard.type("a");await capture("people_search")}
    await p.getByRole("button",{name:"Main menu",exact:true}).click();await settle(p);await capture("main_menu");
    await p.getByRole("button",{name:/Resume career/}).click();await settle(p);await capture("resumed");
   }
   const tsRow={type:"scroll-tab",career:car.key,w,h,standard:tabScroll.standard,optimized:tabScroll.optimized,exact:tabScroll.standard===0&&tabScroll.optimized===0};result.renderer.interactions.push(tsRow);if(!tsRow.exact)result.renderer.errors.push(tsRow);
   for(const name of names){const a=store.standard[name],c=store.optimized[name];if(!a||!c)continue;const row={type:"interaction",career:car.key,w,h,name,pixelExact:a.hash===c.hash,domExact:a.d.app===c.d.app&&a.d.bar===c.d.bar,focusExact:a.d.focus===c.d.focus,scrollExact:a.d.viewScroll===c.d.viewScroll&&a.d.mainScroll===c.d.mainScroll,stateExact:a.d.state===c.d.state,scroll:{standard:{view:a.d.viewScroll,main:a.d.mainScroll},optimized:{view:c.d.viewScroll,main:c.d.mainScroll}}};result.renderer.interactions.push(row);if(!row.pixelExact||!row.domExact||!row.focusExact||!row.scrollExact||!row.stateExact)result.renderer.errors.push(row)}
  }
  for(const k of ["standard","optimized"]){if(xs[k].errors.length)result.renderer.errors.push({career:car.key,w,h,pageErrors:xs[k].errors});await xs[k].c.close()}
 }
}
async function runStorage(b,base,tmp){
 const fileUrl="file:///"+ROOT.replace(/\\/g,"/")+"/index.html";
 const legacyDir=path.join(tmp,"legacy"),exportFile=path.join(tmp,"legacy-export.json");
 let sourceRaw,sourceNorm,sourceStore;
 // 1. actual file:// legacy game: create, advance 2 quarters, manual save slot 1, export
 {
  const c=await launchPersistent(legacyDir);const p=c.pages()[0]||await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(fileUrl);await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await settle(p);await wizard(p,trace.cases[0],"Legacy Windows");
  for(let i=0;i<2;i++){await p.locator('#bar button[onclick="nq(1)"]').click();await settle(p)}
  await openArchive(p);await p.locator('button[onclick="sv(\'1\')"]').click();await settle(p);
  sourceRaw=await p.evaluate(()=>saveText());sourceNorm=normSha(sourceRaw);sourceStore=await storeState(p);
  const evt=p.waitForEvent("download");await p.getByRole("button",{name:"Export career to file"}).click();const dl=await evt;await dl.saveAs(exportFile);
  const fileText=fs.readFileSync(exportFile,"utf8");
  result.storage.cases.legacyFileExport={legacyFlag:await p.evaluate(()=>SB.enabled),quarter:JSON.parse(sourceRaw).G.n.q,bytes:Buffer.byteLength(sourceRaw),hash:shaText(sourceRaw),norm:sourceNorm,exportMatchesLive:fileText===sourceRaw,exportHash:shaText(fileText),storageKeys:Object.keys(sourceStore),pageErrors:errs,pass:fileText===sourceRaw&&await p.evaluate(()=>SB.enabled===false)};
  await c.close();
 }
 // 2. fresh hosted IndexedDB profile, default worker: import, auto-save rev1, reopen Continue, save/quit, reopen Continue
 const idbDir=path.join(tmp,"idb");
 let workerStoredHash;
 {
  const c=await launchPersistent(idbDir);let p=c.pages()[0]||await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(base+"?storage=idb");await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await settle(p);
  const flagsBefore=await p.evaluate(()=>({enabled:SB.enabled,ready:SB.ready,worker:saveWorkerEnabled(),metas:SB.metas}));
  await openArchive(p);await p.locator("#imp").setInputFiles(exportFile);await p.waitForFunction(()=>G&&!MN.on);await settle(p);
  const imported=await p.evaluate(()=>saveText()),rec=await record(p,"A");
  const toast=await p.locator(".toast").innerText().catch(()=>"");
  const workerInfo=await p.evaluate(()=>({worker:!!SBWorker,workerId:SBWorkerId,pending:SB.pending,busy:SB.busy,errors:{...SB.errors}}));
  workerStoredHash=rec&&shaText(rec.text);
  result.storage.cases.defaultWorkerImport={flagsBefore,workerInfo,record:rec&&{revision:rec.revision,exact:rec.text===imported,hash:shaText(rec.text),meta:rec.meta},normMatchesSource:normSha(imported)===sourceNorm,toast,pageErrors:errs,pass:normSha(imported)===sourceNorm&&!!rec&&rec.revision===1&&rec.text===imported&&workerInfo.worker&&workerInfo.workerId>=1&&/saved to autosave/i.test(toast)};
  // advance one quarter, Save and quit, close/reopen
  await p.locator('#bar button[onclick="nq(1)"]').click();await settle(p);
  const savedQ=await p.evaluate(()=>saveText());
  await p.getByRole("button",{name:"Main menu",exact:true}).click();await settle(p);
  await p.getByRole("button",{name:/Save and quit/}).click();await p.waitForFunction(()=>MN.v==="bye");await settle(p);
  const quitRecord=await record(p,"A");
  result.storage.cases.defaultWorkerImport.saveAndQuit={byeVisible:await p.evaluate(()=>MN.v==="bye"),storedSame:!!quitRecord&&quitRecord.text===savedQ,revision:quitRecord&&quitRecord.revision,pass:!!quitRecord&&quitRecord.text===savedQ};
  await c.close();
  const c2=await launchPersistent(idbDir);const p2=c2.pages()[0]||await c2.newPage();const errs2=[];p2.on("pageerror",e=>errs2.push(String(e)));
  await p2.goto(base+"?storage=idb");await settle(p2);
  const continueCount=await p2.getByRole("button",{name:/^Continue/}).count();
  await p2.getByRole("button",{name:/^Continue/}).first().click();await p2.waitForFunction(()=>G&&!SB.busy);await settle(p2);
  const continued=await p2.evaluate(()=>saveText());
  result.storage.cases.defaultWorkerReopen={continueCount,quarter:JSON.parse(continued).G.n.q,exact:savedQ===continued,hash:shaText(continued),pageErrors:errs2,pass:continueCount===1&&savedQ===continued&&errs2.length===0};
  await c2.close();
 }
 // 3. explicit saveworker=0 rollback
 {
  const dir=path.join(tmp,"rollback");const c=await launchPersistent(dir);let p=c.pages()[0]||await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(base+"?storage=idb&saveworker=0");await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await settle(p);
  const flags=await p.evaluate(()=>({enabled:SB.enabled,ready:SB.ready,worker:saveWorkerEnabled(),workerObj:!!SBWorker}));
  await openArchive(p);await p.locator("#imp").setInputFiles(exportFile);await p.waitForFunction(()=>G&&!MN.on);await settle(p);
  const imported=await p.evaluate(()=>saveText()),rec=await record(p,"A");
  await p.reload();await settle(p);await p.getByRole("button",{name:/^Continue/}).first().click();await p.waitForFunction(()=>G&&!SB.busy);await settle(p);
  const cont=await p.evaluate(()=>saveText());
  result.storage.cases.rollbackSaveworker0={flags,record:rec&&{revision:rec.revision,exact:rec.text===imported,hash:shaText(rec.text)},normMatchesSource:normSha(imported)===sourceNorm,reloadContinueExact:cont===imported,matchesWorkerStored:!!rec&&shaText(rec.text)===workerStoredHash,pageErrors:errs,pass:!flags.worker&&flags.enabled&&rec&&rec.revision===1&&rec.text===imported&&normSha(imported)===sourceNorm&&cont===imported&&shaText(rec.text)===workerStoredHash};
  await c.close();
 }
 // 4. same-origin legacy localStorage: read/load without automatic migration; save writes IDB and preserves legacy
 {
  const dir=path.join(tmp,"mixed");const c=await launchPersistent(dir);let p=c.pages()[0]||await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(base);await settle(p);
  await p.evaluate(raw=>{localStorage.setItem("rps1",raw);localStorage.setItem("rpm1",JSON.stringify({nm:"Legacy Slot",when:"Q3 2027",home:"OH"}))},sourceRaw);
  const beforeStore=await storeState(p);
  await p.goto(base+"?storage=idb");await settle(p);
  const metas=await p.evaluate(()=>SB.metas);
  const beforeIdb=await record(p,"1"),afterOpenStore=await storeState(p),idbOnOpen=await record(p,"1");
  await openArchive(p);await p.locator('button[onclick="mnLoad(\'1\')"]').first().click();await p.waitForFunction(()=>G&&!SB.busy);await settle(p);
  const loadedRaw=await p.evaluate(()=>saveText()),afterLoadStore=await storeState(p);
  await openArchive(p);await p.locator('button[onclick="sv(\'1\')"]').click();await settle(p);
  const savedRec=await record(p,"1"),afterSaveStore=await storeState(p);
  result.storage.cases.sameOriginLegacy={metaShown:metas["1"],idbBefore:beforeIdb,idbOnOpen,loadedNormMatches:normSha(loadedRaw)===sourceNorm,idbSavedRevision:savedRec&&savedRec.revision,idbSavedExact:savedRec&&savedRec.text===loadedRaw,legacyStoreUnchangedOpen:JSON.stringify(beforeStore)===JSON.stringify(afterOpenStore),legacyStoreUnchangedLoad:JSON.stringify(beforeStore)===JSON.stringify(afterLoadStore),legacyStoreUnchangedSave:JSON.stringify(beforeStore)===JSON.stringify(afterSaveStore),pageErrors:errs,pass:metas["1"]&&metas["1"].nm==="Legacy Slot"&&beforeIdb===null&&idbOnOpen===null&&normSha(loadedRaw)===sourceNorm&&savedRec&&savedRec.revision===1&&savedRec.text===loadedRaw&&JSON.stringify(beforeStore)===JSON.stringify(afterSaveStore)};
  await c.close();
 }
 // 5. two-tab stale/occupied and orphan confirmation
 const tabsDir=path.join(tmp,"tabs");
 {
  const c=await launchPersistent(tabsDir);const pa=c.pages()[0]||await c.newPage(),pb=await c.newPage();const errs=[];for(const p of [pa,pb])p.on("pageerror",e=>errs.push(String(e)));
  for(const p of [pa,pb]){await p.goto(base+"?storage=idb");await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await settle(p)}
  await wizard(pa,trace.cases[0],"Tab Alpha");await wizard(pb,trace.cases[0],"Tab Beta");
  await pb.evaluate(()=>{MN.on=1;MN.v="ask";MN.ask="load";MN.arg="1";render()});
  const initialButtons=await pb.locator(".mn button").allInnerTexts();
  const stale={initialOffersSlot2:initialButtons.some(x=>/Slot 2/.test(x)),initialButtons};
  await pa.evaluate(()=>sv("2",1));await settle(pa);
  stale.slot2Alpha=(await record(pa,"2"))?.meta?.nm;
  await pb.locator('button[onclick="askSave(\'2\')"]').click();await pb.waitForFunction(()=>!SB.busy);await settle(pb);
  stale.afterStale={saveError:await pb.evaluate(()=>MN.saveError),metas2:(await pb.evaluate(()=>SB.metas["2"]))?.nm,errors2:await pb.evaluate(()=>SB.errors["2"]||null),liveName:await pb.evaluate(()=>G.me.nm),askOpen:await pb.evaluate(()=>MN.on&&MN.v==="ask"),buttons:await pb.locator(".mn button").allInnerTexts()};
  stale.slot2StillAlpha=(await record(pb,"2"))?.meta?.nm;
  stale.updatedOffersSlot3=stale.afterStale.buttons.some(x=>/Save this career to Slot 3/.test(x))&&!stale.afterStale.buttons.some(x=>/Slot 2/.test(x));
  await pb.evaluate(()=>sv("2",0));await settle(pb);
  stale.directStaleError=await pb.evaluate(()=>SB.errors["2"]||null);stale.directStillAlpha=(await record(pb,"2"))?.meta?.nm;
  await pb.evaluate(()=>sv("1",1));await settle(pb);stale.pbSlot1=(await record(pb,"1"))?.meta?.nm;
  await pa.evaluate(()=>sv("3",1));await settle(pa);
  const pc=await c.newPage();pc.on("pageerror",e=>errs.push(String(e)));
  await pc.goto(base+"?storage=idb");await settle(pc);await wizard(pc,trace.cases[0],"Tab Gamma");
  await pc.evaluate(()=>{MN.on=1;MN.v="ask";MN.ask="replace";render()});
  const occupiedButtons=await pc.locator(".mn button").allInnerTexts(),occupiedStatus=await pc.locator('p[role=status]').innerText();
  const occupied={buttons:occupiedButtons,status:occupiedStatus,hasSaveSlot:occupiedButtons.some(x=>/Save this career to Slot/.test(x)),allBlocked:await pc.evaluate(()=>["1","2","3"].every(k=>!askSlotEmpty(k)))};
  result.storage.cases.twoTab={stale,occupied,slot1:(await record(pc,"1"))?.meta?.nm,slot2:(await record(pc,"2"))?.meta?.nm,slot3:(await record(pc,"3"))?.meta?.nm,pageErrors:errs,pass:stale.initialOffersSlot2&&stale.slot2Alpha==="Tab Alpha"&&/slot changed/i.test(stale.afterStale.saveError)&&stale.afterStale.metas2==="Tab Alpha"&&/changed in another tab/.test(stale.afterStale.errors2||"")&&stale.afterStale.liveName==="Tab Beta"&&stale.afterStale.askOpen&&stale.updatedOffersSlot3&&stale.slot2StillAlpha==="Tab Alpha"&&/changed in another tab/.test(stale.directStaleError||"")&&stale.directStillAlpha==="Tab Alpha"&&stale.pbSlot1==="Tab Beta"&&occupied.hasSaveSlot===false&&/No empty manual save slot/.test(occupied.status)&&occupied.allBlocked&&errs.length===0};
  await c.close();
 }
 {
  const dir=path.join(tmp,"orphan");const c=await launchPersistent(dir);let p=c.pages()[0]||await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(base);await settle(p);
  await p.evaluate(()=>{localStorage.setItem("rpm2",JSON.stringify({nm:"Orphan Label",home:"OH",when:"Q1 2029"}))});
  const before=await storeState(p);
  await p.goto(base+"?storage=idb");await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await settle(p);
  await wizard(p,trace.cases[0],"Orphan Test");
  await p.evaluate(()=>sv("1",1));await settle(p);await p.evaluate(()=>sv("3",1));await settle(p);
  await p.evaluate(()=>{MN.on=1;MN.v="ask";MN.ask="replace";render()});
  const buttons=await p.locator(".mn button").allInnerTexts(),status=await p.locator('p[role=status]').innerText();
  const after=await storeState(p),idb2=await record(p,"2");
  result.storage.cases.orphanLabel={metas2:await p.evaluate(()=>SB.metas["2"]),askSlotEmpty2:await p.evaluate(()=>askSlotEmpty("2")),buttons,status,idb2,labelUnchanged:before.rpm2===after.rpm2,pageErrors:errs,pass:buttons.some(x=>/Save this career to Slot/.test(x))===false&&/No empty manual save slot/.test(status)&&before.rpm2===after.rpm2&&idb2===null&&errs.length===0};
  await c.close();
 }
 // 6. three-deep queue block before a quarter, including keyboard shortcut
 {
  const dir=path.join(tmp,"queue");const c=await launchPersistent(dir);let p=c.pages()[0]||await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(base+"?storage=idb");await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await settle(p);await wizard(p,trace.cases[0],"Queue Test");
  await p.evaluate(()=>{window.__hold=true;window.__holdResolvers=[];window.__writes=[];const orig=SB.store.write.bind(SB.store);SB.store.write=(k,text,meta)=>new Promise(resolve=>{window.__writes.push({k,q:JSON.parse(text).G.n.q,meta});const run=()=>resolve(orig(k,text,meta));if(window.__hold)window.__holdResolvers.push(run);else run()})});
  for(let i=0;i<3;i++){await p.locator('#bar button[onclick="nq(1)"]').click();await p.evaluate(()=>new Promise(r=>setTimeout(r,40)))}
  const pendingState=await p.evaluate(()=>({pending:SB.pending,q:G.n.q,starts:window.__writes.length}));
  const before=await p.evaluate(()=>saveText());
  await p.locator('#bar button[onclick="nq(1)"]').click();await p.evaluate(()=>new Promise(r=>setTimeout(r,40)));
  const afterClick=await p.evaluate(()=>({pending:SB.pending,q:G.n.q,save:saveText(),toast:document.querySelector(".toast")?.innerText||""}));
  await p.locator("main.view").click({position:{x:5,y:5}}).catch(()=>{});
  await p.keyboard.press("n");await p.evaluate(()=>new Promise(r=>setTimeout(r,40)));
  const afterKey=await p.evaluate(()=>({pending:SB.pending,q:G.n.q,save:saveText(),toast:document.querySelector(".toast")?.innerText||""}));
  await p.evaluate(()=>{window.__hold=false;window.__holdResolvers.forEach(f=>f());window.__holdResolvers=[]});await settle(p);
  const rec=await record(p,"A"),live=await p.evaluate(()=>saveText());
  result.storage.cases.queueBlock={pendingState,clickBlocked:afterClick.save===before&&afterClick.q===pendingState.q&&afterClick.pending===3,clickToast:afterClick.toast,keyBlocked:afterKey.save===before&&afterKey.q===pendingState.q&&afterKey.pending===3,keyToast:afterKey.toast,afterRelease:{pending:await p.evaluate(()=>SB.pending),writes:await p.evaluate(()=>window.__writes.map(w=>w.q)),revision:rec&&rec.revision,storedExact:!!rec&&rec.text===live,storedQ:rec&&JSON.parse(rec.text).G.n.q},pageErrors:errs,pass:afterClick.save===before&&afterClick.q===pendingState.q&&afterClick.pending===3&&/Three saves/.test(afterClick.toast)&&afterKey.save===before&&afterKey.q===pendingState.q&&afterKey.pending===3&&/Three saves/.test(afterKey.toast)&&!!rec&&rec.text===live&&JSON.parse(rec.text).G.n.q===3&&errs.length===0};
  await c.close();
 }
 // 7. worker failure preserves committed save and retry succeeds
 {
  const dir=path.join(tmp,"worker");const c=await launchPersistent(dir);let p=c.pages()[0]||await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(base+"?storage=idb");await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await settle(p);await wizard(p,trace.cases[0],"Worker Failure");
  await p.locator('#bar button[onclick="nq(1)"]').click();await settle(p);
  const good=await record(p,"A");
  await p.evaluate(()=>{const w=SBWorker,orig=w.postMessage.bind(w);w.postMessage=function(m){orig(m);setTimeout(()=>{w.onerror&&w.onerror(new ErrorEvent("error",{message:"synthetic worker failure"}))},0)}});
  await p.locator('#bar button[onclick="nq(1)"]').click();await p.evaluate(()=>new Promise(r=>setTimeout(r,200)));await settle(p);
  const failed=await p.evaluate(()=>({pending:SB.pending,busy:SB.busy,worker:!!SBWorker,error:SB.errors.A||null,svfail:SVFAIL,q:G.n.q,save:saveText()}));
  const storedAfterFail=await record(p,"A");
  const retry=await p.locator('button[onclick="sv(\'A\')"]').first().isVisible().catch(()=>false);
  if(retry){await p.locator('button[onclick="sv(\'A\')"]').first().click();await settle(p)}
  const afterRetry=await p.evaluate(()=>({worker:!!SBWorker,workerId:SBWorkerId,error:SB.errors.A||null,svfail:SVFAIL,save:saveText(),q:G.n.q}));
  const recRetry=await record(p,"A");
  result.storage.cases.workerFailure={goodRevision:good&&good.revision,goodQ:good&&JSON.parse(good.text).G.n.q,failed,storedAfterFail:{revision:storedAfterFail&&storedAfterFail.revision,q:storedAfterFail&&JSON.parse(storedAfterFail.text).G.n.q,sameAsGood:!!storedAfterFail&&storedAfterFail.text===good.text},retryButtonVisible:retry,afterRetry:{...afterRetry,save:undefined},storedAfterRetry:{revision:recRetry&&recRetry.revision,q:recRetry&&JSON.parse(recRetry.text).G.n.q,exact:!!recRetry&&recRetry.text===afterRetry.save},pageErrors:errs,pass:!!good&&good.revision===1&&failed.q===2&&failed.pending===0&&failed.worker===false&&/Save failed/.test(failed.error||"")&&/Save failed/.test(failed.svfail||"")&&!!storedAfterFail&&storedAfterFail.text===good.text&&retry&&!!recRetry&&recRetry.text===afterRetry.save&&afterRetry.workerId>=2&&errs.length===0};
  await c.close();
 }
 // 8. synthetic quota failure on imported career; live career kept; manual retry succeeds
 {
  const dir=path.join(tmp,"quota");const c=await launchPersistent(dir);let p=c.pages()[0]||await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(base+"?storage=idb");await settle(p);
  await p.evaluate(()=>{window.__oldPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...a){if(this.transaction.db.name==="republic-careers-v1")throw new DOMException("Synthetic quota failure","QuotaExceededError");return __oldPut.apply(this,a)}});
  await openArchive(p);await p.locator("#imp").setInputFiles(exportFile);await p.waitForFunction(()=>G&&!MN.on);await settle(p);
  const failed=await p.evaluate(()=>({q:G.n.q,save:saveText(),error:SB.errors.A||null,toast:document.querySelector(".toast")?.innerText||"",meta:SB.metas.A,status:document.querySelector("[role=status],[role=alert]")?.innerText||""}));
  const recFail=await record(p,"A");
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.__oldPut});
  const retryVisible=await p.locator('button[onclick="sv(\'A\')"]').first().isVisible().catch(()=>false);
  if(retryVisible)await p.locator('button[onclick="sv(\'A\')"]').first().click();else await p.evaluate(()=>sv("A",1));await settle(p);
  const recRetry=await record(p,"A"),liveRetry=await p.evaluate(()=>saveText());
  result.storage.cases.quotaImport={failed:{q:failed.q,error:failed.error,toast:failed.toast,meta:failed.meta,status:failed.status},recordAfterFail:recFail,normMatchesSource:normSha(failed.save)===sourceNorm,retryVisible,afterRetry:{revision:recRetry&&recRetry.revision,exact:!!recRetry&&recRetry.text===liveRetry,error:await p.evaluate(()=>SB.errors.A||null)},pageErrors:errs,pass:normSha(failed.save)===sourceNorm&&/Save failed/.test(failed.error||"")&&/not saved/i.test(failed.toast)&&recFail===null&&!!recRetry&&recRetry.revision===1&&recRetry.text===liveRetry&&errs.length===0};
  await c.close();
 }
 // 9. v10 migration through explicit import into fresh archive, then reopen Continue
 {
  const old=JSON.parse(fs.readFileSync(exportFile,"utf8"));old.v=10;delete old.G.cau;const oldFile=path.join(tmp,"v10.json");fs.writeFileSync(oldFile,JSON.stringify(old));
  const dir=path.join(tmp,"migrate");const c=await launchPersistent(dir);let p=c.pages()[0]||await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(base+"?storage=idb");await settle(p);await openArchive(p);await p.locator("#imp").setInputFiles(oldFile);await p.waitForFunction(()=>G&&!MN.on);await settle(p);
  const migrated=await p.evaluate(()=>saveText()),rec=await record(p,"A");
  await p.reload();await settle(p);await p.getByRole("button",{name:/^Continue/}).first().click();await p.waitForFunction(()=>G&&!SB.busy);await settle(p);
  const cont=await p.evaluate(()=>saveText());
  result.storage.cases.migrationV10={version:JSON.parse(migrated).v,cauArray:Array.isArray(JSON.parse(migrated).G.cau),record:rec&&{revision:rec.revision,exact:rec.text===migrated,hash:shaText(rec.text)},reopenContinueExact:cont===migrated,pageErrors:errs,pass:JSON.parse(migrated).v===11&&Array.isArray(JSON.parse(migrated).G.cau)&&!!rec&&rec.revision===1&&rec.text===migrated&&cont===migrated&&errs.length===0};
  await c.close();
 }
 // 10. original legacy file profile still unchanged after all exports/imports
 {
  const c=await launchPersistent(legacyDir);const p=c.pages()[0]||await c.newPage();await p.goto(fileUrl);await settle(p);
  const afterStore=await storeState(p);
  result.storage.cases.legacyOriginUnchanged={beforeKeys:Object.keys(sourceStore),afterKeys:Object.keys(afterStore),exact:JSON.stringify(sourceStore)===JSON.stringify(afterStore),pass:JSON.stringify(sourceStore)===JSON.stringify(afterStore)};
  await c.close();
 }
}
async function runPower(b,base){
 const modes=["off","hybrid","partition","scalar"],out={};
 for(const m of modes){
  const c=await b.newContext({viewport:{width:1440,height:900}});const p=await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(base+(m==="off"?"":"?tfpower="+m));await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));await settle(p);await wizard(p,trace.cases[0],null);
  const rows=[];
  for(let i=0;i<20;i++){await p.evaluate(()=>nq(1));const raw=await p.evaluate(()=>saveText());rows.push({q:JSON.parse(raw).G.n.q,norm:normText(raw),hash:normSha(raw)})}
  out[m]={mode:await p.evaluate(()=>TN_POWER_MODE||"off"),stats:await p.evaluate(()=>({...TF_POWER_STATS})),rows,errors:errs};
  await c.close();
 }
 result.power.cases=Object.fromEntries(modes.map(m=>[m,{mode:out[m].mode,stats:out[m].stats,quarter:out[m].rows[0]?.q,last:out[m].rows[out[m].rows.length-1]?.q,hashes:out[m].rows.map(r=>r.hash),pageErrors:out[m].errors}]));
 result.power.comparisons={};
 for(const m of modes.slice(1)){
  const diffs=[];for(let i=0;i<20;i++)if(out[m].rows[i].norm!==out.off.rows[i].norm)diffs.push({q:out[m].rows[i].q,expected:out.off.rows[i].hash,got:out[m].rows[i].hash});
  result.power.comparisons[m]={diffs:diffs.length,firstDiff:diffs[0]||null,stats:out[m].stats,capBounded:out[m].stats.entries<=8192&&out[m].stats.entries<=8192,exact:diffs.length===0};
  if(diffs.length||out[m].errors.length)result.power.errors.push({mode:m,diffs:diffs.slice(0,3),errors:out[m].errors});
 }
 result.power.defaultMode=out.off.mode;
 result.power.pass=result.power.defaultMode==="off"&&modes.slice(1).every(m=>result.power.comparisons[m].exact)&&modes.every(m=>out[m].errors.length===0)&&out.off.mode!=="hybrid";
}
(async()=>{
 const server=await host();const base="http://127.0.0.1:"+server.address().port+"/index.html";const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"republic-win-qualify-"));
 let browser;
 try{
  const baseCommit=cp.execFileSync("git",["rev-parse","HEAD"],{cwd:ROOT,encoding:"utf8"}).trim();
  const sourceFiles=["src/util.js","src/ui.js","src/save-browser.js","src/save-store.js","src/save-worker.js","src/sim.js","src/menu.js"];
  browser=await chromium.launch(LAUNCH);
  result.environment={platform:os.platform(),release:os.release(),arch:os.arch(),cpus:os.cpus().length,node:process.version,browserExecutable:LAUNCH.executablePath||"playwright-bundled",browserVersion:browser.version(),playwright:require(path.join(ROOT,"node_modules/playwright/package.json")).version,baseCommit,sourceHashes:Object.fromEntries(sourceFiles.map(f=>[f,shaText(fs.readFileSync(path.join(ROOT,f),"utf8"))])),script:path.relative(ROOT,__filename),scriptHash:shaText(fs.readFileSync(__filename,"utf8")),temporaryProfiles:"os.tmpdir disposable profiles; no owner saves used"};
  save();
  await runRenderer(browser,base);save();console.log("renderer done",result.renderer.rows.length,"pairs; errors",result.renderer.errors.length);
  await runStorage(browser,base,tmp);save();console.log("storage done; errors",result.storage.errors.length);
  await runPower(browser,base);save();console.log("power done; errors",result.power.errors.length);
  const storagePass=Object.values(result.storage.cases).every(x=>x.pass);
  result.ok=result.renderer.errors.length===0&&result.renderer.rows.length===96&&result.renderer.rows.every(r=>r.pixelExact&&r.domExact&&r.focusExact&&r.scrollExact&&r.stateExact&&!r.overflow.some(Boolean)&&!r.broken.some(x=>x.length))&&result.renderer.keyboard.every(k=>k.exact)&&result.renderer.interactions.every(i=>i.exact!==false&&i.pixelExact!==false&&i.domExact!==false&&i.focusExact!==false&&i.scrollExact!==false&&i.stateExact!==false)&&storagePass&&result.power.pass;
  save();console.log(JSON.stringify({ok:result.ok,pairs:result.renderer.rows.length,rendererErrors:result.renderer.errors.length,storagePass,power:result.power.pass,out:OUT},null,2));
  if(!result.ok)process.exitCode=1;
 }catch(e){result.failure=String(e&&e.stack||e);save();console.error(e&&e.stack||e);process.exitCode=1}
 finally{try{await browser?.close()}catch(_){};try{server.close()}catch(_){};try{fs.rmSync(tmp,{recursive:true,force:true})}catch(_){}}
})();
