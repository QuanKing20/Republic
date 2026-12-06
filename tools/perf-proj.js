// Projection diagnostic for BL-034: who calls proj(), what one call costs, whether it consumes the random stream,
// and what the inbox post() body really costs (the CPU profile reports the V8 inspector's own Session.post instead).
//   node tools/perf-proj.js [quarters=400] [state=OH] [party=D] [seed=42]
const { newGame } = require("../tests/harness");
const Q = +process.argv[2] || 400, ST = process.argv[3] || "OH", PT = process.argv[4] || "D", SD = +process.argv[5] || 42;
const g = newGame(ST, PT, SD);
g.ctx.__now = () => Number(process.hrtime.bigint()) / 1e6;
g.run("render=function(){};var __inboxErr=0,__inboxMsg=''");
const act = "G.inbox.filter(i=>i.st=='open').slice(0,3).forEach(i=>{try{inboxAct(i.id,i.opts[0].id)}catch(e){__inboxErr++;__inboxMsg=String(e.message).slice(0,120)}})";
for (let q = 1; q <= Q - 20; q++) {
  try { g.run(act); } catch (e) { }
  try { g.run("tick(1);if(G.en)G.en.seen=1"); } catch (e) { break; }
}
g.run(`
var __pc={},__pt=[],__proj=proj,__rndC=0,__rnd=rnd;rnd=function(){__rndC++;return __rnd.apply(null,arguments)};
proj=function(){const s=new Error().stack.split("\\n")[2]||"?";const k=s.replace(/^\\s*at\\s*/,"").replace(/ \\(.*$/,"").replace(/.*[\\\\/]/,"");__pc[k]=(__pc[k]||0)+1;const r0=__rndC;const t=__now();const r=__proj.apply(null,arguments);__pt.push([__now()-t,__rndC-r0]);return r};
var __bi={n:0,ms:0},__post=post;post=function(){const t=__now();try{return __post.apply(null,arguments)}finally{__bi.n++;__bi.ms+=__now()-t}};
`);
g.run("__inboxErr=0");
for (let q = 0; q < 20; q++) {
  try { g.run(act); } catch (e) { }
  try { g.run("tick(1);if(G.en)G.en.seen=1"); } catch (e) { break; }
}
const r = g.run("({counts:__pc,times:__pt,inboxErr:__inboxErr,inboxMsg:__inboxMsg,q:G.n.q,post:__bi})");
const t = r.times.map(x => x[0]).sort((a, b) => a - b);
console.log("q", r.q, "proj calls", t.length, "total ms", t.reduce((a, b) => a + b, 0).toFixed(1), "p50", t[Math.floor(t.length / 2)].toFixed(3), "p95", t[Math.floor(t.length * .95)].toFixed(3));
console.log("rnd consumed by proj calls:", r.times.reduce((a, b) => a + b[1], 0));
console.log("inbox post() calls", r.post.n, "total ms over 20 quarters", r.post.ms.toFixed(2), "per quarter", (r.post.ms / 20).toFixed(3));
console.log("callers:", r.counts, "inbox action errors:", r.inboxErr);
const phases = g.run(`(function(){const s=G.S[G.home];const c=o=>JSON.parse(JSON.stringify(o));
 const tm=(f)=>{const t=__now();for(let i=0;i<10;i++)f();return +((__now()-t)/10).toFixed(3)};
 const clone=tm(()=>{c(s);c(s)});
 const sig=tm(()=>JSON.stringify(s));
 const P=parse('Raise the minimum wage by $2 and add $150 per person for schools',s,false).P;
 const sim=tm(()=>{const A=c(s),B=c(s);const n={...NATD(),u:s.u,h:s.h,aw:s.w};for(let i=0;i<8;i++){sched(A,i);sched(B,i);stepS(A,n);stepS(B,n)}});
 return {clonePair:clone,stringify:sig,simPair:sim,bytes:JSON.stringify(s).length}})()`);
console.log("phases (ms/call):", phases);
// Drafting desk: one Analyze click. The desk runs proj three times (baseline + bill at the central multiplier, then the
// bill at 0.6 and 1.5 for the uncertainty line), so this is the player-visible cost of the whole analysis, render included.
g.run("TTL='Perf Draft Act';TXT='Raise the minimum wage by $2. Spend $400 million on education. Raise the income tax by 0.5 points. In 2 years.';ICH='SH';DR=null;DRC=0;");
const anMs = g.run(`(function(){const t=[];for(let i=0;i<5;i++){DRC=0;const a=__now();an();t.push(+((__now()-a).toFixed(1)))}return t})()`);
console.log("analyze bill, 5 runs (ms):", anMs.join(" "), "| median", anMs.slice().sort((a, b) => a - b)[2]);
