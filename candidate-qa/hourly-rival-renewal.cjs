"use strict";
// Actual desktop gameplay modules: controlled out-of-office careers, not a browser mock of crew logic.
// Run: node candidate-qa/hourly-rival-renewal.cjs desktop-preview
const names=["util","data","helpers","congress","office","story","stories","crew"];
const body=`
const results=[];
const check=(name,fn)=>{try{if(fn()!==true)throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
function start(home,p,seed){
 R=99;G={home,off:-1,me:{nm:"Player",p,aff:p,dst:{dl:5,ar:DK[1].k},oo:{org:5}},n:{q:8},pid:100,sx:{r:seed,pid:50000,sid:1,st:[],hist:[],halt:null},inbox:[],iid:1,cap:4,pool:{},grp:{},plat:[]};
}
function retired(home="OH",p="D",seed=42){
 start(home,p,seed);
 const r=sxRng(()=>crewRival());G.pool[r.m.id]=r.m;
 r.run=2028;crewRivTick(); // campaign ended; actual retirement transition
 if(r.gone!==8||r.run!==0)throw Error("rival did not retire");
 return r.m.id;
}
function event(q){G.n.q=q;G.me.crew.ev.fight=q;sxRng(()=>crewEv())}
function renewed(old){
 const r=G.me.crew.riv,s=G.sx.st[0],i=G.inbox[0];
 return r.m.id!==old&&!r.gone&&r.q===20&&G.sx.st.length===1&&s.d.kd==="riv0"&&s.d.tt.includes(r.m.nm)&&i.sid===s.id&&i.st==="open"&&sxStatus(s).k==="decide"&&G.pool[old].id===old&&G.pid===100&&R===99;
}
check("Ohio: retired rival can be replaced at the 12-quarter boundary",()=>{const old=retired();event(20);return renewed(old)});
check("Texas: retired rival can be replaced at the 12-quarter boundary",()=>{const old=retired("TX","R",43);event(20);return renewed(old)});
check("no replacement during cooldown; neither RNG nor old identity changes",()=>{const old=retired(),before=G.sx.r;for(let q=9;q<20;q++)event(q);return G.me.crew.riv.m.id===old&&G.sx.st.length===0&&G.inbox.length===0&&G.sx.r===before&&R===99});
check("active rival is preserved by event and creation",()=>{start("OH","D",42);const r=sxRng(()=>crewRival());r.str=3;event(20);return G.me.crew.riv===r&&crewRival()===r&&G.sx.st.length===0});
check("first rival still emerges on a seeded eligible quarter",()=>{let found=false;for(let seed=1;seed<=20;seed++){start("OH","D",seed);crewS();event(8);if(G.sx.st.length===1){const r=G.me.crew.riv;found=r.m.id===50000&&G.sx.st[0].d.kd==="riv0"&&G.inbox.length===1;if(found)break}}return found});
check("insufficient organization still blocks a replacement",()=>{const old=retired();G.me.oo.org=3;event(20);return G.me.crew.riv.m.id===old&&G.sx.st.length===0});
check("an open crew story prevents duplicate decisions",()=>{const old=retired();G.sx.st.push({id:99,k:"crw",open:1});event(20);return G.me.crew.riv.m.id===old&&G.sx.st.length===1&&G.inbox.length===0});
check("retired career JSON roundtrip gives identical replacement and RNG",()=>{const old=retired("TX","R",43);const snapshot=JSON.stringify({G,R});event(20);const expected=JSON.stringify({G,R});const did=renewed(old);const save=JSON.parse(snapshot);G=save.G;R=save.R;event(20);return did&&renewed(old)&&JSON.stringify({G,R})===expected});
check("replacement cannot produce a second same-quarter introduction",()=>{const old=retired();event(20);if(!renewed(old))return false;const id=G.me.crew.riv.m.id;event(20);return G.me.crew.riv.m.id===id&&G.sx.st.length===1&&G.inbox.length===1});
return results;
`;
function run(sources){return new Function(sources.join("\n")+"\n"+body)()}
module.exports={names,run};
if(require.main===module){const fs=require("fs"),path=require("path");const root=process.argv[2]||"desktop-preview";const results=run(names.map(n=>fs.readFileSync(path.join(root,"src",n+".js"),"utf8")));for(const row of results)console.log(row.pass?"PASS":"FAIL",row.name,row.error||"");if(results.some(row=>!row.pass))process.exitCode=1;}
