"use strict";
// Controlled, same-race comparisons. Kept separate from the natural career matrix.
const {test}=require("node:test"),assert=require("node:assert/strict");
process.env.FEDERALIS_ENGINE ||= require("path").resolve("desktop-preview");
const game=require("./senate.cjs").load();
function audit(){
 const rows=[];
 for(const st of Object.keys(G.S)){
  for(const pt of ["D","R"]){
   startFresh();
   newGame({st,pt,sd:71201,nm:"Jordan Ellis",age:42,ix:pt==="D"?-32:32,start:"office",se:"comp",bg:"teacher",pri:["edu","hlt"]});
   G.intro=0; G.run="uss"; G.cash=5000;
   const C=G.camp=buildContest("uss",2028),other=pt==="D"?"R":"D";
   C.nom[pt]=G.me;C.nom[other]=C.hop[other][0];C.ph="gen";C.ind=null;
   const me=cs(C,G.me),r=cs(C,C.nom[other]);
   const share=()=>100*shareOf(C,{poll:1}).V[pt];
   const before=share(),seed=R,initial=JSON.stringify(C);
   const o=fieldOutlook(C,0);
   if(!o||seed!==R||initial!==JSON.stringify(C))throw Error("forecast changed state "+st);
   fieldBuy(0);
   const field=share();
   if(Math.abs(field-before-o.now)>1e-7)throw Error("field quote drift "+st+" "+[before,field,o.now]);
   const ad=adOutlook(C,"rec",0);
   adBuy("rec",0);
   const aired=share();
   if(Math.abs(aired-field-ad.now)>1e-7)throw Error("ad quote drift "+st);
   const initialContact=me.contacts||0;
   campaignContact(me,1);
   const earned=share();
   campaignContact(me,10);
   const max=share();
   campaignContact(me,10);
   if(max!==share()||me.contacts!==5||!(earned>aired&&max>=earned))throw Error("contact cap "+st);
   const dl=C.dl,blue=cs(C,C.nom.D),red=cs(C,C.nom.R);
   const offset=senateCoalition(dl,blue,red);
   if(Math.abs(offset+senateCoalition(-dl,red,blue))>1e-10||offset*dl>0||Math.abs(offset)>Math.min(8,.2*Math.abs(dl))+1e-9)throw Error("lean bound "+st);
   rows.push({st,pt,dl,initialContact,field:field-before,ad:aired-field,contact:earned-aired,offset});
  }
 }
 return rows;
}
test("Senate outreach, diminishing reach, forecasts, crossover symmetry and lean limits across all states",()=>{
 game.run('newGame({st:"OH",pt:"D",sd:13,nm:"Jordan Ellis",age:42,ix:-32,start:"office",se:"comp",bg:"teacher",pri:["edu","hlt"]})');
 const rows=game.run("("+audit.toString()+")()");
 assert.equal(rows.length,100);
 for(const k of ["field","ad","contact"]){
  const v=rows.map(r=>r[k]);
  console.log(k,{positive:v.filter(x=>x>0).length,min:Math.min(...v),mean:v.reduce((a,b)=>a+b)/v.length,max:Math.max(...v)});
 }
});
