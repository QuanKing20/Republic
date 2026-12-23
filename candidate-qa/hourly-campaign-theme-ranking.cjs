"use strict";
// Regression: record ads must emphasize the most frequently delivered issue.
// Run: node candidate-qa/hourly-campaign-theme-ranking.cjs desktop-preview
// Controlled seeded legislative career snapshots; actual theme, contest stocks,
// ad pricing, purchase and RNG, with only rendering stubbed.
function run(read){
 const s=["util.js","contest.js","career.js"].map(read).join("\n");
 return new Function(s+"\nfunction render(){}\n"+(function suite(){
 const results=[];const check=(name,f)=>{try{const v=f();if(!v)throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 const close=(a,b)=>Math.abs(a-b)<1e-9;
 for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
  function init(issues,eff={},com=0){R=seed;const me={id:0,P:1,p:party,nid:30,yrs:3,acc:issues.map(iss=>({iss})),eff};G={home,off:0,n:{q:8},me,cash:100,run:"seat",hq:{mgr:0,pol:0,fld:0,com}};const C=G.camp={k:"seat",ch:"SH",st:home,ph:"gen",seat:me,nom:{[party]:me},cs:{},sa:{}};cs(C,me);return C}
  const purchase=(C)=>{const s=cs(C,G.me),fav=s.fav,ad=s.ad,cash=G.cash,spent=s.sp,r=R;const a=adAmt(C,0,"nat"),u=a/UNT("seat",home);adBuy("rec",0,"nat");return {gain:s.fav-fav,ad:s.ad-ad,paid:cash-G.cash,spent:s.sp-spent,a,u,r,msg}};
  check(home+" majority issue wins regardless of first insertion",()=>{init([["edu"],["edu"],["edu"],["tax"]]);const a=theme();init([["tax"],["edu"],["edu"],["edu"]]);const b=theme();return a.k==="edu"&&b.k==="edu"&&a.cred===1.35&&b.cred===1.35});
  check(home+" equal issue counts tie lexically",()=>{init([["tax","edu"]]);const a=theme();init([["edu","tax"]]);return a.k==="edu"&&theme().k==="edu"});
  check(home+" real record ad earns strongest issue credibility",()=>{const C=init([["edu"],["edu"],["edu"],["tax"]],{},1);const z=purchase(C);return close(z.gain,4*z.u*1.35*1.25)&&close(z.ad,z.u)&&z.paid===z.a&&z.spent===z.a&&z.r===R&&z.msg.includes("schools laws")});
  check(home+" single-law purchase and cost unchanged",()=>{const C=init([["tax"]]);const z=purchase(C);return close(z.gain,4*z.u*1.1)&&z.paid===z.a&&z.r===R&&theme().k==="tax"});
  check(home+" effort-only and empty record preserved",()=>{init([],{tax:1,edu:3});const a=theme();init([]);const b=theme();return a.k==="edu"&&a.kind==="tried"&&a.cred===.5&&b.k===null&&b.kind==="none"&&b.cred===.3});
  check(home+" serialized campaign replay, no RNG drift",()=>{init([["edu"],["edu"],["edu"],["tax"]]);const saved=JSON.stringify(G),r=R;purchase(G.camp);const a=JSON.stringify(G),m=msg;G=JSON.parse(saved);G.camp.seat=G.me;G.camp.nom[party]=G.me;R=r;purchase(G.camp);return a===JSON.stringify(G)&&m===msg&&R===r});
 }
 return results;
}).toString()+"\nreturn suite();")();
}
module.exports=run;
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";
 const results=run(p=>fs.readFileSync(path.join(root,"src",p),"utf8"));
 for(const r of results)console.log((r.pass?"PASS ":"FAIL ")+r.name+(r.error?" "+r.error:""));
 console.log(results.filter(r=>r.pass).length+"/"+results.length+" passed");
 if(results.some(r=>!r.pass))process.exitCode=1;
}
