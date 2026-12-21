// Regression: active legislative feuds must not survive departure or expiry.
// Run: node candidate-qa/hourly-feud-lifecycle.cjs desktop-preview
"use strict";
function run(read) {
 const src=["util.js","data.js","helpers.js","politics.js","congress.js","office.js","art.js","world.js","mind.js","campaign.js"].map(read).join("\n");
 return new Function(src+"\n"+(function suite(){
  const results=[];
  const check=(name,fn)=>{try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
  const pair=(a,b,q)=>{a.fd=b.id;b.fd=a.id;G.fd.push({a:a.id,b:b.id,q});mdMark(a,b,-.5,"a public feud");mdMark(b,a,-.5,"a public feud")};
  function init(home,p,seed,q=10){
   R=seed;IX=null;G={home,off:-1,n:{q,pp:p,mood:0},S:{[home]:{lean:0}},pid:1,me:{p,nm:"Player"},leg:[],sen:[],USH:[],USS:[],pool:{},bills:[],done:[],news:[],inbox:[],fd:[]};
   const a=nmem(0,p),b=nmem(0,p==="D"?"R":"D"),c=nmem(0,b.p),d=nmem(0,p);
   a.amb=.9;b.amb=.9;c.amb=.9;d.amb=.9;a.fac="a";b.fac="b";c.fac="b";d.fac="a";
   G.leg=[a,b,c,d];return {a,b,c,d};
  }
  function leave(m,how="defeated"){retire(m,how,"Left the legislature");G.leg=G.leg.filter(x=>x!==m);IX=null}
  for(const [home,p,seed] of [["OH","D",42],["TX","R",43]]){
   check(home+" defeated rival releases both active markers, keeps history",()=>{
    const {a,b}=init(home,p,seed);pair(a,b,8);leave(b);const mem=JSON.stringify(a.gr),car=JSON.stringify(b.car),r=R;
    worldTick();return G.fd.length===0&&a.fd==null&&b.fd==null&&who(b.id)===b&&JSON.stringify(a.gr)===mem&&JSON.stringify(b.car)===car&&R===r;
   });
   check(home+" two former members release feud",()=>{
    const {a,b}=init(home,p,seed);pair(a,b,8);leave(a,"retired");leave(b,"retired");worldTick();return !G.fd.length&&a.fd==null&&b.fd==null&&who(a.id)===a&&who(b.id)===b;
   });
   check(home+" unexpired feud between sitting members remains",()=>{
    const {a,b}=init(home,p,seed);pair(a,b,8);const expected=JSON.stringify(G.fd),r=R;worldTick();return JSON.stringify(G.fd)===expected&&a.fd===b.id&&b.fd===a.id&&R===r;
   });
   check(home+" sitting cross-chamber feud remains",()=>{
    const {a,b}=init(home,p,seed);G.leg=G.leg.filter(x=>x!==b);G.sen.push(b);pair(a,b,8);worldTick();return G.fd.length===1&&a.fd===b.id&&b.fd===a.id;
   });
   check(home+" expired feud releases both and retains grudge",()=>{
    const {a,b}=init(home,p,seed);pair(a,b,-2);const gr=JSON.stringify(a.gr);worldTick();return !G.fd.length&&a.fd==null&&b.fd==null&&JSON.stringify(a.gr)===gr;
   });
   check(home+" departure does not clear an unrelated sitting feud",()=>{
    const {a,b,c,d}=init(home,p,seed);pair(a,b,8);pair(c,d,8);leave(b);worldTick();return G.fd.length===1&&a.fd==null&&c.fd===d.id&&d.fd===c.id;
   });
   check(home+" expired/departed rival can be replaced this same quarter",()=>{
    const q=Array.from({length:100},(_,i)=>i+12).find(q=>hs(q,77)<.22&&Math.floor(hs(q,78)*4)===0);
    if(q==null)throw Error("no deterministic spawn quarter");
    const {a,b,c,d}=init(home,p,seed,q);pair(a,b,q-2);leave(b);leave(d,"retired");c.amb=.56;
    const r=R;worldTick();return G.fd.length===1&&G.fd[0].q===q&&a.fd===c.id&&c.fd===a.id&&b.fd==null&&R===r;
   });
   check(home+" serialized replay retains outcome and RNG",()=>{
    const {a,b}=init(home,p,seed);pair(a,b,8);leave(b);const saved=JSON.stringify(G),r=R;
    worldTick();const result=JSON.stringify(G),rr=R;G=JSON.parse(saved);IX=null;R=r;worldTick();
    return result===JSON.stringify(G)&&rr===R&&G.fd.length===0&&G.leg[0].fd==null;
   });
   check(home+" no feud stays unchanged on non-spawn quarter",()=>{
    const {a,b}=init(home,p,seed);const r=R;worldTick();return G.fd.length===0&&a.fd==null&&b.fd==null&&G.news.length===0&&R===r;
   });
  }
  return results;
 }).toString()+"\nreturn suite();")();
}
if(typeof module!=="undefined"){
 module.exports=run;
 if(require.main===module){
  const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";
  const results=run(p=>fs.readFileSync(path.join(root,"src",p),"utf8"));
  for(const r of results)console.log((r.pass?"PASS ":"FAIL ")+r.name+(r.error?" "+r.error:""));
  console.log(results.filter(r=>r.pass).length+"/"+results.length+" passed");
  if(results.some(r=>!r.pass))process.exitCode=1;
 }
}
