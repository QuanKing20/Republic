"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {runtime,ROOT}=require("./lib/desktop-runtime.js");
function controlled(career,calendar){
 const rules=career.slice(career.indexOf("const contestedPrimary="),career.indexOf("function adOutlook("));
 return new Function(`
 let G;const structuredClone=x=>JSON.parse(JSON.stringify(x));
 const mainOpp=C=>C.hop[G.me.p][1],primShares=(C,L,p)=>({[G.me.id]:C.cs[G.me.id].ad+C.cs[G.me.id].gnd+C.cs[G.me.id].fav});
 const shareOf=C=>({sh:C.cs[G.me.id].ad});
 `+calendar+"\n"+rules+`
 const rows=[];
 for(const [home,cal,yr,primary] of [["TX",2,2028,0],["AZ",2,2028,2],["OH",2,2028,1],["VA",2,2027,1],["TX",0,2028,1],["AZ",1,2028,2]])for(const replay of [false,true]){
  G={home,cal,n:{q:(yr-2027)*4-1},me:{id:1,p:"D"},S:{}};
  if(replay)G=JSON.parse(JSON.stringify(G));
  const C={yr,k:"ush",ph:"prim",hop:{D:[G.me,{id:2}]},cs:{1:{ad:0,gnd:0,fav:0},2:{ad:0,gnd:0,fav:0}}};
  const snap=JSON.stringify([G,C]),n=quartersToElection(C),expected=primary+1;
  const o=campaignOutlook(C,X=>{X.cs[1].ad+=8;X.cs[1].gnd+=4;X.cs[1].fav+=2});
  const fin=8*.5**expected+4*.65**expected+2*.85**expected;
  rows.push([home+" primary cal="+cal+" replay="+replay,n===expected&&o?.prim&&o.now===14&&Math.abs(o.fin-fin)<1e-9&&JSON.stringify([G,C])===snap,{n,expected,o,fin}]);
  C.hop.D=[G.me];rows.push([home+" uncontested replay="+replay,quartersToElection(C)===4,quartersToElection(C)]);
  C.ph="gen";C.hop.D.push({id:2});rows.push([home+" general replay="+replay,quartersToElection(C)===4,quartersToElection(C)]);
  C.ph="prim";G.n.q=(yr-2027)*4+primary;rows.push([home+" at primary replay="+replay,quartersToElection(C)===0,quartersToElection(C)]);
 }
 return rows;`)();
}
for(const [name,ok,detail] of controlled(fs.readFileSync(path.join(ROOT,"src","career.js"),"utf8"),fs.readFileSync(path.join(ROOT,"src","calendar.js"),"utf8")))test(name,()=>assert.ok(ok,JSON.stringify(detail)));
for(const [st,pt,sd,primary] of [["TX","R",43,0],["AZ","D",42,2]])test("seeded "+st+" primary calendar and save/reload",()=>{
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;G.en=null",{st,pt,sd,nm:"Calendar QA",start:"citizen",age:45,se:"comp"});
 run("G.n.q=3");
 const saved=run("saveText()");
 const probe=()=>JSON.parse(run('(()=>{const C={yr:2028,ph:"prim",hop:{[G.me.p]:[G.me,{id:-1}]}};const before=JSON.stringify(G),r=R,n=quartersToElection(C);return JSON.stringify({n,primary:priQ(G.home,C.yr),same:before===JSON.stringify(G)&&R===r})})()'));
 const first=probe();assert.deepEqual(first,{n:primary+1,primary,same:true});
 assert.equal(run("loadText(__qaData)",saved),true);assert.deepEqual(probe(),first);
});
