"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
function simulate(cash){
 const G={off:0,home:"FL",cash,me:{nm:"Test",aff:"I",nid:20},hq:{mgr:1},n:{q:5},camp:{k:"seat",yr:2028,fl:0,ph:"prim",hist:[],log:[],cs:{},sa:{}}};
 const events=[],ctx=vm.createContext({G,HQN:{mgr:["Manager","",6]},FS:{seat:1},msg:"",cl:x=>x,fame:()=>20,Y0:()=>2028,NEXTY:()=>2028,kindFor:()=>"seat",pch:()=>"SH",balOf:()=>({fee:1.782,sig:0}),balText:()=>"Fee",kn:()=>"House",balMon:String,post:()=>events.push("notice"),news:()=>{},shareOf:()=>({P:[],sh:50}),pollOf:()=>({sh:50}),recordPrimary:()=>events.push("primary"),aiAct:()=>events.push("ai"),recordEvents:()=>events.push("events")});
 for(const name of ["career","candidacy"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../src",name+".js"),"utf8"),ctx);
 const campaign=G.camp;
 vm.runInContext("fame=()=>20;kindFor=()=>'seat';primResolve=()=>recordPrimary();campEvents=()=>recordEvents();campTick()",ctx);
 return {G,events,campaign};
}
test("missing the filing deadline stops primary, polling, events and staff charges",()=>{
 const {G,events,campaign}=simulate(1);
 assert.equal(G.camp,null);assert.equal(G.me.nr.missed,1);assert.equal(campaign.dead,1);
 assert.deepEqual(events,["notice"]);assert.equal(campaign.hist.length,0);assert.equal(G.cash,1);assert.equal(G.hq.mgr,1);
});
test("a funded independent still files and pays fee and payroll once",()=>{
 const {G,events,campaign}=simulate(20);
 assert.equal(campaign.fl,1);assert.equal(campaign.hist.length,1);assert.equal(G.cash,20-1.782-6);
 assert.deepEqual(events,["primary","ai","events"]);
});
