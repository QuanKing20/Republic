"use strict";
// Exact artifact served by its own checked launcher; only candidate office.js is intercepted.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),candidate=path.resolve(process.argv[3]),out=process.argv[4],base=fs.readFileSync(path.join(root,"Game/src/office.js"),"utf8"),next=fs.readFileSync(candidate,"utf8"),{start}=require(path.join(root,"START-TECH.cjs")),lab=start(root,{testPort:48469,worker:false,ui:false});
const sum=s=>crypto.createHash("sha256").update(s).digest("hex");
const old=base.slice(base.indexOf("let _v=0,_o=null;"),base.indexOf("const vote=(m,b)=>V(m,b);"));
const stat=a=>{const s=[...a].sort((a,b)=>a-b);return {n:s.length,median:(s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2,p95:s[Math.ceil(s.length*.95)-1],mean:s.reduce((a,b)=>a+b,0)/s.length}};
const result={scope:"Controlled actual packaged simulation, raw power and no storage; exact office.js replacement only. No live saves.",baseline:sum(base),candidate:sum(next),cases:[],errors:[],browser:process.env.CHROMIUM_EXECUTABLE||"/tmp/chromium",node:process.version,platform:process.platform};
const dump=()=>fs.writeFileSync(out,JSON.stringify(result,null,2));
(async()=>{await lab.listen();let browser;try{
browser=await chromium.launch({executablePath:result.browser,args:["--no-sandbox"]});result.browserVersion=browser.version();
async function setup(mode,fixture){const c=await browser.newContext({viewport:{width:1440,height:900}});const p=await c.newPage();p.on("pageerror",e=>result.errors.push({mode,error:String(e)}));const origin=new URL(lab.url).origin;
await c.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(mode==="next"&&u.pathname==="/src/office.js")return r.fulfill({body:next,contentType:"application/javascript; charset=utf-8"});return r.continue()});
const url=new URL(lab.url);url.searchParams.delete("techsave");url.searchParams.delete("saveworker");await p.goto(url.toString());await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
const raw=await p.evaluate(async()=>crypto.subtle.digest("SHA-256",new TextEncoder().encode(await (await fetch("src/office.js")).text())).then(x=>Array.from(new Uint8Array(x),b=>b.toString(16).padStart(2,"0")).join("")));
assert.equal(raw,mode==="next"?sum(next):sum(base));await p.evaluate(({st,seed,warm,pt})=>{newGame({st,pt,sd:seed,ix:pt==="D"?-40:40,se:"comp",nm:"Technology fixture",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;for(let i=0;i<warm;i++)tick(1);tab="Office";render()},fixture);return {c,p}}
const snap=p=>p.evaluate(async()=>{const raw=saveText(),state=JSON.parse(raw);if(state.G.en)delete state.G.en.t;const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,"0")).join("");return {q:G.n.q,raw:await hash(raw),normalized:await hash(JSON.stringify(state))}});
const match=(a,b)=>assert.deepEqual([a.q,a.normalized],[b.q,b.normalized]);
for(const [st,seed,warm,pt] of [["OH",31,0,"D"],["TX",19,40,"R"],["NY",91,100,"D"],["CA",81,12,"R"]]){
 const row={st,seed,warm,pt,ticks:[],votes:[],ui:[],heap:{}};result.cases.push(row);const x={};
 try{
 for(const k of ["base","next"])x[k]=await setup(k,{st,seed,warm,pt});
 const checkVote=async()=>x.next.p.evaluate(old=>{
   const ref=Function(old+";return V")();
   const before=saveText(),terms=new Set();let votes=0,expl=0,mismatch=0;const same=(a,b)=>a.length===b.length&&a.every((r,i)=>r.length===b[i].length&&r.every((s,j)=>Object.is(s,b[i][j])));
   const sampled=[];for(const ch of CHALL){const M=members(ch);const bs=G.bills.filter(b=>b.ch===ch).slice(0,8);for(const b of bs){const bb=bv(b,b.ver?.[ch]||b.p);for(const m of M.filter((_,i)=>i%Math.max(1,Math.floor(M.length/40))===0))sampled.push([m,bb])}}
   for(const [m,b] of sampled){const a=ref(m,b),c=V(m,b);if(!Object.is(a,c))throw Error("vote mismatch "+m.id+"/"+b.id+" "+a+"/"+c);votes++;const ta=[],tb=[];const aa=ref(m,b,ta),bb=V(m,b,tb);if(!Object.is(aa,bb)||!same(ta,tb))throw Error("term mismatch "+m.id+"/"+b.id);expl++;for(const t of ta)terms.add(t[0]);}
   const beforeTiming=saveText();if(before!==beforeTiming)throw Error("vote checks changed simulation state");
   const times={base:[],next:[]};let guard=0;
   for(let i=0;i<10;i++){const order=i%2?[["next",V],["base",ref]]:[["base",ref],["next",V]];for(const [k,f] of order){const t=performance.now();for(let n=0;n<8;n++)for(const [m,b] of sampled)guard+=f(m,b);times[k].push(performance.now()-t)}}
   if(saveText()!==before)throw Error("vote timing changed simulation state");
   return {q:G.n.q,votes,expl,terms:[...terms].sort(),times,sampled:sampled.length,guard};},old);
 const a=await snap(x.base.p),b=await snap(x.next.p);match(a,b);row.start={base:a,next:b};row.votes.push(await checkVote());
 for(let i=0;i<32;i++){
  const order=i%4===0||i%4===3?["base","next"]:["next","base"],times={},states={};
  for(const k of order){await x[k].p.bringToFront();times[k]=await x[k].p.evaluate(()=>{const t=performance.now();tick(1);return performance.now()-t});states[k]=await snap(x[k].p)}
  match(states.base,states.next);row.ticks.push({times,states});
 }
 row.votes.push(await checkVote());
 for(const k of ["base","next"]){const cd=await x[k].c.newCDPSession(x[k].p);await cd.send("HeapProfiler.collectGarbage");row.heap[k]=(await cd.send("Runtime.getHeapUsage")).usedSize;await cd.detach()}
 for(const tabName of ["Office","Chamber","People","Draft"]){
   const values={};for(const k of ["base","next"]){await x[k].p.bringToFront();const p=x[k].p;values[k]=await p.evaluate(n=>{tab=n;render();return {html:document.getElementById("app")?.innerHTML||"",bar:document.getElementById("bar")?.innerHTML||""}},tabName); values[k].state=await snap(p);}
   match(values.base.state,values.next.state);row.ui.push({tab:tabName,htmlEqual:values.base.html===values.next.html,barEqual:values.base.bar===values.next.bar,dom:[sum(values.base.html),sum(values.next.html)]});
 }
 row.timing={base:stat(row.ticks.map(r=>r.times.base)),next:stat(row.ticks.map(r=>r.times.next))};
 row.voteTiming={base:stat(row.votes.flatMap(r=>r.times.base)),next:stat(row.votes.flatMap(r=>r.times.next))};
 console.log(st,JSON.stringify({ticks:row.timing,vote:row.voteTiming,heap:row.heap,ui:row.ui,votes:row.votes.map(r=>r.votes)}));dump();
 }finally{for(const k of Object.keys(x))await x[k].c.close()}
}
assert.deepEqual(result.errors,[]);result.decision={votes:result.cases.every(c=>c.votes.every(r=>r.votes>0&&r.expl===r.votes)),states:result.cases.every(c=>c.ticks.length===32),dom:result.cases.every(c=>c.ui.every(r=>r.htmlEqual&&r.barEqual)),perf:result.cases.every(c=>c.timing.next.median<=c.timing.base.median*.97&&c.timing.next.p95<=c.timing.base.p95*1.05&&c.heap.next<=c.heap.base*1.1)};dump();console.log(result.decision)
}catch(e){result.failure=String(e.stack||e);dump();throw e}finally{if(browser)await browser.close();await new Promise(r=>lab.server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
