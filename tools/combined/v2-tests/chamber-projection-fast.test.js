"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),test=require("node:test"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),base=fs.readFileSync(path.join(__dirname,"fixtures/chamber-hemi-reference.txt"),"utf8"),actual=fs.readFileSync(path.join(root,"src/art.js"),"utf8");
const body=actual.slice(actual.indexOf("function hemi(ch,o={}){"),actual.indexOf("// ---- Map label ink"));
const make=(source,roster,{pro=0}={})=>{
 const stats={clones:0,votes:0},ctx={Math,CHN:{SH:"State House",USS:"Senate",USH:"House"},members:()=>roster,cl:(x,a,b)=>Math.max(a,Math.min(b,x)),PRO:pro,
  bv:(bill,P)=>{stats.clones++;return {...bill,p:P,calc:P.reduce((a,x)=>a+x.d,0)}},
  V:(m,b)=>{stats.votes++;return m.ideo+b.calc+m.rel*.01},
  FNAME:m=>m||"Independent",esc:s=>String(s).replace(/[&<>"]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[x])
 };
 return {draw:vm.runInNewContext("("+source.trim()+")",ctx),stats};
};
const roster=n=>Array.from({length:n},(_,i)=>({id:i,ideo:(i%67-33)/33,rel:(i%39)-19,p:i%2?"D":"R",fac:i%3?"Reform":"Moderate",st:i%3?"OH":"CA",nm:"Member & "+i,P:i===0?1:0}));
const bill={id:8,ver:{SH:[{d:.02}],USS:[{d:-.2}]},p:[{d:.15}]};
test("exact historical SVG including every seat, labels, selection, keyboard and vote colors",()=>{
 for(const n of [0,1,2,10,100,435])for(const ch of ["SH","USS","USH"])for(const opts of [{mode:"party"},{mode:"trust"},{bill}]){
  const a=make(base,roster(n)),b=make(body,roster(n));
  assert.equal(b.draw(ch,opts),a.draw(ch,opts),n+" "+ch);
  assert.equal(a.stats.clones,opts.bill?n:0);
  assert.equal(b.stats.clones,opts.bill&&n?1:0);
  assert.equal(a.stats.votes,opts.bill?n:0);
  assert.equal(b.stats.votes,a.stats.votes);
 }
});
test("a new draw rebuilds the current bill version, member values and selection without persistent cache",()=>{
 const bill={id:1,ver:{SH:[{d:.1}]},p:[{d:.2}]}, M=roster(20),a=make(base,M),b=make(body,M);
 const x=b.draw("SH",{bill});assert.equal(x,a.draw("SH",{bill}));
 bill.ver.SH[0].d=-2;M[2].rel=50;M[3].ideo=.9;
 const y=b.draw("SH",{bill});assert.equal(y,a.draw("SH",{bill}));assert.notEqual(x,y);
 assert.equal(b.stats.clones,2);assert.equal(a.stats.clones,40);
});
