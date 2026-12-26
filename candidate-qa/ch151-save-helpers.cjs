"use strict";
// Shared helpers for the CH151 independent desktop save regression tests.
// Every test uses disposable Chromium profiles, synthetic saves and the packaged
// desktop launcher at 127.0.0.1:47725. No runtime source is changed by these tests.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process"),crypto=require("node:crypto");
const {chromium}=require("playwright");
const ORIGIN="http://127.0.0.1:47725";
const CFG=Object.freeze({st:"OH",pt:"D",sd:42,nm:"Perf Tester",ix:-40,start:"office",se:"comp",pri:["edu","hlt"],age:35});
const FIXED_TIME=new Date("2026-12-19T14:00:00Z");
const sha=s=>crypto.createHash("sha256").update(s).digest("hex");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function parseArgs(defaultRoot="desktop-preview"){
 const args=process.argv.slice(2);
 const root=path.resolve(args.find(a=>!a.startsWith("--"))||defaultRoot);
 const opt=n=>{const a=args.find(x=>x.startsWith("--"+n+"="));return a?a.slice(n.length+3):null};
 return {root,out:opt("out")};
}
function packageState(root){
 const fileHash=name=>{try{return sha(fs.readFileSync(path.join(root,name)))}catch(e){return null}};
 const launch=fs.readFileSync(path.join(root,"tools/runtime-profile/launch.cjs"),"utf8");
 const invPath=path.join(root,"tools/runtime-profile/inventory.json");
 const inv=JSON.parse(fs.readFileSync(invPath,"utf8"));
 const pin=(launch.match(/const INVENTORY_SHA="([a-f0-9]{64})"/)||[])[1]||null;
 const stale=Object.entries(inv).filter(([k,v])=>{try{return sha(fs.readFileSync(path.join(root,k)))!==v}catch(e){return true}}).map(([k])=>k);
 return {
  root,inventoryPin:pin,inventoryPinValid:pin?sha(fs.readFileSync(invPath))===pin:false,
  inventoryEntries:Object.keys(inv).length,staleInventoryEntries:stale,
  files:Object.fromEntries(["index.html","src/sim.js","src/save-store.js","src/save-browser.js","src/save-worker.js","src/pack.js","src/menu.js","src/main.js"].map(k=>[k,fileHash(k)]))
 };
}
function startDesktop(root){
 return new Promise((resolve,reject)=>{
  const c=cp.spawn(process.execPath,[path.join(root,"tools/runtime-profile/desktop.cjs"),"--no-open"],{cwd:root,stdio:["ignore","pipe","pipe"],windowsHide:true});
  let o="",e="",settled=false;
  const finish=(fn,value)=>{if(settled)return;settled=true;clearTimeout(timer);fn(value)};
  const timer=setTimeout(()=>finish(reject,Error("Launcher timeout: "+o+e)),30000);
  c.stdout.on("data",b=>{o+=b;if(/Snapshot [a-f0-9]{64}/.test(o)&&/http:\/\/127/.test(o))finish(resolve,c)});
  c.stderr.on("data",b=>e+=b);
  c.on("exit",x=>{if(!/Snapshot /.test(o))finish(reject,Error("Launcher exited "+x+": "+o+e))});
 });
}
async function stopDesktop(c){
 if(!c)return;
 const ex=new Promise(r=>c.once("exit",r));
 if(process.platform==="win32"){try{cp.execFileSync("taskkill.exe",["/pid",String(c.pid),"/t","/f"],{stdio:"ignore"})}catch(e){}}
 else c.kill("SIGTERM");
 await Promise.race([ex,sleep(4000)]);
}
async function freshCtx(tag){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"ch151-"+tag+"-"));
 try{
  const ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,viewport:{width:1440,height:900}});
  return {dir,ctx};
 }catch(e){
  fs.rmSync(dir,{recursive:true,force:true});
  throw e;
 }
}
// Playwright 1.49 waitForFunction uses eval inside the page, blocked by the
// packaged CSP. Poll with direct function calls without changing browser policy.
async function waitUntil(page, predicate, arg) {
 const deadline=Date.now()+30000;
 do {
  if(await page.evaluate(predicate,arg))return;
  await sleep(40);
 } while(Date.now()<deadline);
 throw Error("Timed out waiting for "+predicate);
}
async function ready(p){
 await waitUntil(p,()=>typeof SB!=="undefined"&&SB.ready&&!SB.busy&&!SB.pending&&typeof render==="function");
 await p.evaluate(()=>document.fonts.ready);
}
async function settle(p){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))}
async function startCareer(p,cfg=CFG){
 await p.clock.setFixedTime(FIXED_TIME);
 await p.evaluate(c=>{newGame(c);G.intro=0;if(G.en)G.en.seen=1;MN.on=0;MNU=0;tab="Office";PRO=null;render()},cfg);
 await settle(p);
}
async function advance1(p){
 const expect=await p.evaluate(()=>{const b=document.querySelector('#bar button[onclick="nq(1)"]'),q0=G.n.q;if(!b)throw Error("Missing Advance button");b.click();return q0+1});
 await waitUntil(p,q=>G.n.q>=q&&SB.ready&&!SB.busy&&!SB.pending,expect);
 await settle(p);
}
async function clickContinue(p){
 await p.evaluate(()=>{const b=[...document.querySelectorAll("button")].find(x=>/^Continue/.test(x.textContent.trim()));if(!b)throw Error("Missing Continue button");b.click()});
 await waitUntil(p,()=>typeof G!=="undefined"&&G&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending);
 await settle(p);
}
async function reloadReady(p){await p.reload({waitUntil:"load"});await ready(p);await p.evaluate(()=>document.fonts.ready)}
async function installRawIdb(p){
 await p.addInitScript(()=>{
  window.__rawGet=k=>new Promise((res,rej)=>{const r=indexedDB.open("republic-careers-v1",1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("slots"))r.result.createObjectStore("slots")};r.onerror=()=>rej(r.error);r.onsuccess=()=>{const db=r.result,g=db.transaction("slots","readonly").objectStore("slots").get(k);g.onsuccess=()=>{const v=g.result===undefined?null:g.result;db.close();res(v)};g.onerror=()=>{db.close();rej(g.error)}}});
  window.__rawPut=(k,v)=>new Promise((res,rej)=>{const r=indexedDB.open("republic-careers-v1",1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("slots"))r.result.createObjectStore("slots")};r.onerror=()=>rej(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction("slots","readwrite");tx.objectStore("slots").put(v,k);tx.oncomplete=()=>{db.close();res()};tx.onabort=tx.onerror=()=>{db.close();rej(tx.error||r.error)}}});
  window.__rawDel=k=>new Promise((res,rej)=>{const r=indexedDB.open("republic-careers-v1",1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("slots"))r.result.createObjectStore("slots")};r.onerror=()=>rej(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction("slots","readwrite");tx.objectStore("slots").delete(k);tx.oncomplete=()=>{db.close();res()};tx.onerror=()=>rej(tx.error)}});
 });
}
async function openLoadScreen(p){await p.evaluate(()=>{MN.on=1;MN.v="load";render()});await sleep(60)}
async function exportToFile(p,file){
 const dlP=p.waitForEvent("download");
 await p.evaluate(()=>exportSave());
 const dl=await dlP,src=await dl.path();
 const text=fs.readFileSync(src,"utf8").replace(/\r\n/g,"\n").replace(/\n$/,"");
 fs.writeFileSync(file,text);
 return text;
}
async function runSuite({schema,scenarios,defaultRoot="desktop-preview"}){
 const {root,out:outFile}=parseArgs(defaultRoot);
 const out={schema,root,generatedAt:new Date().toISOString(),platform:process.platform,node:process.version,package:packageState(root),scenarios:{}};
 const server=await startDesktop(root);
 try{
  for(const [name,fn] of Object.entries(scenarios)){
   const t0=Date.now();
   try{out.scenarios[name]={ok:true,result:await fn(server)}}
   catch(e){out.scenarios[name]={ok:false,error:String(e&&e.message||e)}}
   out.scenarios[name].ms=Date.now()-t0;
   process.stderr.write(`${name}: ${out.scenarios[name].ok?"PASS":"FAIL "+out.scenarios[name].error} (${out.scenarios[name].ms} ms)\n`);
  }
 }finally{await stopDesktop(server)}
 out.ok=Object.values(out.scenarios).every(s=>s.ok);
 if(outFile){fs.mkdirSync(path.dirname(path.resolve(outFile)),{recursive:true});fs.writeFileSync(path.resolve(outFile),JSON.stringify(out,null,2)+"\n")}
 console.log(JSON.stringify(out,null,2));
 if(!out.ok)process.exitCode=1;
}
module.exports={waitUntil,ORIGIN,CFG,sha,sleep,parseArgs,packageState,startDesktop,stopDesktop,freshCtx,ready,settle,startCareer,advance1,clickContinue,reloadReady,installRawIdb,openLoadScreen,exportToFile,runSuite};
