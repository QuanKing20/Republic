"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),dest=process.argv[3],{start}=require(path.join(root,"START-CH108.cjs")),sha=x=>crypto.createHash("sha256").update(x).digest("hex");
const configs=[{st:"OH",pt:"D",sd:7,start:"office",w:1280,h:720},{st:"TX",pt:"R",sd:19,start:"office",w:1440,h:900},{st:"NE",pt:"R",sd:43,start:"citizen",w:1920,h:1080},{st:"CA",pt:"D",sd:17,start:"organizer",aff:"I",w:2560,h:1600}];
const arms=["legacy","sync","worker"],perms=[["legacy","sync","worker"],["worker","legacy","sync"],["sync","worker","legacy"],["legacy","worker","sync"],["sync","legacy","worker"],["worker","sync","legacy"]];
const median=a=>{a=[...a].sort((x,y)=>x-y);return(a[(a.length-1)>>1]+a[a.length>>1])/2};
(async()=>{const lab=start(root,{testPort:47723});await lab.listen();const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||"/tmp/chromium",args:["--no-sandbox"]});let results=[],errors=[];try{
 const origin=new URL(lab.url).origin,base=lab.url.replace("&techsave=1&saveworker=1","");
 for(const cfg of configs){const pages={},contexts={},rows=[];try{
 for(const arm of arms){const ctx=contexts[arm]=await b.newContext({viewport:{width:cfg.w,height:cfg.h}});await ctx.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():r.abort());const p=pages[arm]=await ctx.newPage();p.on("pageerror",e=>errors.push(String(e)));p.on("requestfailed",r=>errors.push(r.url()));
 await p.goto(base+(arm==="legacy"?"":"&techsave=1")+(arm==="worker"?"&saveworker=1":""));if(arm!=="legacy")await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
 await p.evaluate(c=>{newGame({...c,ix:-40,se:"comp",nm:"Integration fixture",pri:["edu","hlt"]});G.intro=0;MN.on=0;PRO=null;tab="Office";render();window.__timings=[];let n=nq;window.nq=function(...a){const t=performance.now();try{return n.apply(this,a)}finally{__timings.push(performance.now()-t)}}},cfg)}
 for(let i=0;i<6;i++){let row={};
 for(const arm of perms[i]){const p=pages[arm];const start=Date.now();await p.getByRole("button",{name:/Advance a quarter/}).click();let d=p.locator(".night[role=dialog]");if(await d.count()){let skip=d.getByRole("button",{name:"Skip to results"});if(await skip.count())await skip.click();await d.getByRole("button",{name:"Continue",exact:true}).click()}
 if(arm!=="legacy")await p.waitForFunction(()=>!SB.pending&&!SB.busy&&!SB.errors.A);const done=Date.now();
 const r=await p.evaluate(()=>({state:saveText(),q:G.n.q,ms:__timings.at(-1)}));row[arm]={hash:sha(r.state),q:r.q,handlerMs:r.ms,clickAndIdleMs:done-start};}
 assert.equal(row.legacy.hash,row.sync.hash);assert.equal(row.legacy.hash,row.worker.hash);rows.push(row);
 }
 let interactions={};for(const arm of arms){const p=pages[arm],before=await p.evaluate(()=>saveText());await p.locator("nav button.nv").filter({hasText:"Energy"}).first().click();await p.getByRole("button",{name:"The nation",exact:true}).click();
 const target=cfg.st==="TX"?"OH":"TX";await p.locator("#en107-state").selectOption(target);await p.locator('[data-en107-metric="price"]').click();
 const view=await p.evaluate(()=>({q:G.n.q,state:saveText(),options:document.querySelector("#en107-state").options.length,selected:document.querySelector(".usmap path[aria-pressed=true]").dataset.id,focus:document.activeElement.dataset.en107Metric,rows:document.querySelectorAll(".c107-table tbody tr").length,overflow:document.querySelector("main.view").scrollWidth-document.querySelector("main.view").clientWidth}));
 assert.equal(view.state,before);assert.equal(view.options,50);assert.equal(view.selected,target);assert.equal(view.focus,"price");assert.equal(view.rows,6);assert.ok(view.overflow<=1);
 const capture=path.join(path.dirname(dest),cfg.st+"-"+arm+"-energy.png");await p.screenshot({path:capture,animations:"disabled"});delete view.state;
 await p.reload();if(arm!=="legacy")await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);await p.getByRole("button",{name:/^Continue/}).first().click();if(arm!=="legacy")await p.waitForFunction(()=>!SB.pending&&!SB.busy);let restored=await p.evaluate(()=>saveText());assert.equal(restored,before);interactions[arm]={...view,browsingExact:true,continueExact:true,shot:sha(fs.readFileSync(capture))};}
 results.push({cfg,rows,interactions,medians:Object.fromEntries(arms.map(a=>[a,{handlerMs:median(rows.map(r=>r[a].handlerMs)),clickAndIdleMs:median(rows.map(r=>r[a].clickAndIdleMs))}]))});console.log(cfg.st,results.at(-1).medians);
 }finally{for(const ctx of Object.values(contexts))await ctx.close()}}
 assert.equal(errors.length,0);fs.writeFileSync(dest,JSON.stringify({pass:true,browser:b.version(),results,errors},null,2));
 }finally{await b.close();await new Promise(r=>lab.server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1})
