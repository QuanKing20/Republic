"use strict";
// Run: node candidate-qa/hourly-defense-cost-estimate.cjs desktop-preview
// Controlled seeded federal legislative careers; compare agenda cost to actual law activation.
const modules=["util","pack","data","helpers","parser","policy","economy","econ","fiscal"];
const suite=function suite(){
 const results=[],controls=[],metrics=[];
 const snap=()=>JSON.stringify({G,R});
 function check(name,f){try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}}
 const eq=(a,b)=>{if(Math.abs(a-b)>1e-8||!Number.isFinite(a)||!Number.isFinite(b))throw Error(a+" != "+b)};
 for(const [home,p,seed] of [["OH","D",42],["TX","R",43]]){
  function fixture(df,cons=0){R=seed;G={home,off:4,me:{id:0,p,P:1},n:{q:4,pp:p,mood:0},S:{},F:{dfx:df,gdp:1000,cons,def:8,dpt:150},lid:1};for(const st of ["OH","TX"])G.S[st]=mk(RAW.split(",").find(a=>a.startsWith(st+":")));R=seed}
  const cases=[["below-floor cut",.55,[-10],0],["below-floor modest raise",.55,[5],0],["below-floor multi-provision",.55,[5,-10,20],.2],["above-ceiling raise",2,[5],0],["above-ceiling cut",2,[-2],.2],["ordinary cut",1,[-20],0],["ordinary raise",1,[30],.2],["ordinary floor crossing",.65,[-20],0],["ordinary ceiling crossing",1.8,[30],0]];
  for(const [name,df,ds,cons] of cases)check(home+" "+name,()=>{fixture(df,cons);const b={p:ds.map(d=>({t:"defense",d}))},before=snap(),price=fedNet(b);if(before!==snap())throw Error("estimate mutated state");for(const p of b.p)PROV.defense.on(h0(),{fed:1,p,rt:{},out:{}});const actual=FSH.def*G.F.gdp*(G.F.dfx-df)*(1-.6*cons)*1000/natPop();metrics.push({home,name,price,actual,rate:G.F.dfx});if(name.startsWith("ordinary"))controls.push(JSON.stringify({price,actual,state:snap()}));eq(price,actual);eq(R,seed)});
  check(home+" deficit agenda does not reject a zero-cost cut",()=>{fixture(.55);if(fedNet({p:[{t:"defense",d:-10}]})>0)throw Error("cut classified as unfunded spending");eq(R,seed)});
  check(home+" packed state replay and RNG",()=>{fixture(.55,.2);const saved=packText(snap()),b={p:[{t:"defense",d:5},{t:"defense",d:-10}]};const replay=()=>{const price=fedNet(b);for(const p of b.p)PROV.defense.on(h0(),{fed:1,p,rt:{},out:{}});eq(price,FSH.def*G.F.gdp*(G.F.dfx-.55)*(1-.6*.2)*1000/natPop());return [snap(),rnd()]};const a=replay(),z=JSON.parse(unpackText(saved));G=z.G;R=z.R;const c=replay();if(JSON.stringify(a)!==JSON.stringify(c))throw Error("replay mismatch")});
 }
 return {results,controls,metrics};
};
function run(read){return new Function(modules.map(read).join("\n;\n")+"\nfunction h0(){return G.S[G.home]}\nreturn ("+suite.toString()+")();")()}
module.exports=run;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";const o=run(m=>fs.readFileSync(path.join(root,"src",m+".js"),"utf8"));for(const r of o.results)console.log((r.pass?"PASS ":"FAIL ")+r.name+(r.error?" — "+r.error:""));console.log(JSON.stringify(o.metrics));console.log(o.results.filter(r=>r.pass).length+"/"+o.results.length+" passed");if(o.results.some(r=>!r.pass))process.exitCode=1;}
