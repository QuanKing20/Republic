"use strict";
const assert=require("node:assert/strict"),{runtime}=require("./long-career-continuity.cjs");
const g=runtime(process.argv[2]||"desktop-preview");let passed=0,failed=0;
function check(label,fn){try{fn();passed++;console.log("PASS "+label)}catch(e){failed++;console.log("FAIL "+label+" — "+e.message)}}
g('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:43,nm:"Refiling QA",start:"office"});G.intro=0;MN.on=0;const rs=G.S[G.home]');
for(const [name,field,k,initial,target,f] of [["wage cut","mw",null,17.25,7.25,.5],["wage rise","mw",null,10,25,.5],["income tax cut","tax","inc",12,2,.75],["income tax raise","tax","inc",5,10,.5]]){
 check(name+" amended absolute target matches reduced delta",()=>{
  const p={t:field,d:target-initial,lvl:target,...(k?{k}:{})};const out=JSON.parse(g('JSON.stringify(narrower(['+JSON.stringify(p)+'],'+f+')[0])'));
  assert.ok(Math.abs(out.lvl-(initial+out.d))<1e-8,JSON.stringify(out));assert.ok(Math.abs(out.d)<Math.abs(p.d));
 });
 check(name+" enacted narrower bill applies advertised target",()=>{
  const p={t:field,d:target-initial,lvl:target,...(k?{k}:{})};const result=JSON.parse(g('(()=>{const p='+JSON.stringify(p)+',q=narrower([p],'+f+')[0];rs.laws=[];'+(k?'rs.tx.inc':'rs.mw')+'='+initial+';enact(rs,{t:"Narrowed bill",p:[q]},"Narrowed bill",G.n.q);return JSON.stringify({delta:q.d,level:'+ (k?'rs.tx.inc':'rs.mw')+'})})()'));assert.ok(Math.abs(result.level-(initial+result.delta))<1e-8,JSON.stringify(result));
 });
}
check("unchanged repeat remains byte-identical",()=>{const p={t:"mw",d:-10,lvl:7.25,o:1};assert.deepEqual(JSON.parse(g("JSON.stringify(narrower(["+JSON.stringify(p)+"],1)[0])")),p)});
check("relative provision preserves prior rounding",()=>{assert.deepEqual(JSON.parse(g('JSON.stringify(narrower([{t:"sp",k:"edu",d:41.4},{t:"tax",k:"inc",d:-.75}],.5))')),[{t:"sp",k:"edu",d:21},{t:"tax",k:"inc",d:-.38}])});
check("NPC wide-defeat memory produces an actually narrower absolute refiling",()=>{
 const receipt=JSON.parse(g(`(()=>{
  G.bills=[];rs.laws=[];rs.mw=17.25;G.n.q=0;
  const eligible=members("SH").filter(m=>m.id&&!m.P).flatMap(m=>Array.from({length:17},(_,i)=>[m,i+8])).find(([m,q])=>hn(m.id,q+17)<(.015+.05*((m.loy||.5)+(m.amb||.5))/2)*.6);
  if(!eligible)throw Error("no eligible sponsor");const [m,q]=eligible;
  const original=mkB("Wage Uniformity Act",[{t:"mw",d:-10,lvl:7.25}],m,rs);fileBill(original,"SH");kill(original,"SH","Yeas 30, Nays 70");if(m.try?.c?.k!=="wide")throw Error("missing failure memory");G.bills=[];G.n.q=q;
  const found=refiles().find(b=>b.sp.id===m.id);if(!found)throw Error("no refiling");
  return JSON.stringify({level:found.p[0].lvl,delta:found.p[0].d,trial:found.rn,st:found.st});
 })()`));
 assert.deepEqual(receipt,{level:12.25,delta:-5,trial:1,st:"committee"});
});
console.log(passed+"/"+(passed+failed));if(failed)process.exitCode=1;
