// Regression: quarterly prison releases must conserve opening inmate stock.
// Run: node candidate-qa/hourly-prison-release-bounds.cjs desktop-preview
"use strict";
function run(read){
 const source=["util.js","data.js","helpers.js","policy.js","economy.js","econ.js","justice.js"].map(read).join("\n");
 return new Function(source+"\n"+(function suite(){
 const results=[],controls=[];const check=(name,fn)=>{try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}};
 const close=(a,b)=>Math.abs(a-b)<1e-7;
 for(const [home,pop,lean,party,seed] of [["OH",11.8,3,"D",42],["TX",30.5,8,"R",43]]){
 const init=extreme=>{R=seed;G={home,off:0,me:{p:party},n:{q:0},S:{},lid:1,news:[]};const s=mk(home+":"+pop+":"+lean),J=jxInit(s);G.S[home]=s;if(extreme){const P=[{t:"sent",cat:"d",m:.4},{t:"prison",beds:-Math.floor(J.cap0*.49)}];const x={};for(const p of P)if(PROV[p.t].val(p,x,s))throw Error("fixture must use legal provisions");enact(s,{p:P},"Sentencing and Capacity Act",0)}return s};
 const step=()=>{const s=G.S[home],J=s.jx,opening=jsum(J.inm),cohort=J.inm.d,oc=J.oc;G.n.q++;pol_pre(s);jxStep(s,G.n);return {opening,cohort,oc,closing:jsum(J.inm),admit:J.adm/4,release:J.rel/4,drug:J.inm.d,order:J.ord,history:J.h.at(-1)[3]}};
 check(home+" ordinary release rate unchanged",()=>{const s=init(false),J=s.jx,expected=JCN.reduce((sum,c)=>sum+J.inm[c]/JK[c].len,0)/4;const t=step();controls.push(JSON.stringify(G));return close(t.release,expected)&&close(t.opening+t.admit-t.release,t.closing)});
 check(home+" first quarter unchanged with lawful reforms",()=>{init(true);const t=step();controls.push(JSON.stringify(G));return t.drug>0&&t.oc===.96&&close(t.opening+t.admit-t.release,t.closing)});
 check(home+" overcrowded short-sentence quarter conserves prison stock",()=>{init(true);step();const t=step();return t.oc>1.4&&!t.order&&close(t.opening+t.admit-t.release,t.closing)});
 check(home+" new drug admissions survive opening cohort release",()=>{init(true);step();const t=step();return t.cohort>0&&t.drug>0&&t.drug<t.cohort});
 check(home+" multi-quarter stock and recorded history remain consistent",()=>{init(true);let pass=true;for(let i=0;i<4;i++){const t=step();if(t.order||!close(t.opening+t.admit-t.release,t.closing)||t.history!==Math.round(t.closing)||t.drug<0)pass=false}return pass});
 check(home+" replay after serialized reload preserves RNG and state",()=>{init(true);step();const saved=JSON.stringify(G),rng=R;step();step();const a=JSON.stringify(G);G=JSON.parse(saved);R=rng;step();step();return a===JSON.stringify(G)&&R===rng});
 }
 return {results,controls};
 }).toString()+"\nreturn suite();")();
}
module.exports=run;
if(require.main===module){const fs=require('node:fs'),path=require('node:path'),root=process.argv[2]||'desktop-preview';const {results}=run(p=>fs.readFileSync(path.join(root,'src',p),'utf8'));for(const r of results)console.log((r.pass?'PASS ':'FAIL ')+r.name+(r.error?' '+r.error:''));console.log(results.filter(r=>r.pass).length+'/'+results.length+' passed');if(results.some(r=>!r.pass))process.exitCode=1;}
