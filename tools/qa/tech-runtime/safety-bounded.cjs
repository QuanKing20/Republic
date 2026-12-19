"use strict";
// Actual UI interactions; production newGame only for disposable setup; synthetic data/error injection labeled.
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),crypto=require("node:crypto"),{chromium}=require("playwright");
const [root,exact,out]=process.argv.slice(2).map(x=>path.resolve(x));
const build=JSON.parse(fs.readFileSync(path.join(root,"TECH-RUNTIME-BUILD.json")));
const sha=s=>crypto.createHash("sha256").update(s).digest("hex"),req=(b,m)=>{if(!b)throw Error(m)};
// Bind the live browser roots to the exact archive inventory and the two approved replacements.
const manifest=JSON.parse(fs.readFileSync(path.join(exact,"CH106-MANIFEST.json")));
function verifyTree(base,candidate){
 const expect={...manifest.files,"CH106-MANIFEST.json":sha(fs.readFileSync(path.join(exact,"CH106-MANIFEST.json")))};
 if(candidate)expect["TECH-RUNTIME-BUILD.json"]=sha(fs.readFileSync(path.join(root,"TECH-RUNTIME-BUILD.json")));
 const actual=fs.readdirSync(base,{recursive:true,withFileTypes:true}).filter(d=>d.isFile()).map(d=>path.relative(base,path.join(d.parentPath||d.path,d.name)).split(path.sep).join("/")).sort();
 req(JSON.stringify(actual)===JSON.stringify(Object.keys(expect).sort()),"root file inventory mismatch");
 for(const [k,h] of Object.entries(expect)){const expected=candidate&&build.changed[k]?build.changed[k].after:h;req(sha(fs.readFileSync(path.join(base,k)))===expected,"wrong source file "+k)}
 return actual.length;
}
req(build.archiveSha256==="ca05065c58cec1db0526449dab59cc6a15c1e45f7320e89418479c1080661af3"&&Object.keys(manifest.files).length===891,"invalid archive receipt");
const verifiedRoots={exact:verifyTree(exact,false),candidate:verifyTree(root,true)};
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2",".json":"application/json"};
const fullQuery=fs.readFileSync(path.join(exact,"LAUNCH.html"),"utf8").match(/data-mode="ch106-full" href="Game\/index.html([^"]+)"/)[1].replaceAll("&amp;","&");
const DB="republic-techruntime-ch106-v1",SBKEYS=["rpsA","rpmA","rps1","rpm1","republic.compare12.rps1","republic.compare12.rpm1","republic.compare11.rps1","republic.compare11.rpm1","republic.compare12.rpsSet"];
const MODES=[{worker:false,w:1280,h:720},{worker:false,w:1920,h:1080},{worker:true,w:1440,h:900},{worker:true,w:2560,h:1600}];
const server=http.createServer((r,res)=>{try{const url=new URL(r.url,"http://127.0.0.1"),parts=url.pathname.split("/"),base=parts[1]==="exact"?exact:parts[1]==="lab"?root:null;req(base,"route");const game=path.join(base,"Game"),f=path.resolve(game,...parts.slice(2).map(decodeURIComponent));req(f.startsWith(game+path.sep)&&fs.statSync(f).isFile(),"file");res.setHeader("Content-Type",mime[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)}catch(e){res.writeHead(404);res.end()}});
let origin,browser,errors=[],rows=[];
const raw=p=>p.evaluate(()=>saveText()),state=p=>raw(p).then(sha),name=p=>p.evaluate(()=>G?.me?.nm),rev=(p,k,db=DB)=>p.evaluate(async({k,db})=>{return await new Promise((resolve,reject)=>{const r=indexedDB.open(db,1);r.onerror=()=>reject(r.error);r.onupgradeneeded=()=>r.result.createObjectStore("slots");r.onsuccess=()=>{const d=r.result,t=d.transaction("slots"),g=t.objectStore("slots").get(k);t.oncomplete=()=>{d.close();resolve(g.result??null)};t.onabort=()=>{d.close();reject(t.error)}}})},{k,db});
const putFixture=(p,k,value,db)=>p.evaluate(async({k,value,db})=>await new Promise((resolve,reject)=>{const r=indexedDB.open(db,1);r.onupgradeneeded=()=>r.result.createObjectStore("slots");r.onerror=()=>reject(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction("slots","readwrite");t.objectStore("slots").put(value,k);t.oncomplete=()=>{d.close();resolve(true)};t.onabort=()=>{d.close();reject(t.error)}}}),{k,value,db});
const idle=p=>p.waitForFunction(()=>SB.ready&&!SB.busy&&!SB.pending);
const href=(m,which="lab",enable=true)=>origin+"/"+which+"/index.html"+fullQuery+"&"+(enable?"techsave=1":"techsave=0")+(m.worker?"&saveworker=1":"");
const clickSave=(p,k)=>p.locator('button[onclick="sv(\''+k+'\')"]').click(),clickLoad=(p,k)=>p.locator('button[onclick="mnLoad(\''+k+'\')"]').click();
async function archive(p){await p.getByRole("button",{name:"Main menu",exact:true}).click();await p.getByRole("button",{name:/Save & load/}).click();await p.locator('button[onclick="sv(\'2\')"]').waitFor()}
async function open(m){const c=await browser.newContext({viewport:{width:m.w,height:m.h},acceptDownloads:true});await c.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():r.abort());return c}
async function page(c,m,which="lab",enable=true){const p=await c.newPage();p.setDefaultTimeout(6500);p.on("pageerror",e=>errors.push(String(e)));p.on("requestfailed",r=>errors.push(r.url()+": "+r.failure()?.errorText));await p.goto(href(m,which,enable));if(enable)await idle(p);return p}
async function fixture(p,n,seed,st="OH"){await p.evaluate(({n,seed,st})=>{newGame({st,pt:"D",sd:seed,ix:-40,se:"comp",nm:n,start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;PRO=null;tab="Office";render()},{n,seed,st});await p.evaluate(()=>document.fonts.ready)}
async function seedSentinels(p){await p.evaluate(keys=>{for(const k of keys)localStorage.setItem(k,"sentinel:"+k)},SBKEYS);await putFixture(p,"1",{format:1,text:"ordinary-db-sentinel",meta:{nm:"ordinary"},revision:9},"republic-careers-v1")}
async function sentinels(p){let s=await p.evaluate(keys=>keys.every(k=>localStorage.getItem(k)==="sentinel:"+k),SBKEYS);const r=await rev(p,"1","republic-careers-v1");return s&&r?.text==="ordinary-db-sentinel"&&r.revision===9}
async function exportCurrent(p,button){const rawBefore=await raw(p),evt=p.waitForEvent("download");await p.getByRole("button",{name:button}).click();const dl=await evt;return rawBefore===fs.readFileSync(await dl.path(),"utf8")}
async function runRace(m){const c=await open(m);try{
 let control=await page(c,m,"lab",false);await seedSentinels(control);await control.close();
 const a=await page(c,m),b=await page(c,m);
 const isolation=await a.evaluate(()=>({enabled:SB.enabled,ready:SB.ready,db:TECH_SAVE_DB,prefix:COMPARE_PREFIX,empty:Object.values(SB.metas).every(x=>x===null),previous:Preview.previousSlots().length,importRejected:!Preview.importPrevious("republic.compare11.","1").ok}));
 req(isolation.enabled&&isolation.ready&&isolation.db===DB&&isolation.prefix==="republic.techruntime.ch106."&&isolation.empty&&isolation.previous===0&&isolation.importRejected,"isolation");
 await fixture(a,"Transaction Alice",7);await fixture(b,"Transaction Bob",19,"TX");
 await Promise.all([archive(a),archive(b)]);
 let raws=await Promise.all([raw(a),raw(b)]),workers=0;
 for(const p of [a,b])p.on("worker",()=>workers++);
 await Promise.all([clickSave(a,"1"),clickSave(b,"1")]);await Promise.all([idle(a),idle(b)]);
 let record=await rev(a,"1"),winner=raws.indexOf(record?.text),loser=1-winner,ps=[a,b];req(winner>=0&&record.revision===1,"race winner not exact");
 const winErr=await ps[winner].evaluate(()=>SB.errors["1"]??null),loseErr=await ps[loser].evaluate(()=>SB.errors["1"]||"");
 req(!winErr&&loseErr.includes("another tab")&&await raw(ps[loser])===raws[loser],"conflict handling");
 await clickSave(ps[loser],"1");await idle(ps[loser]);const afterRetry=await rev(a,"1");req(JSON.stringify(afterRetry)===JSON.stringify(record),"stale retry overwrote");
 const exported=await exportCurrent(ps[loser],"Export career to file");req(exported,"conflict export differs");
 await clickLoad(ps[loser],"1");req(await ps[loser].getByRole("heading",{name:"Replace your current career?"}).count()===1,"load confirm missing");
 await ps[loser].getByRole("button",{name:"Cancel: keep my career"}).click();req(await raw(ps[loser])===raws[loser],"cancel changed career");
 await clickLoad(ps[loser],"1");await ps[loser].getByRole("button",{name:"Load that save without saving"}).click();await idle(ps[loser]);req(await raw(ps[loser])===record.text,"semantic load mismatch");
 await archive(ps[loser]);await clickSave(ps[loser],"1");await idle(ps[loser]);
 const second=await rev(a,"1");req(second.revision===2&&second.text===record.text,"acknowledged next revision");
 req(await sentinels(a),"ordinary or preview sentinel changed");req(m.worker?workers>=1:workers===0,"worker mode discrepancy");
 rows.push({type:"manual-race",mode:m,winner,winningHash:sha(record.text),winningRevision:1,staleRetryBlocked:true,exportExact:exported,cancelExact:true,semanticLoadExact:true,nextRevision:second.revision,ordinaryPreserved:true,workers,pass:true});
 }finally{await c.close()}}
async function confirmRace(m){const c=await open(m);try{
 const b=await page(c,m);await fixture(b,"Archive Target",31);await archive(b);await clickSave(b,"2");await idle(b);const target=await rev(b,"2");
 const a=await page(c,m);await fixture(a,"Live Career",43);await archive(a);const current=await raw(a);await clickLoad(a,"2");
 await a.getByRole("button",{name:"Save this career to Slot 1, then continue"}).waitFor();
 // Distinct legitimate career in second tab fills the displayed destination after prompt opened.
 await fixture(b,"Other Tab",53,"CA");await archive(b);await clickSave(b,"1");await idle(b);const occupied=await rev(b,"1");
 await a.getByRole("button",{name:"Save this career to Slot 1, then continue"}).click();await idle(a);
 req(await raw(a)===current&&JSON.stringify(await rev(a,"1"))===JSON.stringify(occupied),"stale confirmation overwrote or continued");
 req(await a.getByRole("heading",{name:"Replace your current career?"}).count()===1,"lost confirmation");
 req(await a.locator('[role=alert]').filter({hasText:"Your current career is still open"}).count()>=1,"missing explicit error");
 await a.getByRole("button",{name:"Save this career to Slot 3, then continue"}).waitFor();
 const exported=await exportCurrent(a,"Export this career to file");req(exported,"export mismatch");
 await a.getByRole("button",{name:"Cancel: keep my career"}).click();req(await raw(a)===current,"cancel mismatch");
 await clickLoad(a,"2");await a.getByRole("button",{name:"Save this career to Slot 3, then continue"}).click();await idle(a);
 req(await raw(a)===target.text&&(await rev(a,"3")).text===current&&JSON.stringify(await rev(a,"1"))===JSON.stringify(occupied),"save then continue mismatch");
 rows.push({type:"confirmation-race",mode:m,staleDestinationPreserved:true,stillOpen:true,updatedNextSlot:3,exportExact:true,cancelExact:true,continueExact:true,savedHash:sha(current),loadedHash:sha(target.text),pass:true});
 }finally{await c.close()}}
async function failure(m){const c=await open(m);try{
 const a=await page(c,m);await fixture(a,"Failure Fixture",61);await archive(a);await clickSave(a,"1");await idle(a);const old=await rev(a,"1");
 // Simulated quota/abort, not real exhaustion; all clicks use actual UI.
 await a.evaluate(db=>{window.__put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.transaction.db.name===db)throw new DOMException("Synthetic quota failure","QuotaExceededError");return window.__put.apply(this,args)}},DB);
 await clickSave(a,"1");await idle(a);req(JSON.stringify(await rev(a,"1"))===JSON.stringify(old),"failed transaction altered slot");
 req(await a.evaluate(()=>SB.errors["1"]?.includes("Save failed")),"failure notice");
 await a.getByRole("button",{name:"← Back"}).click(); // back to menu
 const before=await raw(a);await a.getByRole("button",{name:/Save and quit/}).click();await idle(a);
 req(await raw(a)===before&&await a.evaluate(()=>MN.v==="main"),"failed exit dropped live career");
 await a.evaluate(()=>{IDBObjectStore.prototype.put=window.__put;delete window.__put});
 await a.getByRole("button",{name:/Save and quit/}).click();await idle(a);
 req(await a.evaluate(()=>G===null&&MN.v==="bye")&&(await rev(a,"A")).text===before,"recovered exit failed");
 rows.push({type:"abort-recovery",mode:m,syntheticQuotaInjection:true,priorSlotPreserved:true,failedExitRetainedCareer:true,retryExitExact:true,pass:true});
 }finally{await c.close()}}
async function corrupt(m){const c=await open(m);try{
 const p=await page(c,m,"lab",false);await putFixture(p,"1",{format:1,revision:8,text:'{"bad":true}',meta:{nm:"Misleading name"}} ,DB);await p.close();
 const a=await page(c,m);req(await a.evaluate(()=>SB.metas["1"].bad===1),"bad slot mislabeled");await fixture(a,"Corruption Guard",67);await archive(a);req(await a.locator('button[onclick="sv(\'1\')"]').count()===0,"corrupt overwrite control");req((await rev(a,"1")).text==='{"bad":true}',"bad record overwritten");
 await clickSave(a,"2");await idle(a);req((await rev(a,"2")).text===await raw(a),"valid slot not usable");
 rows.push({type:"corrupt-record",mode:m,badRecordPreserved:true,validSlotUsable:true,pass:true});
 }finally{await c.close()}}
async function parity(m){const ca=await open(m),cb=await open(m);try{
 const a=await page(ca,m,"exact",false),b=await page(cb,m,"lab",false);for(const p of [a,b])await fixture(p,"Default Parity",71);
 req(await raw(a)===await raw(b),"default initial parity");const domA=await a.locator("main.view").innerHTML(),domB=await b.locator("main.view").innerHTML();req(domA===domB,"default DOM parity");
 for(const p of [a,b])await p.getByRole("button",{name:/Advance a quarter/}).click();
 req(await raw(a)===await raw(b),"default tick parity");req(await b.evaluate(()=>!SB.enabled&&COMPARE_PREFIX==="republic.compare12."&&!!comparisonStorage.getItem("rpsA")),"default storage changed");
 rows.push({type:"disabled-parity",mode:m,stateExact:true,domExact:true,quarterExact:true,legacyBackendPreserved:true,pass:true});
 }finally{await ca.close();await cb.close()}}

async function autosave(m){const c=await open(m);try{
 const a=await page(c,m);await fixture(a,"Autosave Fixture",83);let records=[];
 for(let i=0;i<4;i++){
  const q=await a.evaluate(()=>G.n.q),start=performance.now();
  await a.getByRole("button",{name:/Advance a quarter/}).click();
  await a.waitForFunction(q=>G.n.q===q+1,q);
  await idle(a);
  const r=await rev(a,"A"),live=await raw(a);
  req(r?.revision===i+1&&r.text===live,"quarter autosave not exact "+i);
  records.push({q:q+1,revision:r.revision,hash:sha(r.text),bytes:Buffer.byteLength(r.text),clickToCommitMs:Math.round((performance.now()-start)*100)/100});
 }
 const live=await raw(a);await a.reload();await idle(a);
 await a.getByRole("button",{name:/Continue/}).click();await idle(a);
 req(await raw(a)===live,"reload from autosave changed state");
 // actual import file picker accepts export-compatible current JSON and uses replacement prompt
 await archive(a);await a.locator("#imp").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(live)});
 await a.getByRole("heading",{name:"Replace your current career?"}).waitFor();await a.getByRole("button",{name:"Cancel: keep my career"}).click();
 req(await raw(a)===live,"cancel import changed state");
 await a.locator("#imp").setInputFiles({name:"fixture-copy.json",mimeType:"application/json",buffer:Buffer.from(live)});
 await a.getByRole("heading",{name:"Replace your current career?"}).waitFor();await a.getByRole("button",{name:"Import this file without saving"}).click();await idle(a);
 req(await raw(a)===live,"explicit import changed state");
 rows.push({type:"quarter-autosave",mode:m,records,reloadExact:true,cancelImportExact:true,explicitImportExact:true,pass:true});
 }finally{await c.close()}}

async function backlogAndWorkerFailure(){
 const m=MODES[2],c=await open(m);try{
 const p=await page(c,m);await fixture(p,"Backlog Fixture",97,"NY");
 // Actual autosave baseline, then synthetic worker response delay to exercise submission ordering.
 await p.getByRole("button",{name:/Advance a quarter/}).click();await idle(p);
 const base=await rev(p,"A");req(base.revision===1&&base.text===await raw(p),"baseline");
 await p.evaluate(()=>{window.__held=[];window.__realHandler=SBWorker.onmessage;SBWorker.onmessage=e=>__held.push(e);});
 const snapshots=[];
 for(let i=0;i<3;i++){await p.getByRole("button",{name:/Advance a quarter/}).click();snapshots.push(await raw(p))}
 await p.waitForFunction(()=>__held.length===3&&SB.pending===3);
 const still=await rev(p,"A");req(still.revision===base.revision&&still.text===base.text,"pending replaced committed");
 // Fourth real quarter click is blocked before simulation mutation or snapshot allocation.
 await p.getByRole("button",{name:/Advance a quarter/}).click();
 req(await raw(p)===snapshots[2]&&await p.evaluate(()=>SB.pending===3&&__held.length===3),"backpressure advanced world or captured a fourth save");
 req(await p.getByText("Three saves are still pending. Wait for storage to finish, then try again.",{exact:false}).count()>0,"backpressure notice missing");
 // Actual save menu while saturated: manual slot write refused, never queues a fourth snapshot.
 await archive(p);await clickSave(p,"1");req(await p.evaluate(()=>SB.pending===3)&&!(await rev(p,"1")),"saturated manual save overwrote slot");
 await p.getByRole("button",{name:"← Back"}).click();
 // Return to live game via the real menu control.
 await p.getByRole("button",{name:/Return to (game|career)|Resume/i}).first().click();
 req(await raw(p)===snapshots[2],"menu navigation changed state");

 // Replay out of response order to prove request-order commit and capture-time snapshot.
 await p.evaluate(()=>{const a=__held.splice(0);SBWorker.onmessage=__realHandler;for(const e of a.reverse())__realHandler(e)});
 await idle(p);const latest=await rev(p,"A");req(latest.revision===4&&latest.text===snapshots[2],"queue order");
 // Deliberately kill a pending worker, with no later commits: last committed value remains intact.
 await p.evaluate(()=>{SBWorker.onmessage=e=>__held.push(e)});
 await p.getByRole("button",{name:/Advance a quarter/}).click();await p.waitForFunction(()=>SB.pending===1);
 await p.evaluate(()=>saveWorkerReset(SBWorker,Error("Synthetic worker termination")));await idle(p);const failed=await rev(p,"A");req(failed.text===latest.text&&failed.revision===latest.revision,"failed worker overwrote latest");
 req(await p.evaluate(()=>!!SB.errors.A&&!!SVFAIL&&SBWorker===null),"failed worker status");const current=await raw(p);req(current!==failed.text,"live state discarded");
 // Actual Save and quit waits for a newly started worker. Then actual reload/Continue.
 await p.getByRole("button",{name:"Main menu",exact:true}).click();await p.getByRole("button",{name:/Save and quit/}).click();await idle(p);
 const retry=await rev(p,"A");req(retry.revision===5&&retry.text===current&&await p.evaluate(()=>G===null),"worker restart/exit");
 await p.reload();await idle(p);await p.getByRole("button",{name:/^Continue/}).first().click();await idle(p);req(await raw(p)===current,"worker failure recovery Continue");
 rows.push({type:"worker-backlog-recovery",mode:m,backlog:3,fourthQuarterBlocked:true,manualSaveBlocked:true,baselineRevision:1,finalRevision:4,retryRevision:5,reverseDelivery:true,priorPreserved:true,failureVisible:true,retryExact:true,continueExact:true,finalHash:sha(current),pass:true});
 }finally{await c.close()}
}

async function unsupported(){const c=await browser.newContext({viewport:{width:1440,height:900}});try{
 const a=await c.newPage();a.on("pageerror",e=>errors.push(String(e)));await a.goto(require("node:url").pathToFileURL(path.join(root,"Game/index.html")).href+"?techsave=1");await idle(a);
 const result=await a.evaluate(()=>({enabled:SB.enabled,allowed:TECH_SAVE_ALLOWED,store:!!SB.store,bad:Object.values(SB.metas).filter(x=>x?.bad).length,ns:COMPARE_PREFIX}));
 req(result.enabled&&!result.allowed&&!result.store&&result.bad===4&&result.ns==="republic.techruntime.ch106.","unsupported origin fallback");
 rows.push({type:"unsupported-origin",result,pass:true})
 }finally{await c.close()}}

(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));origin="http://127.0.0.1:"+server.address().port;browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||"/tmp/chromium",args:["--no-sandbox"]});try{
 for(const m of MODES){await runRace(m);console.log("manual race",m);await confirmRace(m);console.log("confirmation race",m)}
 for(const m of [MODES[0],MODES[2]]){await failure(m);await corrupt(m);await parity(m);await autosave(m);console.log("recovery and parity",m)}
 await backlogAndWorkerFailure();await unsupported();
 const receipt={schema:"republic.tech-save-ui/1",build,browser:browser.version(),frozenModes:MODES,verifiedRoots,fixture:"disposable newGame setup only, actual UI controls; synthetic data sentinels and quota injection explicitly labeled",rows,errors,pass:rows.length===18&&rows.every(r=>r.pass)&&errors.length===0};fs.writeFileSync(out,JSON.stringify(receipt,null,2)+"\n");console.log(JSON.stringify({pass:receipt.pass,rows:rows.length,errors}));if(!receipt.pass)process.exitCode=1;
 }catch(e){fs.writeFileSync(out,JSON.stringify({schema:"republic.tech-save-ui/1",build,rows,errors,error:String(e.stack),pass:false},null,2)+"\n");throw e}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
