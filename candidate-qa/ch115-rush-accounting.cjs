"use strict";
// Use actual full runtime from existing calibration setup, including all contest rules.
const fs=require("fs"),path=require("path"),assert=require("node:assert/strict");
const calib=fs.readFileSync(path.join(__dirname,"campaign-depth-calibration.cjs"),"utf8");
const factory=new Function("require","process",calib.slice(0,calib.indexOf("const root="))+"\nreturn runtime;")(require,process);
const run=factory(process.argv[2]||"desktop-preview");
for(const office of ["ush","gov","pres"])for(const pt of ["D","R"])for(const mgr of [false,true]){
 const data=JSON.parse(run("JSON.stringify("+`(()=>{
  render=()=>{};startFresh();newGame({st:"OH",pt:${JSON.stringify(pt)},sd:95,nm:"Avery Reed",start:"office",age:42});
  const C=buildContest(${JSON.stringify(office)},2030);
  C.nom.D=G.me.p==="D"?G.me:C.hop.D.find(c=>!c.P);C.nom.R=G.me.p==="R"?G.me:C.hop.R.find(c=>!c.P);
  C.ph="gen";G.camp=C;G.hq=G.hq||{};G.hq.mgr=${mgr};
  G.cash=90;
  for(const c of [C.nom.D,C.nom.R]){const s=cs(C,c);s.cash=60;s.sp=11;}
  const rng=R,pre=[C.nom.D,C.nom.R].map(c=>({id:c.id,cash:c.P?G.cash:cs(C,c).cash,sp:cs(C,c).sp,ad:cs(C,c).ad}));
  blitz(C);
  const post=[C.nom.D,C.nom.R].map(c=>({id:c.id,cash:c.P?G.cash:cs(C,c).cash,sp:cs(C,c).sp,ad:cs(C,c).ad}));
  return {pre,post,rng:R===rng,rate:RUSH};
 })()`+")"));
 assert.equal(data.rate,1.5);assert.equal(data.rng,true);
 for(let i=0;i<2;i++){assert.equal(data.post[i].cash,0);assert.ok(Math.abs(data.post[i].sp-data.pre[i].sp-data.pre[i].cash)<1e-7,JSON.stringify({office,pt,mgr,...data}));assert.ok(data.post[i].ad>data.pre[i].ad)}
 console.log("PASS rush rate, cash/spending conservation, ad impact, RNG",office,pt,mgr);
}
