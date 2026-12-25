"use strict";
// Run: node candidate-qa/hourly-state-tax-clamp.cjs desktop-preview
function run(read){
 const src=["util.js","pack.js","data.js","helpers.js","parser.js","policy.js","economy.js","econ.js"].map(read).join("\n");
 return new Function(src+"\n"+(function suite(){
 const results=[],controls=[],metrics=[];
 const check=(name,fn)=>{try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
  function setup(){
   R=seed;G={home,off:0,me:{id:0,p:party,P:1},n:{q:0},S:{},lid:1};
   const s=mk(RAW.split(",").find(a=>a.startsWith(home+":")));s.tx={inc:4.5,sal:5.5,corp:6,prop:1.1};G.S[home]=s;return s;
  }
  function law(s,t,title){const p=parse(t,s);if(p.bad.length||p.P.length!==1)throw Error(JSON.stringify(p.bad));return enact(s,{t:title,p:p.P,dl:p.dl},title,G.n.q)}
  function advance(s,q){G.n.q=q;sched(s,q)}
  function clipped(cut){
   const s=setup(),L=law(s,"cut sales tax by 5.5 points for 2 quarters starting in 1 quarter","Tax holiday");
   law(s,"cut sales tax by "+cut+" points","Permanent tax relief");
   const prior=s.tx.sal,revenue=rev(s),rates=JSON.stringify({...s.tx,sal:0}),rng=R;
   advance(s,1);return {s,L,prior,revenue,rates,rng};
  }
  check(home+" scheduled tax holiday must not undo intervening permanent cut",()=>{
   const {s,L,prior,revenue,rates,rng}=clipped(2.75),active=s.tx.sal;
   advance(s,3);metrics.push({home,prior,active,expired:s.tx.sal,priorRevenue:revenue,afterRevenue:rev(s)});
   return prior===2.75&&active===0&&s.tx.sal===prior&&rev(s)===revenue&&L.st==="expired"&&JSON.stringify({...s.tx,sal:0})===rates&&R===rng;
  });
  check(home+" already zero rate cannot become a tax when the holiday expires",()=>{
   const {s,prior}=clipped(5.5);advance(s,3);return prior===0&&s.tx.sal===0;
  });
  check(home+" repealing the clipped holiday restores only applied relief",()=>{
   const {s,L,prior}=clipped(2.75);repealLaw(s,L.id);const once=JSON.stringify(s);repealLaw(s,L.id);
   return s.tx.sal===prior&&L.st==="repealed"&&JSON.stringify(s)===once;
  });
  check(home+" packed reload of a clipped active law expires identically",()=>{
   const {s,prior}=clipped(2.75),save=packText(JSON.stringify({G,R}));
   advance(s,3);const after=JSON.stringify({G,R});
   const restored=JSON.parse(unpackText(save));G=restored.G;R=restored.R;advance(G.S[home],3);
   return after===JSON.stringify({G,R})&&G.S[home].tx.sal===prior;
  });
  check(home+" suspension and reactivation recalculate the applied delta",()=>{
   const {s,L,prior}=clipped(2.75),it=L.items[0];PROV.tax.off(s,it);it.st="enj";
   if(s.tx.sal!==prior)return false;
   law(s,"raise sales tax by 3 points","Later revenue law");
   const next=s.tx.sal;PROV.tax.on(s,it);it.st="active";advance(s,3);
   return next===5.75&&s.tx.sal===next;
  });
  check(home+" ordinary temporary reduction preserves old law receipts",()=>{
   const s=setup(),L=law(s,"cut sales tax by 1.5 points for 2 quarters","Ordinary holiday");
   const active=s.tx.sal;advance(s,2);controls.push(JSON.stringify({G,R}));
   return active===4&&s.tx.sal===5.5&&L.st==="expired"&&!Object.hasOwn(L.items[0].rt,"taxDelta");
  });
  check(home+" ordinary temporary increase and repeal preserve receipts",()=>{
   const s=setup(),L=law(s,"raise sales tax by 1.5 points for 2 quarters","Ordinary increase");
   const active=s.tx.sal;repealLaw(s,L.id);controls.push(JSON.stringify({G,R}));
   return active===7&&s.tx.sal===5.5&&L.st==="repealed";
  });
  check(home+" legacy active law without applied-delta metadata remains loadable",()=>{
   const s=setup(),L=law(s,"cut sales tax by 1.5 points for 2 quarters","Legacy holiday");delete L.items[0].rt.taxDelta;
   const restored=JSON.parse(JSON.stringify({G,R}));G=restored.G;R=restored.R;advance(G.S[home],2);controls.push(JSON.stringify({G,R}));
   return G.S[home].tx.sal===5.5;
  });
  check(home+" permanent level setting still supersedes temporary relief",()=>{
   const s=setup(),L=law(s,"cut sales tax by 1.5 points for 2 quarters","Temporary relief");
   law(s,"set sales tax to 3 percent","Permanent rate");advance(s,2);controls.push(JSON.stringify({G,R}));
   return s.tx.sal===3&&L.items[0].out.superseded===1;
  });
 }
 return {results,controls,metrics};
}).toString()+"\nreturn suite();")();
}
module.exports=run;
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";
 const {results,metrics}=run(m=>fs.readFileSync(path.join(root,"src",m),"utf8"));
 for(const x of results)console.log((x.pass?"PASS ":"FAIL ")+x.name+(x.error?" "+x.error:""));
 console.log(JSON.stringify(metrics));console.log(results.filter(x=>x.pass).length+"/"+results.length+" passed");
 if(results.some(x=>!x.pass))process.exitCode=1;
}
