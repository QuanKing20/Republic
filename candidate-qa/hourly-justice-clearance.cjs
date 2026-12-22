"use strict";
// Regression: clearance is a probability, even after cumulative legal police appropriations.
// Run: node candidate-qa/hourly-justice-clearance.cjs desktop-preview
function run(read){
 const src=["util.js","data.js","helpers.js","policy.js","economy.js","econ.js","justice.js"].map(read).join("\n");
 return new Function(src+"\n"+(function suite(){
 const results=[],controls=[],metrics=[];
 const check=(name,fn)=>{try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 const near=(a,b)=>Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b));
 for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
  // Use the same seeded state initializer, law validation/enactment and quarterly
  // policy/justice model as the desktop. Detached state is the projection path;
  // external news/Almanac side effects are intentionally not part of this fixture.
  let s;
  function init(n){
   R=seed;G={home,off:0,me:{p:party},n:{q:0},S:{},lid:1,news:[]};
   s=mk(RAW.split(",").find(a=>a.startsWith(home+":")));jxInit(s);
   for(let i=0;i<n;i++){
    const p={t:"jus",k:"police",d:3*s.jx.b0.p};
    if(PROV.jus.val(p,{},s))throw Error("appropriation rejected");
    enact(s,{t:"Police appropriation "+i,p:[p]},null,G.n.q);
   }
  }
  function step(){G.n.q++;sched(s,G.n.q);pol_pre(s);jxStep(s,G.n);}
  function advance(n){for(let i=0;i<n;i++)step();}
  function bounded(){return JCN.every(c=>s.jx.clr[c]>=0&&s.jx.clr[c]<=1&&s.jx.A[c]<=s.jx.O[c]*jpp(s)+1e-8);}
  check(home+" baseline and ordinary policy unchanged",()=>{init(0);advance(4);const a=JSON.stringify(s);if(!near(s.jx.clr.d,.6))return false;init(1);advance(16);const J=s.jx;controls.push(a,JSON.stringify(s));return bounded()&&near(J.clr.d,JK.d.cl*rPower(J.po/JPO,.3))});
  check(home+" cumulative valid appropriations saturate clearance",()=>{init(3);advance(16);const J=s.jx;metrics.push({home,q:G.n.q,clearance:J.clr.d,offenses:J.O.d*jpp(s),arrests:J.A.d});return J.po>JPO*6&&J.clr.d===1});
  check(home+" arrests cannot exceed modeled offenses",()=>{init(3);advance(16);return bounded()&&near(s.jx.A.d,s.jx.O.d*jpp(s))});
  check(home+" every quarter respects probability and arrest bounds",()=>{init(3);let ok=true;for(let i=0;i<24;i++){step();ok=bounded()&&ok}return ok});
  check(home+" courts and incarceration remain finite",()=>{init(3);advance(24);const J=s.jx;return [J.pend,J.prA,J.cvA,J.adm,J.rel,J.dc,...Object.values(J.inm)].every(Number.isFinite)&&JCN.every(c=>J.inm[c]>=0&&J.pc[c]>=0)});
  check(home+" repeal and attrition restore the ordinary clearance rule",()=>{init(3);advance(16);for(const L of s.laws)repealLaw(s,L.id);advance(24);return bounded()&&s.jx.clr.d<1&&near(s.jx.clr.d,JK.d.cl*rPower(s.jx.po/JPO,.3))});
  check(home+" legacy serialized snapshot resumes deterministically",()=>{init(3);advance(8);const save=JSON.stringify({G,s,R});advance(12);const a=JSON.stringify({G,s,R});const restored=JSON.parse(save);G=restored.G;s=restored.s;R=restored.R;advance(12);return a===JSON.stringify({G,s,R})&&R===restored.R});
  check(home+" no random draws from justice quarters",()=>{init(3);const rng=R;advance(24);return R===rng});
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
