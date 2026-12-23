"use strict";
const assert=require('node:assert/strict');
const {previewLoader}=require("../tools/qa/play/preview-load");
const load=previewLoader(process.argv[2]||"desktop-preview");
let failures=0,passed=0;
for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]]){
 const game=load(),g=s=>game.run(s);
 function check(name,s){try{assert(g(s));passed++}catch(e){console.error("FAIL",st,name,e.message.slice(0,100));failures++}}
 g(`render=()=>{};newGame(${JSON.stringify({st,pt,sd,nm:"Contact QA",start:"office",age:44})});
 G.intro=0;MN.on=0;G.run="seat";G.camp=buildContest("seat",2028);G.camp.fl=1;G.cap=4;
 globalThis.contactIds=CHALL.flatMap(members).filter(m=>!m.P&&m.p==G.me.p&&!endTargets().some(t=>t.t!="Colleague"&&t.id==m.id)).slice(0,4).map(m=>m.id);
 contactIds.forEach((id,i)=>who(id).rel=90-i);
 globalThis.bank=cs(G.camp,G.me);bank.el=contactIds.slice(0,2).concat(endTargets().filter(t=>t.t!="Colleague").map(t=>t.id));G.camp.en={};`);
 check("next colleagues stay visible","contactIds.slice(2).every(id=>endTargets().some(t=>t.id===id))");
 g("bank.el=[];G.camp.en[contactIds[0]]=G.me.id");
 check("ledger already backed","!endTargets().some(t=>t.id===contactIds[0])");
 check("ledger cannot pay twice","globalThis.pre=saveText();askEnd(contactIds[0]);saveText()===pre");
 check("invalid visit preserves schedule and RNG","globalThis.pre=saveText();appear('unknown');saveText()===pre");
 g("G.cap=0;G.camp.en={};bank.el=[];contactIds.forEach((id,i)=>who(id).rel=29-i);CHALL.flatMap(members).forEach(m=>{if(!m.P&&m.rel>29)m.rel=20})");
 check("full schedule blocks paid request",'elEndorseH("A",G.camp).split("<button").filter(b=>b.includes("askEnd(")&&b.includes("askEnd("+contactIds[0]+")")).some(b=>b.includes("disabled"))');
 check("free request succeeds with no slots","who(contactIds[0]).rel=40;askEnd(contactIds[0]);bank.el.includes(contactIds[0])&&G.cap===0");
 check("repeat free request blocked","globalThis.pre=saveText();askEnd(contactIds[0]);saveText()===pre");
 check("paid request uses exactly one slot","G.cap=2;askEnd(contactIds[1]);G.cap===1&&bank.el.includes(contactIds[1])");
}
console.log(passed+"/"+(passed+failures)+" passed");if(failures)process.exitCode=1;
