"use strict";
// CH113: paired campaign-effort simulation with common random numbers.
// Every arm of a fixture starts from the same saved game and, before every quarter, the RNG is reset to a value derived only from
// (fixture seed, quarter). World dynamics therefore draw the same numbers in every arm, and the only difference between arms is what the
// player did. Usage: node candidate-qa/ch113-paired-campaign.cjs [root=desktop-preview] [fixtures=30] [--json]
const fs=require("fs"),path=require("path"),vm=require("vm");
const calib=fs.readFileSync(path.join(__dirname,"campaign-depth-calibration.cjs"),"utf8");
const prefix=calib.slice(0,calib.indexOf("const root="));
const factory=new Function("require","process",prefix+"\nreturn runtime;")(require,process);
const root=process.argv[2]&&!process.argv[2].startsWith("--")?process.argv[2]:"desktop-preview",N=+process.argv[3]||30,JSON_OUT=process.argv.includes("--json");
const g=factory(root),run=s=>g(s),j=s=>JSON.parse(run("JSON.stringify("+s+")"));
const STATES=["OH","TX","CA","VT","GA","PA","MI","NC","WA","NY"],OFFS=["ush","gov","pres"];
const fixtures=[];for(let i=0;i<N;i++)fixtures.push([STATES[i%10],i%2?"R":"D",200+i*7,OFFS[Math.floor(i/10)%3]]);
const FUND="for(let j=0;j<2&&G.cap>0;j++)fund();";
const ACT={
 passive:"",
 fundOnly:FUND,
 ads:FUND+`for(let k=0;k<3;k++)if(G.cash>=adAmt(C,0,"nat"))adBuy("rec",0,"nat");`,
 field:FUND+`for(let k=0;k<3;k++)if(G.cash>=adAmt(C,0,"nat"))fieldBuy(0);`,
 appear:FUND+`if(G.cap>0)appear("s");if(G.cap>0)outreach();`,
 ask:FUND+`const t=endTargets().find(t=>endYes(who(t.id)));if(t&&G.cap>0)askEnd(t.id);`,
 full:FUND+`if(G.cash>=adAmt(C,0,"nat"))adBuy("rec",0,"nat");if(G.cash>=adAmt(C,0,"nat"))fieldBuy(0);if(G.cap>0)appear("s");const t=endTargets().find(t=>endYes(who(t.id)));if(t&&G.cap>0)askEnd(t.id);`};
function setup(st,pt,sd,office){
 run("render=()=>{};startFresh();newGame("+JSON.stringify({st,pt,sd,nm:"Avery Reed",start:"office",age:42})+")");
 run(`(()=>{G.me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;G.me.hi=2;G.me.nid=60;G.run=${JSON.stringify(office)};G.camp=null;const b=balOf(G.home,${JSON.stringify(office)});G.me.pet=G.me.pet||{};G.me.pet[${JSON.stringify(office)}]=b.sig||0;G.cash=Math.max(G.cash,b.fee||0);ensureCamp(1)})()`);
}
const rows=[];
for(const [st,pt,sd,office] of fixtures){
 let initial;try{setup(st,pt,sd,office);initial=run("saveText()")}catch(e){continue}
 const row={st,pt,sd,office,arms:{}};
 for(const arm of Object.keys(ACT)){
  if(!run("loadText("+JSON.stringify(initial)+")"))continue;
  for(let i=0;i<8&&!run("!!G.en");i++){
   if(ACT[arm])run(`(()=>{const C=G.camp;if(!C||!inRace(C))return;${ACT[arm]}})()`);
   run(`R=${(sd*7919+i*104729)|0};G.inbox=[];tick(1);G.inbox=[]`);
  }
  if(run("!!G.en&&G.en.pl"))row.arms[arm]=j("({w:G.en.w,sh:G.en.myShare,off:G.off,me:G.me.nm})");
 }
 rows.push(row);
}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,sd_=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))};
const out={root,fixtures:rows.length,arms:{}};
for(const arm of Object.keys(ACT)){if(arm==="passive")continue;
 const d=rows.filter(r=>r.arms.passive&&r.arms[arm]&&r.arms.passive.sh!=null&&r.arms[arm].sh!=null).map(r=>r.arms[arm].sh-r.arms.passive.sh);
 const wonP=rows.filter(r=>r.arms.passive&&r.arms.passive.w===r.arms.passive.me).length,wonA=rows.filter(r=>r.arms[arm]&&r.arms[arm].w===r.arms[arm].me).length;
 out.arms[arm]={comparable:d.length,meanDelta:+mean(d).toFixed(2),sdDelta:+sd_(d).toFixed(2),positive:d.filter(x=>x>0).length,negative:d.filter(x=>x<0).length,wins:wonA,passiveWins:wonP}}
console.log(JSON_OUT?JSON.stringify({out,rows}):JSON.stringify(out,null,1));
