"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),candidate=path.resolve(process.argv[3]),out=process.argv[4],base=fs.readFileSync(path.join(root,"Game/src/art.js"),"utf8"),next=fs.readFileSync(candidate,"utf8"),{start}=require(path.join(root,"START-TECH.cjs")),lab=start(root,{testPort:48470,worker:false,ui:false});
const hash=s=>crypto.createHash("sha256").update(s).digest("hex"),section=s=>s.slice(s.indexOf("function hemi(ch,o={}){"),s.indexOf("// ---- Map label ink")),original=section(base),revised=section(next);
const results={scope:"Exact #417 packaged raw-power simulation; only art.js intercepted. Controlled starts, actual live Chamber dropdown and seat keyboard/click. No player data.",base:hash(base),candidate:hash(next),platform:process.platform,node:process.version,cases:[],errors:[]};
const save=()=>fs.writeFileSync(out,JSON.stringify(results,null,2));
(async()=>{await lab.listen();let b;try{
 b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||"/tmp/chromium",args:["--no-sandbox"]});results.browser=b.version();
 for(const [st,seed,warm,pt] of (process.env.DIAG_ONLY?[["OH",31,12,"D"]]:[["OH",31,12,"D"],["TX",19,40,"R"],["NY",91,100,"D"],["CA",81,12,"R"]])){
 const row={st,seed,warm,pt,direct:[],actual:[]};results.cases.push(row);const modes={};
 try{
 for(const mode of ["base","next"]){
 const c=await b.newContext({viewport:{width:1440,height:900}}),p=await c.newPage();p.on("pageerror",e=>results.errors.push({mode,error:String(e)}));const origin=new URL(lab.url).origin;
 await c.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(mode==="next"&&u.pathname==="/src/art.js")return r.fulfill({body:next,contentType:"application/javascript; charset=utf-8"});return r.continue()});
 const url=new URL(lab.url);url.searchParams.delete("techsave");url.searchParams.delete("saveworker");await p.goto(url.toString());await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
 const bsha=await p.evaluate(async()=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(await (await fetch("src/art.js")).text()))),b=>b.toString(16).padStart(2,"0")).join(""));
 assert.equal(bsha,hash(mode==="base"?base:next));await p.evaluate(({st,seed,warm,pt})=>{newGame({st,pt,sd:seed,ix:pt==="D"?-40:40,se:"comp",nm:"Technology fixture",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;for(let i=0;i<warm;i++)tick(1);tab="Legislature";render()},{st,seed,warm,pt});modes[mode]={c,p};
 const election=p.getByRole("dialog",{name:"Election night"});
 if(await election.count()){
  const skip=election.getByRole("button",{name:"Skip to results",exact:true});
  if(await skip.isVisible())await skip.click({timeout:6000});
  const cont=election.getByRole("button",{name:"Continue",exact:true});
  await cont.click({timeout:6000});await election.waitFor({state:"hidden",timeout:6000});
 }
 if(await p.getByRole("dialog").count())throw Error("Unexpected dialog before Chamber qualification");
 if(await p.evaluate(()=>tab)!=="Legislature")await p.getByRole("button",{name:"Chamber",exact:true}).click({timeout:5000});
 assert.equal(await p.evaluate(()=>tab),"Legislature");

 }
 if(!process.env.DIAG_ONLY&&!process.env.GUI_ONLY)row.direct=await modes.next.p.evaluate(({original,revised})=>{
 const before=saveText(),out=[];
 for(const ch of CHALL){const M=members(ch),bills=G.bills.filter(b=>b.ch===ch).slice(0,2);if(!M.length)continue;
 for(const option of [{mode:"party"},{mode:"trust"},...bills.map(bill=>({mode:"party",bill}))]){
 const counts={base:0,next:0};const f0=Function("bv","return ("+original+")")((...a)=>{counts.base++;return bv(...a)}),f1=Function("bv","return ("+revised+")")((...a)=>{counts.next++;return bv(...a)});
 const a=f0(ch,option),b=f1(ch,option),originalCalls={...counts};if(a!==b)throw Error("markup mismatch "+ch+"/"+option.bill?.id);if(option.bill&&(counts.base!==M.length||counts.next!==1))throw Error("unexpected projection calls");if(!option.bill&&(counts.base||counts.next))throw Error("non-bill calculation");
 const times={base:[],next:[]};let check=0;
 for(let i=0;i<12;i++){const order=i%4===0||i%4===3?[["base",f0],["next",f1]]:[["next",f1],["base",f0]];for(const [k,f] of order){let t=performance.now();for(let j=0;j<4;j++)check+=f(ch,option).length;times[k].push(performance.now()-t)}}
 out.push({ch,seats:M.length,mode:option.bill?"bill":option.mode,bill:option.bill?.id,originalCalls,htmlBytes:a.length,times,check})
 }}
 if(saveText()!==before)throw Error("draw changed saved state");return out;
 },{original,revised});
 const snap=async p=>{await p.waitForFunction(()=>{const seats=[...document.querySelectorAll(".lgx-plan .seat")];return seats.length&&seats.every(s=>s.hasAttribute("aria-posinset")&&s.hasAttribute("aria-setsize"))&&document.querySelector("aside.rail")?.getAttribute("aria-label")==="Republic sidebar"},{},{timeout:5000});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));return p.evaluate(()=>({svg:document.querySelector(".hemi")?.outerHTML,app:document.querySelector("#app")?.innerHTML,labels:[...document.querySelectorAll(".hemi .seat")].map(e=>e.getAttribute("aria-label")),state:saveText(),ch:CHV,tab}));};
 for(const ch of ["SH","USH"]){
  for(const {p} of Object.values(modes)){const loc=p.locator("button").filter({hasText:ch==="SH"?"State House":"U.S. House"});const exact=p.locator('button[onclick*="CHV=\''+ch+'\'"]').first();if(await exact.count())await exact.click({timeout:5000});else{await p.evaluate(c=>{CHV=c;HM="party";render()},ch)}}
  const opts=await modes.base.p.getByLabel("Color the chamber by",{exact:true}).locator("option").evaluateAll(o=>o.map(e=>e.value));const selected=opts.find(x=>x.startsWith("b"));if(!selected){console.log("missing bill",st,ch,opts,await modes.base.p.evaluate(()=>({ch:CHV,tab,ids:G.bills.filter(b=>b.ch===CHV).map(b=>[b.id,b.t]),select:document.querySelector("[aria-label=\"Color the chamber by\"]")?.outerHTML})));throw Error("no selectable bill "+st+" "+ch)};
  for(const mode of ["party",selected,"trust",selected]){
   const state={};for(const [k,{p}] of Object.entries(modes)){await p.bringToFront();await p.getByLabel("Color the chamber by",{exact:true}).selectOption(mode);state[k]=await snap(p)}
   assert.equal(state.base.tab,"Legislature");assert.equal(state.base.ch,ch);assert.equal(state.next.ch,ch);assert.ok(state.base.labels.length>0);assert.deepEqual(state.base.labels,state.next.labels);assert.equal(state.base.svg,state.next.svg);assert.equal(state.base.state,state.next.state);
   const shots={};for(const [k,{p}] of Object.entries(modes)){shots[k]=hash(await p.locator(".hemi").screenshot({animations:"disabled"}))}
   let diff=null;if(state.base.app!==state.next.app){let i=0;while(i<Math.min(state.base.app.length,state.next.app.length)&&state.base.app[i]===state.next.app[i])i++;diff={offset:i,base:state.base.app.slice(Math.max(0,i-80),i+150),next:state.next.app.slice(Math.max(0,i-80),i+150)}};row.actual.push({ch,mode,seats:state.base.labels.length,svgHash:hash(state.base.svg),stateHash:hash(state.base.state),png:shots,pngEqual:shots.base===shots.next,fullAppEqual:state.base.app===state.next.app,fullAppDiff:diff});
  }
  // The same seat remains keyboard reachable and opens the same member dossier.
  for(const {p} of Object.values(modes)){const seat=p.locator(".hemi .seat").first();await seat.focus();assert.ok(await seat.evaluate(e=>e===document.activeElement));await seat.press("Enter");}
  const s0=await modes.base.p.evaluate(()=>({pro:PRO,open:!!document.querySelector(".hemi .seat.sel"),state:saveText()})),s1=await modes.next.p.evaluate(()=>({pro:PRO,open:!!document.querySelector(".hemi .seat.sel"),state:saveText()}));assert.deepEqual(s0,s1);row.actual.push({ch,keyboard:true,pro:s0.pro});
 for(const {p} of Object.values(modes)){await p.getByRole("dialog",{name:"Profile"}).getByRole("button",{name:"Close",exact:true}).click({timeout:5000});await p.getByRole("dialog",{name:"Profile"}).waitFor({state:"hidden",timeout:5000})}
 }
 console.log(st,"direct",row.direct.length,"actual",row.actual.length,"mismatched PNG",row.actual.filter(x=>x.pngEqual===false).length);save()
 }finally{for(const {c} of Object.values(modes))await c.close()}
 }
 assert.deepEqual(results.errors,[]);results.accept={direct:process.env.GUI_ONLY||process.env.DIAG_ONLY?null:results.cases.every(c=>c.direct.length>=8),actual:results.cases.every(c=>c.actual.length===10&&c.actual.every(r=>r.pngEqual!==false)),nonBillUnchanged:true};save();
 }catch(e){results.failure=String(e.stack||e);save();throw e}finally{if(b)await b.close();await new Promise(r=>lab.server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
