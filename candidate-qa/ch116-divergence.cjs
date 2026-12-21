"use strict";
// CH116: first-divergence trace between two desktop trees (baseline vs a fiscal transplant) on natural, unsynchronised RNG.
// Both runs start from the identical saved fixture. Every federal-bill cost estimate (fedNet) is logged with the RNG state at the call;
// the first call whose estimate differs in sign, or whose RNG state differs, is the causal point where the two worlds part.
// Usage: node candidate-qa/ch116-divergence.cjs <baseRoot> <otherRoot> [--json]
const fs=require("fs"),path=require("path");
const calib=fs.readFileSync(path.join(__dirname,"campaign-depth-calibration.cjs"),"utf8");
const runtime=new Function("require","process",calib.slice(0,calib.indexOf("const root="))+"\nreturn runtime;")(require,process);
const [A,B]=[process.argv[2],process.argv[3]],JSON_OUT=process.argv.includes("--json");
const FIX=[["OH","D",1,"pres"],["TX","R",43,"pres"],["VT","D",12,"gov"],["OH","D",95,"ush"],["TX","R",43,"ush"],["CA","D",7,"ush"]];
function setup(g,st,pt,sd,office){const run=s=>g(s);
 run("render=()=>{};startFresh();newGame("+JSON.stringify({st,pt,sd,nm:"Avery Reed",start:"office",age:42})+")");
 run(`(()=>{G.me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;G.me.hi=2;G.me.nid=60;G.run=${JSON.stringify(office)};G.camp=null;const b=balOf(G.home,${JSON.stringify(office)});G.me.pet=G.me.pet||{};G.me.pet[${JSON.stringify(office)}]=b.sig||0;G.cash=Math.max(G.cash,b.fee||0);ensureCamp(1)})()`);return run("saveText()")}
function trace(root,initial){const g=runtime(root),run=s=>g(s);
 run("render=()=>{};startFresh()");if(!run("loadText("+JSON.stringify(initial)+")"))throw Error("load");
 run("globalThis.__L=[];globalThis.__F=fedNet;fedNet=function(b){const v=__F(b);__L.push([G.n.q,b.t,+v.toFixed(2),R]);return v}");
 const qs=[];for(let i=0;i<8&&!run("!!G.en");i++){run("G.inbox=[];tick(1);G.inbox=[]");qs.push(JSON.parse(run("JSON.stringify({q:G.n.q,R,def:G.F&&+G.F.def.toFixed(3),dpt:G.F&&+G.F.dpt.toFixed(2),mood:+G.n.mood.toFixed(3),u:+G.n.u.toFixed(3),pp:G.n.pp,fedBills:(G.bills||[]).filter(b=>FEDQ(b.ch)).map(b=>b.t).slice(0,6),poll:G.camp?+pollOf(G.camp,G.camp.k=='pres'?{st:G.home,dl:G.S[G.home].lean}:{}).sh.toFixed(2):null})")))}
 return{log:JSON.parse(run("JSON.stringify(__L)")),qs,end:JSON.parse(run("JSON.stringify(G.en?{w:G.en.w,sh:G.en.myShare}:null)"))}}
const res=[];
for(const [st,pt,sd,office] of FIX){const initial=setup(runtime(A),st,pt,sd,office),a=trace(A,initial),b=trace(B,initial);
 let first=null;const n=Math.min(a.log.length,b.log.length);
 for(let i=0;i<n;i++){const x=a.log[i],y=b.log[i];if(x[3]!==y[3]||x[1]!==y[1]){first={call:i,why:"stream or bill differs",base:x,other:y};break}if(Math.sign(x[2])!==Math.sign(y[2])||Math.abs(x[2]-y[2])>0.01){first={call:i,why:Math.sign(x[2])!==Math.sign(y[2])?"estimate changes sign":"estimate differs",base:x,other:y};break}}
 let flip=null;for(let i=0;i<n;i++){const x=a.log[i],y=b.log[i];if(x[3]!==y[3]||x[1]!==y[1])break;if(Math.sign(x[2])!==Math.sign(y[2])){flip={call:i,base:x,other:y};break}}
 let firstQ=null;for(let i=0;i<Math.min(a.qs.length,b.qs.length);i++){if(a.qs[i].R!==b.qs[i].R){firstQ={q:a.qs[i].q,base:a.qs[i],other:b.qs[i]};break}}
 res.push({cfg:[st,pt,sd,office],fedNetCalls:[a.log.length,b.log.length],firstEstimateDivergence:first,firstSignFlipWithIdenticalStream:flip,firstWorldDivergenceQuarter:firstQ&&{q:firstQ.q,baseDef:firstQ.base.def,otherDef:firstQ.other.def,baseMood:firstQ.base.mood,otherMood:firstQ.other.mood,basePoll:firstQ.base.poll,otherPoll:firstQ.other.poll},end:{base:a.end,other:b.end}})}
console.log(JSON.stringify(res,null,JSON_OUT?0:1));
