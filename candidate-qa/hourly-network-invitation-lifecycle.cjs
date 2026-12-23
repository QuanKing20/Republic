"use strict";
// Regression: pending invitations must not grant benefits after an inviter dies.
// Run: node candidate-qa/hourly-network-invitation-lifecycle.cjs desktop-preview
function run(read){
 const src=["util.js","data.js","helpers.js","policy.js","economy.js","econ.js","politics.js","congress.js","office.js","alliance.js","world.js","campaign.js"].map(read).join("\n");
 return new Function(src+"\nlet paints=0;function render(){paints++}\n"+(function suite(){
  const results=[],controls=[],metrics=[];
  const check=(name,fn)=>{try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
  for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
   function setup(sub,life){
    R=seed;IX=null;G={home,off:0,cap:4,me:{id:0,P:1,p:party,nm:"Player",mem:[]},n:{q:5},S:{},leg:[],sen:[],USH:[],USS:[],pool:{},news:[],bills:[],inbox:[],pub:[],iid:1,pid:1000};
    const h=mk(RAW.split(",").find(a=>a.startsWith(home+":")));G.S[home]=h;
    const m=mem(h,1,party);G.leg=[G.me,m];
    const it=post("ask",{sub,mid:m.id,opts:(sub==="stump"?["yes","letter","no"]:["yes","no"]).map(id=>({id})),dl:3});
    if(life==="dead"){retire(m,"died");G.leg.pop();IX=null}
    if(life==="missing"){G.leg.pop();IX=null}
    G.n.q++;
    return {m,it};
   }
   for(const kind of ["summit","deleg","mentee","stump"]){
    check(home+" "+kind+" full schedule leaves state and cooldowns untouched",()=>{
     const {it}=setup(kind,"live");G.cap=0;const rng=R,before=JSON.stringify(G);
     inboxAct(it.id,"yes");return before===JSON.stringify(G)&&R===rng;
    });
    check(home+" "+kind+" one reply refreshes once",()=>{
     const {it}=setup(kind,"live");paints=0;inboxAct(it.id,"no");inboxAct(it.id,"no");
     return paints===1&&it.st==="done";
    });
   }
   for(const kind of ["mentee","stump","endorse"]){
    check(home+" "+kind+" expiration cannot penalize a deceased inviter",()=>{
     const {m,it}=setup(kind,"dead");G.n.q=it.due;const before=JSON.stringify(m);
     expireInbox();return it.st==="expired"&&/no longer available/.test(it.res)&&before===JSON.stringify(m);
    });
   }
   function rejected(sub,life,oid){
    const {m,it}=setup(sub,life),before=JSON.stringify({m,cap:G.cap,pub:G.pub,me:G.me,R});
    inboxAct(it.id,oid);
    const unchanged=before===JSON.stringify({m,cap:G.cap,pub:G.pub,me:G.me,R});
    const settled=it.st==="done"&&it.end===G.n.q&&/no longer available/.test(it.res||"");
    const once=JSON.stringify(G);inboxAct(it.id,oid);
    metrics.push({home,sub,life,oid,cap:G.cap,mem:m.mem.length,settled});
    return unchanged&&settled&&once===JSON.stringify(G);
   }
   for(const [sub,life,oid] of [["mentee","dead","yes"],["mentee","dead","no"],["mentee","missing","yes"],["stump","dead","yes"],["stump","dead","letter"],["stump","missing","yes"]])check(home+" "+sub+" "+life+" "+oid,()=>rejected(sub,life,oid));
   check(home+" live mentorship costs one slot and records real ally",()=>{const {m,it}=setup("mentee","live");inboxAct(it.id,"yes");controls.push(JSON.stringify({G,R}));return G.cap===3&&it.st==="done"&&G.me.al.pr.includes(m.id)&&m.mem.some(e=>e.k==="mentor"&&e.w===4)});
   check(home+" live campaign appearance records press and ally",()=>{const {m,it}=setup("stump","live");inboxAct(it.id,"yes");controls.push(JSON.stringify({G,R}));return G.cap===3&&it.st==="done"&&m.mem.some(e=>e.w===4)&&G.pub.length===1});
   check(home+" live letter remains free",()=>{const {m,it}=setup("stump","live");inboxAct(it.id,"letter");controls.push(JSON.stringify({G,R}));return G.cap===4&&it.st==="done"&&m.mem.some(e=>e.w===1.4)});
   check(home+" full schedule leaves legitimate invitation open",()=>{const {m,it}=setup("mentee","live");G.cap=0;inboxAct(it.id,"yes");controls.push(JSON.stringify({G,R}));return G.cap===0&&it.st==="open"&&m.mem.length===0});
   check(home+" serialized older dead invitation resolves deterministically",()=>{const {it}=setup("mentee","dead");const save=JSON.stringify({G,R}),rng=R;inboxAct(it.id,"yes");const after=JSON.stringify({G,R});const restored=JSON.parse(save);G=restored.G;G.me=G.leg[0];R=restored.R;IX=null;inboxAct(it.id,"yes");return after===JSON.stringify({G,R})&&R===rng&&G.cap===4});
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
