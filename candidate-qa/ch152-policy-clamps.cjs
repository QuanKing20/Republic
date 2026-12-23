"use strict";
// Real parser, law scheduler and provision hooks, in two different state contexts.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),vm=require("node:vm");
const root=process.argv[2]||"desktop-preview";
const source=["util","pack","data","helpers","parser","policy","economy","econ"].map(x=>fs.readFileSync(path.join(root,"src",x+".js"),"utf8")).join("\n");
const controls=process.argv.includes("--controls-only");
const results=vm.runInNewContext(source+"\n("+function suite(){
 const out=[],snapshots=[];const close=(a,b)=>Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b));
 function check(n,fn){try{fn();out.push({n,ok:true})}catch(e){out.push({n,ok:false,err:String(e)})}}
 const eq=(a,b)=>{if(!close(a,b))throw Error(a+" != "+b)};
 for(const [home,other,party,seed] of [["OH","TX","D",42],["TX","OH","R",43]]){
  const setup=()=>{R=seed;G={home,off:4,me:{id:0,p:party,P:1},n:{q:0},S:{},lid:1,F:{tar:0,imm:0,dfx:1}};for(const st of [home,other])G.S[st]=mk(RAW.split(",").find(a=>a.startsWith(st+":")));};
  const state=()=>G.S[home],states=()=>Object.values(G.S);
  // Delayed, statutory bounded mechanisms: initial value is a plausible receipt from earlier laws.
  const cases=[
   {name:"tariff upper",fed:true,field:"tar",start:40,move:44,line:"raise tariffs by 5 points",active:45},
   {name:"tariff lower",fed:true,field:"tar",start:2.5,move:0,line:"cut tariffs by 5 points",active:-2.5},
   {name:"immigration upper",fed:true,field:"imm",start:155,move:190,line:"raise legal immigration by 40 percent",active:200},
   {name:"immigration lower",fed:true,field:"imm",start:-70,move:-95,line:"cut legal immigration by 25 percent",active:-100},
   {name:"defense upper",fed:true,field:"dfx",start:1.4,move:1.68,line:"raise defense spending by 20 percent",active:1.9},
   {name:"defense lower",fed:true,field:"dfx",start:.9,move:.72,line:"cut defense spending by 25 percent",active:.6},
   {name:"regulation upper",field:"reg",start:7,move:9,line:"tighten regulation by 2 points",active:10},
   {name:"regulation lower",field:"reg",start:3,move:1,line:"loosen regulation by 2 points",active:0},
   {name:"state education floor",field:"sp",start:100,move:10,line:"cut education spending by $50 per person",active:0},
   {name:"state education ceiling",field:"sp",start:100,move:290,line:"raise education spending by $50 per person",active:300},
   {name:"federal grant floor",fed:true,field:"fg",start:100,move:60,line:"cut education spending by $30 per person",active:50},
   {name:"federal grant ceiling",fed:true,field:"fg",start:100,move:160,line:"raise education spending by $30 per person",active:170}
  ];
  for(const c of cases){
   const get=()=>c.field==="sp"||c.field==="fg"?state()[c.field].edu:c.field==="reg"?state().reg:G.F[c.field];
   const set=v=>{if(c.field==="sp"||c.field==="fg")for(const s of states())s[c.field].edu=v;else if(c.field==="reg")state().reg=v;else G.F[c.field]=v};
   function prepare(moved=true){
    setup();if(c.field==="sp")for(const s of states())s.b.edu=300/LIM.spMult;
    if(c.field==="fg")for(const s of states()){s.fg0.edu=100;s.b.edu=1000}
    set(c.start);const p=parse(c.line+" for 2 quarters starting in 1 quarter",state(),!!c.fed);
    if(p.bad.length||p.P.length!==1)throw Error(JSON.stringify(p.bad));
    const fid=G.lid;const laws=(c.fed?states():[state()]).map(s=>enact(s,{t:"Temporary policy",p:p.P,dl:p.dl},(c.fed?"[Federal] ":"")+"Temporary policy",0,fid));
    if(moved)set(c.move);return laws;
   }
   function advance(q){G.n.q=q;for(const s of states())sched(s,q)}
   if(controls){prepare(false);advance(1);snapshots.push(JSON.stringify({G,R}));advance(3);snapshots.push(JSON.stringify({G,R}));continue;}
   check(home+" "+c.name+" expires to the actual pre-activation value",()=>{const l=prepare(),rng=R;advance(1);eq(get(),c.active);advance(3);eq(get(),c.move);if(!l.every(x=>x.st==="expired")||R!==rng)throw Error("lifecycle/RNG");});
   check(home+" "+c.name+" repeal and packed replay",()=>{const l=prepare();advance(1);const snap=packText(JSON.stringify({G,R}));const run=()=>{const a=G.S[home].laws[0];for(const s of c.fed?states():[state()])repealLaw(s,s.laws[0].id);eq(get(),c.move);const once=JSON.stringify({G,R});for(const s of c.fed?states():[state()])repealLaw(s,s.laws[0].id);if(once!==JSON.stringify({G,R})||a.st!=="repealed")throw Error("repeal not idempotent");return once};const a=run(),v=JSON.parse(unpackText(snap));G=v.G;R=v.R;if(a!==run())throw Error("packed replay divergence")});
   check(home+" "+c.name+" reactivation captures a new actual change",()=>{prepare();advance(1);const s=state(),it=s.laws[0].items[0];PROV[it.p.t].off(s,it);eq(get(),c.move);set(c.start);PROV[it.p.t].on(s,it);PROV[it.p.t].off(s,it);eq(get(),c.start);});
  }
 }
 return controls?snapshots:out;
}.toString()+")()",{TextEncoder,TextDecoder,controls});
if(controls){const hash=require("node:crypto").createHash("sha256").update(JSON.stringify(results)).digest("hex");console.log(results.length+" snapshots "+hash);process.exit(0)}
for(const x of results)console.log((x.ok?"PASS ":"FAIL ")+x.n+(x.err?" — "+x.err:""));
console.log(results.filter(x=>x.ok).length+"/"+results.length);
if(results.some(x=>!x.ok))process.exitCode=1;
