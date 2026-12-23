const {runtime}=require('./long-career-continuity.cjs'),assert=require('node:assert/strict');
const g=runtime(process.argv[2]||"desktop-preview");
let pass=0,fail=0;
function check(label,f){try{f();pass++;}catch(e){fail++;console.log("FAIL",label,e.message.slice(0,100))}}
for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]]){
 g(`render=()=>{};startFresh();newGame(${JSON.stringify({st,pt,sd,nm:"Other Line",start:"office",age:45})});G.intro=0;MN.on=0;
 G.me.aff="I";G.run="pres";G.camp=buildContest("pres",2028);
 G.camp.nom.D=G.camp.hop.D[0];G.camp.nom.R=G.camp.hop.R[0];G.camp.ph="gen";G.cash=200000;
 globalThis.project=id=>shareOf(G.camp,{st:id,dl:G.S[id].lean,poll:1});
 globalThis.adBaseline=project("PA");globalThis.old=saveText();globalThis.rng=R;
 G.camp.sa.PA={D:0,R:0};adBuy("rec",1,"PA")`);
 check(st+" independent column",()=>assert(g("G.camp.sa.PA.I>0&&G.camp.sa.PA.D===0&&G.camp.sa.PA.R===0")));
 check(st+" exact bill",()=>assert(g('G.cash===200000-adAmt(G.camp,1,"PA")&&R===rng')));
 check(st+" no competitor benefit",()=>assert(g("Math.abs(adBaseline.sh-project('PA').sh)<1e-9")));
 check(st+" state lift isolated",()=>assert(g("project('PA').V.I>project('AZ').V.I")));
 check(st+" 100 percent",()=>assert(g("Math.abs(Object.values(project('PA').V).reduce((a,b)=>a+b,0)-1)<1e-9")));
 check(st+" weighted national share",()=>assert(g("Math.abs(presPoll(G.camp).nat-pwNationalShares(G.camp).I*100)<1e-9")));
 check(st+" one projection per design",()=>{
  const counts=g(`(()=>{const old=presPoll;let n=0;presPoll=(...args)=>{n++;return old(...args)};try{return [elDesignA,elDesignB,elDesignC].map(fn=>{n=0;fn();return n}).join(",")}finally{presPoll=old}})()`);
  console.log(st,"presidential runs A,B,C",counts);assert.equal(counts,"1,1,1")
 });
 check(st+" retained across load",()=>assert(g("(()=>{const a=saveText(),v=project('PA').V.I;return loadText(a)&&G.camp.ind===G.me&&project('PA').V.I===v&&R===rng})()")));
 check(st+" advertising decay",()=>assert(g("(()=>{const v=project('PA').V.I;decayStock(G.camp);return project('PA').V.I<v&&G.camp.sa.PA.I>0})()")));
 check(st+" invalid purchase is harmless",()=>assert(g("(()=>{loadText(old);const a=saveText();adBuy('rec',9,'PA');const ok=saveText()===a;loadText(old);return ok})()")));
 check(st+" ordinary party buys",()=>assert(g(`(()=>{const C=G.camp,c=C.nom[${JSON.stringify(pt)}];buyAds(C,c,100,"NV");return C.sa.NV[c.p]>0&&C.sa.NV.I===0})()`)));
}
console.log(pass+"/"+(pass+fail)+" passed");if(fail)process.exitCode=1;
