"use strict";
// Run: node candidate-qa/hourly-deceased-cosponsor-debts.cjs desktop-preview
function run(read){
 const source=["util.js","pack.js","data.js","helpers.js","parser.js","policy.js","economy.js","econ.js","justice.js","politics.js","congress.js","office.js","art.js","beliefs.js","world.js","campaign.js","alliance.js"].map(read).join("\n;\n");
 return new Function(source+"\n"+(function suite(){
 function sn(s){return s}
 const results=[],controls=[],metrics=[];
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 const check=(name,fn)=>{try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 const snap=()=>JSON.stringify({G,R});
 const reload=()=>{const z=JSON.parse(unpackText(packText(snap())));G=z.G;R=z.R;IX=null};
 for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
  function fixture(npc=false){
   R=seed;G={pid:100,iid:1,n:{q:0,pp:party},home,S:{},off:0,leg:[],sen:[],USH:[],USS:[],pool:{},gov:{p:party},news:[],inbox:[],cap:3,ld:{},cm:{},bills:[],done:[],bid:1};
   const s=G.S[home]=mk(RAW.split(",").find(x=>x.startsWith(home+":")));
   G.me=Object.assign(nmem(party==="D"?5:-5,party),{id:0,P:1});
   const cr=nmem(G.me.dl,party),db=npc?nmem(G.me.dl,party):G.me;G.leg=npc?[G.me,cr,db]:[G.me,cr];IX=null;
   const o=obMake(cr,db,{id:99},"cosponsor");G.n.q=5;
   const b=Object.assign(mkB("Schools",[{t:"sp",k:"edu",d:10}],cr,s),{ch:"SH",lvl:"S",st:"calendar",ver:{},cos:[],cmt:{}});
   G.bills=[b];return {cr,db,o,b};
  }
  function remove(m,how="died"){retire(m,how,how==="died"?"Died in office":"Left office");G.leg=G.leg.filter(x=>x!==m);IX=null}
  check(home+" deceased creditor cannot issue a new trade",()=>{const {cr,o,b}=fixture();remove(cr);const rng=R;obTick();metrics.push({home,status:o.st,newRequests:G.inbox.length});eq(o.st,"lapsed");eq(o.end,5);eq(G.inbox.length,0);eq(b.cmt,{});eq(G.cap,3);eq(who(cr.id).out.how,"died");eq(R,rng)});
  check(home+" outstanding receipt closes without touching other inbox items",()=>{const {cr,o}=fixture();obTick();eq(G.inbox.length,1);const it=G.inbox[0];post("sto",{t:"Other matter",opts:[{id:"ok",l:"Noted"}]});const other=JSON.stringify(G.inbox[1]);remove(cr);G.n.q++;const rng=R;obTick();eq(o.st,"lapsed");eq(it.st,"done");eq(it.end,6);eq(JSON.stringify(G.inbox[1]),other);eq(G.cap,3);eq(R,rng)});
  check(home+" death lapses even before collection window",()=>{const {cr,o}=fixture();G.n.q=1;remove(cr);obTick();eq(o.st,"lapsed");eq(o.end,1);eq(G.inbox.length,0)});
  check(home+" deceased NPC debtor does not leave an open personal debt",()=>{const {db,o,b}=fixture(true);remove(db);const rng=R;obTick();eq(o.st,"lapsed");eq(b.cmt,{});eq(R,rng)});
  check(home+" packed reload reproduces death handling",()=>{const {cr}=fixture();obTick();remove(cr);G.n.q++;const old=snap();obTick();const expected=snap();G=JSON.parse(old).G;R=JSON.parse(old).R;IX=null;reload();obTick();eq(snap(),expected);eq(G.ob[0].st,"lapsed");eq(G.inbox[0].st,"done")});
  check(home+" no new obligations to or from a deceased NPC",()=>{const {cr,db,b}=fixture(true);remove(cr);G.ob=[];eq(obMake(cr,db,b,"cosponsor"),null);eq(obMake(db,cr,b,"cosponsor"),null);eq(G.ob.length,0)});
  check(home+" living creditor still requests one vote and retains pending receipt",()=>{const {cr,o}=fixture();const rng=R;obTick();obTick();eq(o.st,"open");eq(o.called,5);eq(G.inbox.length,1);eq(G.inbox[0].mid,cr.id);eq(G.inbox[0].st,"open");eq(R,rng);controls.push(snap())});
  check(home+" retired living creditor retains prior collection behavior",()=>{const {cr,o}=fixture();remove(cr,"retired");obTick();eq(o.st,"open");eq(G.inbox.length,1);eq(who(cr.id).out.how,"retired");controls.push(snap())});
  check(home+" historical fulfilled obligation and closed receipt preserved",()=>{const {cr,o}=fixture();obTick();o.st="kept";o.end=G.n.q;G.inbox[0].st="done";G.inbox[0].end=G.n.q;remove(cr);const before=snap();obTick();eq(snap(),before);controls.push(snap())});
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
