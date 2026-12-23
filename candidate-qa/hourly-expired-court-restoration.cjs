"use strict";
// Run: node candidate-qa/hourly-expired-court-restoration.cjs desktop-preview
function run(read){
 const src=["util.js","pack.js","data.js","helpers.js","parser.js","policy.js","economy.js","econ.js","courts.js"].map(read).join("\n");
 return new Function(src+"\n"+(function suite(){
 const results=[],controls=[],metrics=[];
 const check=(name,fn)=>{try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
  function setup(tar=44,permanent=false,cut=false){
   R=seed;G={home,off:4,me:{id:0,p:party,P:1},n:{q:0},F:{tar},S:{},lid:1};
   G.S[home]=mk(RAW.split(",").find(a=>a.startsWith(home+":")));
   const s=G.S[home],p=parse((cut?"cut":"raise")+" tariffs by 5 points"+(permanent?"":" for 2 quarters")+" starting in 1 quarter",s,true);
   if(p.bad.length||p.P.length!==1)throw Error(JSON.stringify(p));
   const L=enact(s,{t:"Tariff",p:p.P,dl:p.dl},"[Federal] Tariff",0,1);
   return {s,L,it:L.items[0],c:{id:1,refs:[[home,L.id]]},rng:R};
  }
  const advance=q=>{G.n.q=q;sched(G.S[home],q)};
  const snapshot=()=>JSON.stringify({G,R});
  check(home+" expired delayed tariff never changes the economy",()=>{
   const {L,it,c,rng}=setup();ctSet(c,[0],"enj");advance(4);ctSet(c,[0],"act");
   const restored=it.st;advance(4);metrics.push({home,restored,rate:G.F.tar});
   return restored==="ended"&&G.F.tar===44&&L.st==="expired"&&it.st==="ended"&&R===rng;
  });
  check(home+" exact statutory end is not an activation window",()=>{
   const {L,it,c}=setup(-2,false,true);ctSet(c,[0],"enj");advance(3);ctSet(c,[0],"act");advance(3);
   return G.F.tar===-2&&it.st==="ended"&&L.st==="expired";
  });
  check(home+" final blocking case expires provision without activation",()=>{
   const {L,it,c}=setup(),c2={id:2,refs:c.refs};ctSet(c,[0],"enj");ctSet(c2,[0],"void");advance(4);ctSet(c,[0],"act");
   if(it.st!=="void"||it.blk.length!==1)return false;
   ctSet(c2,[0],"act");advance(4);return G.F.tar===44&&it.st==="ended"&&L.st==="expired"&&it.blk.length===0;
  });
  check(home+" packed reload with injunction produces same expired outcome",()=>{
   const {c}=setup();ctSet(c,[0],"enj");advance(4);const save=packText(snapshot());
   ctSet(c,[0],"act");advance(4);const expected=snapshot();
   const state=JSON.parse(unpackText(save));G=state.G;R=state.R;ctSet(c,[0],"act");advance(4);
   return expected===snapshot()&&G.F.tar===44&&G.S[home].laws[0].st==="expired";
  });
  check(home+" early restoration preserves delayed start",()=>{
   const {it,c,rng}=setup(10);ctSet(c,[0],"enj");ctSet(c,[0],"act");if(it.st!=="pending"||G.F.tar!==10)return false;
   advance(1);if(it.st!=="active"||G.F.tar!==15)return false;advance(3);controls.push(snapshot());return G.F.tar===10&&it.st==="ended"&&R===rng;
  });
  check(home+" restoration within statutory window still takes effect",()=>{
   const {it,c}=setup(10);ctSet(c,[0],"enj");advance(2);ctSet(c,[0],"act");advance(2);if(it.st!=="active"||G.F.tar!==15)return false;
   advance(3);controls.push(snapshot());return G.F.tar===10&&it.st==="ended";
  });
  check(home+" already-active provision expires normally while blocked",()=>{
   const {it,c}=setup(10);advance(1);ctSet(c,[0],"enj");advance(4);ctSet(c,[0],"act");advance(4);controls.push(snapshot());
   return G.F.tar===10&&it.st==="ended";
  });
  check(home+" permanent delayed provision still activates after court review",()=>{
   const {it,c}=setup(10,true);ctSet(c,[0],"enj");advance(5);ctSet(c,[0],"act");advance(5);controls.push(snapshot());
   return G.F.tar===15&&it.st==="active"&&it.end==null;
  });
  check(home+" repealed pending law never comes back",()=>{
   const {s,L,it,c}=setup(10);ctSet(c,[0],"enj");repealLaw(s,L.id);advance(4);ctSet(c,[0],"act");advance(4);controls.push(snapshot());
   return G.F.tar===10&&it.st==="ended"&&L.st==="repealed";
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
