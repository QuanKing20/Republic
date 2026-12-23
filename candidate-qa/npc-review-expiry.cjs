"use strict";
// Controlled actual engine law scheduling and governor review; no fabricated repeal function.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(process.argv[2]||"desktop-preview");
const sources=["util","data","helpers","economy","policy","congress","courts","politics","art","beliefs","world","almanac"].map(n=>fs.readFileSync(path.join(root,"src",n+".js"),"utf8")).join("\n");
const body=`
const dec=m=>m, sn=id=>id;
const results=[];
function eq(a,b){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))}
function check(n,f){try{f();results.push([n,true])}catch(e){results.push([n,false,String(e)])}}
function fixture(home,party,seed,type){
 R=seed;IX=null;const st=home==="OH"?"TX":"OH",other="CA";
 const make=(id,lean)=>({id,ec:true,lean,tx:{inc:4},laws:[],u:4,pov:10,h:100});
 const s=make(st,party==="R"?-10:10);
 G={home,off:0,n:{q:12},pid:1000,lid:1,S:{[home]:make(home,0),[st]:s,[other]:make(other,0)},pool:{},leg:[],sen:[],USH:[],USS:[],sx:{gv:{}}};
 const m=nmem(s.lean,party);m.ap=50;
 // Choose a reproducible pro-repeal draw so nonactive state is exercised.
 while(hn(m.id,41)>=.03)m.id++;
 G.pool[m.id]=m;G.sx.gv[st]=m.id; const sp=nmem(s.lean,party),mn=nmem(s.lean,party==="D"?"R":"D");sp.id=m.id+1;mn.id=m.id+2;G.pool[sp.id]=sp;G.pool[mn.id]=mn;alInit().lg[st]={p:party,m:.3,q:12,sp:sp.id,mn:mn.id};
 gbRec();
 const law=enact(s,{t:"Temporary taxpayer relief",p:[{t:"tax",k:"inc",d:-.5,...(type==="expired"?{len:2}:{})}]}, "Temporary taxpayer relief",12);
 const entry={q:12,a:"tax",st:"active",r:"signed",lid:law.id,gv:m.id,t:law.t,par:party};alNote(st,entry);
 if(type==="repealed")repealLaw(s,law.id);
 if(type==="missing")s.laws=[];
 G.n.q=18;sched(s,18);s.u=6;s.pov=13;s.h=110;
 return {s,m,law,entry,st};
}
for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
 for(const type of ["expired","repealed","missing","active"]){
  check(home+" "+type+" retrospective review cannot invent a repeal",()=>{
   const {s,m,law,entry}=fixture(home,party,seed,type);
   alReview();eq(entry.vd,-1);eq(entry.rv,1);eq(m.ap,47);
   const active=type==="active";
   eq(law.st,active?"repealed":type==="missing"?"active":type);
   eq(entry.st,active?"repealed":"active");eq(entry.rr,active?"regret":undefined);
   eq(G.al.ev.filter(e=>e.t.includes("signs its repeal")).length,active?1:0);
   if(type!=="missing")eq(s.tx.inc,4);
   const before=JSON.stringify(G),rng=R;alReview();eq(JSON.stringify(G),before);eq(R,rng);
  })
 }
}
return results;
`;
const results=new Function(sources+"\n"+body)();
for(const [name,ok,error] of results)console.log((ok?"PASS ":"FAIL ")+name+(error?": "+error:""));
console.log(results.filter(x=>x[1]).length+"/"+results.length+" passed");if(results.some(x=>!x[1]))process.exitCode=1;
