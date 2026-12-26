"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {runtime,ROOT}=require("./lib/desktop-runtime.js");
// Run the actual nomination implementation with a controlled chamber and governor.
// Candidate generation, selection and branching come from courts.js; adapters isolate other systems.
function controlled(source){
 const rules=source.slice(source.indexOf("const lgMed="),source.indexOf("const ph=x=>"));
 return new Function(`
 let G,executive,roster,calls,chosen,posted,home,mode,lv;
 const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),chief=()=>executive,confirmationCh=()=> "SS",members=()=>roster;
 const ctSel=()=>({m:mode}),ctConfirms=()=>mode==="ap",ctSeat=(n,m)=>{chosen=m.id},projOf=()=>{},news=()=>{},post=()=>{posted++};
 const rnd=()=>{calls++;return .5},gs=()=>{calls++;return 0},pick=a=>{calls++;return a[0]},xcand=()=>({id:G.next++});
 const cfV=()=>({ok:true,y:30,n:10}),CTN=()=> "Court",ph=()=> "judge",METH={text:"text"},ageOf=()=>55;
 const upN=()=> "Senate",ctSelText=()=>"",mixTxt=()=>"",benchMix=()=>({}),benchLean=()=>"",GNAME=()=> "";
 `+rules+`
 const result=[];
 for(const [state,method,level] of [["VA","lg","S"],["SC","lg","S"],["CA","mr","S"],["OH","pe","S"],["CT","ap","S"],["VA","lg","F"]])
 for(const sign of [-1,1])for(const alignment of [-1,1])for(const replay of [false,true]){
  home=state;mode=method;lv=level;calls=0;chosen=null;posted=0;
  executive={id:3,p:sign===1?"R":"D",ideo:sign*.8,P:0};
  roster=[{p:"D",ideo:alignment*sign*.9},{p:"R",ideo:alignment*sign*.9},{p:"R",ideo:alignment*sign*.9}];
  G={home,next:10,n:{q:4},ex:{nid:1,nom:[]},ld:{SS:{maj:"R"}}};
  if(replay){G=JSON.parse(JSON.stringify(G));executive=JSON.parse(JSON.stringify(executive));roster=JSON.parse(JSON.stringify(roster))}
  ctNom(lv,{i:0,q:3,f:0});
  const n=G.ex.nom[0],target=lv==="S"&&mode==="lg"?lgMed("SS"):executive.ideo;
  const expected=n.cands.slice().sort((a,b)=>Math.abs(a.ph-target)-Math.abs(b.ph-target))[0].id;
  result.push([state+" "+lv+" "+sign+" "+alignment+" reload="+replay,chosen===expected&&n.st==="done"&&posted===0,{chosen,expected,calls,ids:n.cands.map(c=>c.id),ph:n.cands.map(c=>c.ph)}]);
 }
 return result;`)();
}
const source=fs.readFileSync(path.join(ROOT,"src","courts.js"),"utf8");
for(const [name,ok,detail] of controlled(source))test(name,()=>assert.ok(ok,JSON.stringify(detail)));
for(const [st,pt,sd] of [["VA","D",11],["SC","R",12]])test("seeded "+st+" legislative justice selection survives save/reload",()=>{
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;G.en=null",{st,pt,sd,nm:"Court QA",start:"citizen",age:45,se:"comp"});
 run("chief('S').ideo=-.8;for(const m of members(confirmationCh('S')))m.ideo=.9;G.ct.sc.S[0]=null;G.ct.vac=[{lv:'S',i:0,q:G.n.q,f:0}];G.ex.nom=[]");
 const saved=run("saveText()");
 const probe=()=>JSON.parse(run(`(()=>{const v=G.ct.vac[0],med=lgMed(confirmationCh("S"));ctNom("S",v);const n=G.ex.nom.at(-1),best=n.cands.slice().sort((a,b)=>Math.abs(a.ph-med)-Math.abs(b.ph-med))[0];return JSON.stringify({chosen:G.ct.sc.S[0],expected:best.id,by:who(G.ct.sc.S[0]).apt.by,r:R,cands:n.cands.map(c=>[c.id,c.ph]),pending:n.st})})()`));
 const first=probe();assert.equal(first.chosen,first.expected);assert.equal(first.by,"the legislature");assert.equal(first.pending,"done");
 assert.equal(run("loadText(__qaData)",saved),true);assert.deepEqual(probe(),first);
});
