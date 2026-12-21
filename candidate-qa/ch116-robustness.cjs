"use strict";
// CH116: representative robustness criterion for campaign effort, with predeclared fixtures and uncertainty.
// Fixtures are 36 predeclared (state, party, seed, office) tuples. Each starts from ONE saved game made by the baseline tree, so the
// variants differ only in code, never in initial world. Natural, unsynchronised RNG (no resets). Per variant it reports the active-minus-passive
// share difference with a 95% interval, the win-rate difference, and how often the passive outcome differs from the baseline tree
// (trajectory divergence). Criterion proposed: lower bound of the 95% interval of the mean difference > 0 with >= 16 comparable fixtures.
// Usage: node candidate-qa/ch116-robustness.cjs <baseRoot> <variantRoot>[,<variantRoot>...] [--json]
const fs=require("fs"),path=require("path");
const calib=fs.readFileSync(path.join(__dirname,"campaign-depth-calibration.cjs"),"utf8");
const runtime=new Function("require","process",calib.slice(0,calib.indexOf("const root="))+"\nreturn runtime;")(require,process);
const [BASE,VARS]=[process.argv[2],(process.argv[3]||"").split(",").filter(Boolean)];
const STATES=["OH","TX","CA","VT","GA","PA","MI","NC","WA","NY","FL","IL"],OFFS=["ush","gov","pres"];
const FIX=[];for(let i=0;i<36;i++)FIX.push([STATES[i%12],i%2?"R":"D",1100+i*13,OFFS[Math.floor(i/12)]]);
const ACT=`(()=>{const C=G.camp;if(!C||!inRace(C))return;for(let j=0;j<2&&G.cap>0;j++)fund();if(G.cash>=adAmt(C,0,"nat"))adBuy("rec",0,"nat");if(G.cash>=adAmt(C,0,"nat"))fieldBuy(0);if(G.cap>0)appear("s");const t=endTargets().find(t=>endYes(who(t.id)));if(t&&G.cap>0)askEnd(t.id)})()`;
function mk(g,[st,pt,sd,office]){g("render=()=>{};startFresh();newGame("+JSON.stringify({st,pt,sd,nm:"Avery Reed",start:"office",age:42})+")");
 g(`(()=>{G.me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;G.me.hi=2;G.me.nid=60;G.run=${JSON.stringify(office)};G.camp=null;const b=balOf(G.home,${JSON.stringify(office)});G.me.pet=G.me.pet||{};G.me.pet[${JSON.stringify(office)}]=b.sig||0;G.cash=Math.max(G.cash,b.fee||0);ensureCamp(1)})()`);return g("saveText()")}
function play(g,init,active){g("render=()=>{};startFresh()");if(!g("loadText("+JSON.stringify(init)+")"))return null;for(let i=0;i<8&&!g("!!G.en");i++){if(active)g(ACT);g("G.inbox=[];tick(1);G.inbox=[]")}
 return g("!!G.en&&G.en.pl")?JSON.parse(g("JSON.stringify({w:G.en.w===G.me.nm,sh:G.en.myShare})")):null}
const mean=a=>a.reduce((x,y)=>x+y,0)/(a.length||1),sd=a=>{const m=mean(a);return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/Math.max(1,a.length-1))};
const roots=[BASE,...VARS],rt=roots.map(r=>runtime(r)),maker=runtime(BASE),rows=[];
for(const f of FIX){let init;try{init=mk(maker,f)}catch(e){continue}
 const row={cfg:f,v:roots.map((r,i)=>({passive:play(rt[i],init,false),active:play(rt[i],init,true)}))};rows.push(row)}
const out={fixtures:FIX.length,variants:roots.map((r,i)=>{
 const d=rows.filter(x=>x.v[i].passive&&x.v[i].active&&x.v[i].passive.sh!=null&&x.v[i].active.sh!=null).map(x=>x.v[i].active.sh-x.v[i].passive.sh);
 const m=mean(d),se=sd(d)/Math.sqrt(d.length||1),t=d.length>30?2.04:2.09;
 const wp=rows.filter(x=>x.v[i].passive&&x.v[i].passive.w).length,wa=rows.filter(x=>x.v[i].active&&x.v[i].active.w).length;
 const same=i===0?null:rows.filter(x=>x.v[0].passive&&x.v[i].passive&&x.v[0].passive.sh===x.v[i].passive.sh&&x.v[0].passive.w===x.v[i].passive.w).length;
 return{root:r,comparable:d.length,meanDelta:+m.toFixed(2),ci95:[+(m-t*se).toFixed(2),+(m+t*se).toFixed(2)],positive:d.filter(x=>x>0).length,activeWins:wa,passiveWins:wp,passiveOutcomeIdenticalToBase:same,total:rows.length}})};
console.log(JSON.stringify(process.argv.includes("--json")?{out,rows}:out,null,1));
