"use strict";
// Run: node candidate-qa/hourly-deceased-network-contact.cjs desktop-preview
function run(read){
 const source=["util.js","pack.js","data.js","helpers.js","parser.js","policy.js","economy.js","econ.js","justice.js","politics.js","congress.js","office.js","art.js","beliefs.js","world.js","campaign.js","alliance.js"].map(read).join("\n;\n");
 return new Function(source+"\nfunction render(){} function sn(s){return s}\n"+(function suite(){
 const results=[],controls=[],metrics=[];
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error("values differ: "+String(a).slice(0,90)+" != "+String(b).slice(0,90))};
 const check=(name,fn)=>{try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 const snap=()=>JSON.stringify({G,R});
 const reload=()=>{const z=JSON.parse(unpackText(packText(snap())));G=z.G;R=z.R;IX=null};
 for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
 function fixture(how,registry=true){
 R=seed;G={pid:100,iid:1,n:{q:0,pp:party},home,S:{},off:0,leg:[],sen:[],USH:[],USS:[],pool:{},gov:{p:party},news:[],inbox:[],cap:3,ld:{},cm:{SH:[],SS:[],USH:[],USS:[]},bills:[],done:[],bid:1};
 G.S[home]=mk(RAW.split(",").find(x=>x.startsWith(home+":")));
 G.me=Object.assign(nmem(party==="D"?5:-5,party),{id:0,P:1});const m=nmem(G.me.dl,party);G.leg=[G.me,m];IX=null;G.n.q=5;remember(m,"ally",20,"prior service",0);
 if(how){retire(m,how,how==="died"?"Died in office":"Left office");G.leg=[G.me];IX=null}
 if(registry)G.sx={gv:{[home]:m.id}};return m;
 }
 check(home+" direct contact with deceased person is inert",()=>{const m=fixture("died");const b=snap();wrReach(m.id);metrics.push({home,case:"dead direct",cap:G.cap,rel:relPeek(m)});eq(snap(),b);eq(who(m.id).out.how,"died");eq(G.cap,3)});
 check(home+" deceased registry contact absent from network",()=>{const m=fixture("died");const b=snap();eq(wrTies().some(x=>x.m.id===m.id),false);eq(snap(),b)});
 check(home+" round of calls does not spend slot on deceased contact",()=>{const m=fixture("died"),before=JSON.stringify(m),rng=R;wrRound();eq(G.cap,3);eq(JSON.stringify(m),before);eq(R,rng);eq(G.me.al?.rc,undefined)});
 check(home+" packed replay blocks deceased contact",()=>{const m=fixture("died"),id=m.id,b=snap();wrReach(id);const after=snap();G=JSON.parse(b).G;R=JSON.parse(b).R;IX=null;reload();wrReach(id);eq(snap(),after);eq(snap(),b)});
 check(home+" active legislator receives normal visit",()=>{const m=fixture(null,false),rng=R,rel=relPeek(m);wrReach(m.id);eq(G.cap,2);eq(G.me.al.rc[m.id],5);eq(relPeek(m)>rel,true);eq(R,rng);controls.push(snap())});
 check(home+" living former official remains available",()=>{const m=fixture("retired");eq(wrTies().some(x=>x.m.id===m.id),true);const rel=relPeek(m),rng=R;wrReach(m.id);eq(G.cap,2);eq(relPeek(m)>rel,true);eq(R,rng);controls.push(snap())});
 check(home+" normal round of calls remains available",()=>{const m=fixture(null,false),rel=relPeek(m),rng=R;wrRound();eq(G.cap,2);eq(G.me.al.rc[m.id],5);eq(relPeek(m)>rel,true);eq(R,rng);controls.push(snap())});
 check(home+" mixed network spends a slot only on living contact",()=>{const dead=fixture("died"),live=nmem(G.me.dl,party);G.leg.push(live);IX=null;remember(live,"ally",20,"prior service",0);const d=JSON.stringify(dead),rel=relPeek(live),rng=R;wrRound();eq(G.cap,2);eq(JSON.stringify(dead),d);eq(G.me.al.rc[dead.id],undefined);eq(G.me.al.rc[live.id],5);eq(relPeek(live)>rel,true);eq(R,rng)});
 }
 return {results,controls,metrics};
 }).toString()+"\nreturn suite();")();
}
module.exports=run;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";const {results,metrics}=run(m=>fs.readFileSync(path.join(root,"src",m),"utf8"));for(const x of results)console.log((x.pass?"PASS ":"FAIL ")+x.name+(x.error?" "+x.error:""));console.log(JSON.stringify(metrics));console.log(results.filter(x=>x.pass).length+"/"+results.length+" passed");if(results.some(x=>!x.pass))process.exitCode=1;}
