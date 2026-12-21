"use strict";
// Actual contest engine with controlled, seeded career fixtures.
// node candidate-qa/hourly-three-way-strategy.cjs desktop-preview
function suite(src){
 return new Function(["util","politics","contest"].map(k=>src[k]).join("\n")+"\n"+String.raw`
 const h0=()=>G.S[G.home],Y0=()=>2032,appr=()=>50,pollEx=()=>[],wrTerms=()=>[],mdVuln=()=>0,primScore=()=>0;
 const assert=(x,m)=>{if(!x)throw Error(m)};
 function setup(seed,home,party,lean,ind=true,ip="D",phase="gen"){
  R=seed;
  const D={id:1,p:"D",nm:"Democrat",ideo:-.3,amb:.6},Q={id:2,p:"R",nm:"Republican",ideo:.3,amb:.6},I={id:3,p:ip,aff:"I",nm:"Independent",ideo:0,amb:.6};
  const me=party==="D"?D:Q;me.P=1;me.acc=[];me.nid=70;
  const S={OH:{pop:12,lean},TX:{pop:30,lean},CA:{pop:40,lean}};
  for(const s of Object.values(S))Object.assign(s,{mood:0,h:5,pov:11,u:4.5});
  const C={k:"gov",st:home,dl:lean,yr:2032,ph:phase,nom:{D,R:Q},hop:{D:[D],R:[Q]},ind:ind?I:null,cs:{},sa:{},rev:0,hid:{sd:seed},iss:[],seat:null};
  for(const c of [D,Q,I])C.cs[c.id]={nid:c===I?97:70+rnd()*5,fav:c===I?10:-20,gnd:c===I?90:35,ad:c===I?70:0,pr:{u:0,s:0,r:0},end:0,deb:0,cash:100,sp:0,st:"air"};
  G={home,S,me,camp:C,off:0,yrs:8,n:{q:20,u:4.5,mood:0,pp:"R"},gov:{p:"R"},grp:{},hq:{}};return C
 }
 function strategy(seed,home,party,lean,ind,ip){
  const C=setup(seed,home,party,lean,ind,ip),p=shareOf(C,{poll:1}),a=[C.nom.D,C.nom.R,C.ind].filter(c=>c&&!c.P);
  const details=a.map(c=>{const k=c===C.ind?"I":c.p,s=C.cs[c.id],actual=100*p.V[k],old=c.p==="D"?p.sh:100-p.sh;
   return {k,actual,old,expect:aiStyle(ind?actual:old,s.cash,s.gnd,s.st),oldStyle:aiStyle(old,s.cash,s.gnd,s.st),id:c.id}});
  const rng=R;aiAct(C,0);
  for(const d of details){d.got=C.cs[d.id].st;assert(d.got===d.expect,JSON.stringify(d))}
  assert(R!==rng,"actual quarterly strategy path did not run");return details
 }
 function replay(){
  let C=setup(43,"TX","R",35,true,"D");const saved=JSON.stringify({G,R});aiAct(C,.2);const after=JSON.stringify({G,R});
  const x=JSON.parse(saved);G=x.G;R=x.R;C=G.camp;C.nom.R=G.me;C.hop.R=[G.me];C.hop.D=[C.nom.D];
  aiAct(C,.2);assert(JSON.stringify({G,R})===after,"serialized replay diverged");return C.cs
 }
 const tests=[
 ["Ohio three-way Democratic NPC",()=>strategy(42,"OH","R",35,true,"R")],
 ["Texas three-way Republican NPC",()=>strategy(43,"TX","D",-35,true,"D")],
 ["Independent with Democratic caucus",()=>strategy(42,"OH","R",70,true,"D")],
 ["Independent with Republican caucus",()=>strategy(43,"TX","D",-70,true,"R")],
 ["Two-party Ohio unchanged",()=>strategy(42,"OH","R",35,false,"D")],
 ["Two-party Texas unchanged",()=>strategy(43,"TX","D",-35,false,"R")],
 ["Primary strategy unchanged",()=>{const C=setup(42,"OH","R",35,true,"D","prim");aiAct(C,0);assert(C.cs[1].st==="air","primary strategy changed")}],
 ["Actual spending and serialized seeded replay",replay]
 ];
 return tests.map(([name,f])=>{try{return {name,pass:true,detail:f()}}catch(e){return {name,pass:false,error:String(e)}}});
 `)();
}
if(typeof module!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";
 const src=Object.fromEntries(["util","politics","contest"].map(k=>[k,fs.readFileSync(path.join(root,"src",k+".js"),"utf8")]));
 const results=suite(src);console.log(JSON.stringify(results,null,2));if(results.some(x=>!x.pass))process.exitCode=1;
}
