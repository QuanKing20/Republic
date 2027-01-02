"use strict";
process.env.FEDERALIS_ENGINE ||= require("path").resolve("desktop-preview");
const g=require("./senate.cjs").load();
function check(){
 function same(a,b){if(!Number.isFinite(a)||Math.abs(a-b)>1e-9)throw Error([a,b].join(" vs "))}
 startFresh();newGame({st:"OH",pt:"D",sd:71201,nm:"Jordan Ellis",age:42,ix:-32,start:"office",se:"comp",bg:"teacher",pri:["edu","hlt"]});
 const C=G.camp=buildContest("pres",2028);C.nom.D=G.me;C.nom.R=C.hop.R[0];C.ph="gen";G.run="pres";
 for(const m of [G.me,C.nom.R,...C.hop.D])cs(C,m);
 const states=Object.keys(G.S),third=C.hop.D.find(m=>m!==G.me);
 const seed=R;
 for(const st of states){
  const dl=G.S[st].lean,o={st,dl};
  same(electorate(50+dl/2,dl,-.3,.3).sh,50+dl/2);
  for(let s=-30;s<=30;s++){
   const f=electorate(50+dl/2+s,dl,-.2,.5);
   same(f.sh+electorate(50-dl/2-s,-dl,-.5,.2).sh,100);
   if(f.sh>=electorate(51+dl/2+s,dl,-.2,.5).sh)throw Error("nonmonotonic");
  }
  for(const m of [null,third]){
   C.ind=m;const {V:v,flow:f}=shareOf(C,o);
   same(v.D+v.R+v.I,1);same(f.blue+f.red+f.free,1);
   if(Math.min(v.D,v.R,v.I)<0)throw Error("negative");
  }
  C.ind=null;
 }
 const at=st=>shareOf(C,{st,dl:G.S[st].lean,poll:1}).sh;
 const oh=at("OH"),pa=at("PA");C.sa.OH={D:0,R:0,backD:1};
 const low=at("OH");same(at("PA"),pa);decayStock(C);
 if(!(low<at("OH")&&at("OH")<oh))throw Error("decay");
 same(R,seed);const res=resolve(C);
 same(Object.keys(res.st).length,51);
 for(const st of states)same(res.st[st].flow.sh,res.st[st].sh);
 return {states:states.length,mirrorAndMonotonicity:states.length*61,thirdParty:states.length,ev:res.ev,localBacklash:[oh,low,at("OH")]};
}
console.log(g.run("("+check.toString()+")()"));
