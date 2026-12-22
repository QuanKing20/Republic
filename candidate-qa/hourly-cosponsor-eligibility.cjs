"use strict";
// Run: node candidate-qa/hourly-cosponsor-eligibility.cjs desktop-preview
function run(read){
 const sources=["util.js","data.js","congress.js","office.js","alliance.js"].map(read).join("\n");
 const adapters=`function render(){} function dt(){return "Q1 2029"} function digest(){} function chron(){} function obMake(){return null}`;
 return new Function(sources+"\n"+adapters+"\n"+(function suite(){
  const results=[];
  function check(name,f){try{if(!f())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}}
  // Hold willingness constant to isolate eligibility. The roster resolver, seeded member generator,
  // relationship memory, slot accounting, cap, cooldown, and legislative log are real game code.
  cosWill=(m)=>({ok:true,x:m.p!==G.me.p,v:1});
  function init(home,p,seed){
   R=seed;IX=null;
   G={home,off:0,n:{q:8},pid:100,me:{id:0,P:1,p,nm:"Player"},leg:[],sen:[],USH:[],USS:[],pool:{},bills:[{id:1,sp:{id:0},st:"committee",ch:"SH",t:"Education bill",cos:[],hist:[]}],cap:3,ld:{},cq:{}};
   const other=p==="D"?"R":"D",m=nmem(5,p),x=nmem(-5,other),s=nmem(2,p),former=nmem(0,p);
   G.leg=[G.me,m,x];G.sen=[s];G.pool[former.id]=former;
   return {b:G.bills[0],m,x,s,former};
  }
  const snap=()=>JSON.stringify({g:G,r:R});
  function unchanged(f){const before=snap();f();return before===snap()}
  for(const [home,p,seed] of [["OH","D",42],["TX","R",43]]){
   check(home+" sitting colleague signs",()=>{let {b,m}=init(home,p,seed);cosAsk(1,m.id);return b.cos.length===1&&b.cos[0]===m.id&&G.cap===2&&b.hist.length===1&&m.mem.length===1});
   check(home+" cross-party colleague signs",()=>{let {b,x}=init(home,p,seed);cosAsk(1,x.id);return b.cos[0]===x.id&&G.me.al.xp===.8&&G.cap===2});
   check(home+" other chamber refused",()=>{let {s}=init(home,p,seed);return unchanged(()=>cosAsk(1,s.id))});
   check(home+" former member refused",()=>{let {former}=init(home,p,seed);return unchanged(()=>cosAsk(1,former.id))});
   check(home+" retired member with warm who cache refused",()=>{let {m}=init(home,p,seed);who(m.id);G.leg=G.leg.filter(x=>x.id!==m.id);G.pool[m.id]=m;return unchanged(()=>cosAsk(1,m.id))});
   check(home+" old chamber after election refused",()=>{let {m}=init(home,p,seed);G.off=3;return unchanged(()=>cosAsk(1,m.id))});
   check(home+" private citizen refused",()=>{let {m}=init(home,p,seed);G.off=-1;return unchanged(()=>cosAsk(1,m.id))});
   check(home+" executive refused",()=>{let {m}=init(home,p,seed);G.off=1;return unchanged(()=>cosAsk(1,m.id))});
   check(home+" new chamber calendar valid",()=>{let {b,s}=init(home,p,seed);G.off=3;b.ch="SS";b.st="calendar";cosAsk(1,s.id);return b.cos[0]===s.id&&G.cap===2});
   check(home+" duplicate refused",()=>{let {m}=init(home,p,seed);cosAsk(1,m.id);return unchanged(()=>cosAsk(1,m.id))});
   check(home+" cap preserved",()=>{let {b,m}=init(home,p,seed);b.cos=[201,202,203,204];return unchanged(()=>cosAsk(1,m.id))});
   check(home+" prior request this quarter refused",()=>{let {m}=init(home,p,seed);G.cq[m.id]=G.n.q;return unchanged(()=>cosAsk(1,m.id))});
   check(home+" closed bill refused",()=>{let {b,m}=init(home,p,seed);b.st="dead";return unchanged(()=>cosAsk(1,m.id))});
   check(home+" serialized-state replay of valid and invalid requests",()=>{let {m,s,former}=init(home,p,seed);const saved=JSON.stringify(G),r=R;const act=()=>{cosAsk(1,m.id);cosAsk(1,s.id);cosAsk(1,former.id)};act();const first=snap();G=JSON.parse(saved);G.leg[0]=G.me;R=r;IX=null;act();return first===snap()&&G.bills[0].cos.length===1&&G.cap===2&&R===r});
  }
  return results;
 }).toString()+"\nreturn suite();")();
}
module.exports=run;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";const results=run(p=>fs.readFileSync(path.join(root,"src",p),"utf8"));for(const r of results)console.log((r.pass?"PASS ":"FAIL ")+r.name+(r.error?" "+r.error:""));console.log(results.filter(r=>r.pass).length+"/"+results.length+" passed");if(results.some(r=>!r.pass))process.exitCode=1;}
