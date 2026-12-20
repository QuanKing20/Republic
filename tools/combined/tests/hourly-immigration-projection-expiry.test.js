"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
// The actual eight-quarter projection, parser and law scheduler are loaded.
// Isolate only the economy step: record its immigration/tariff inputs rather
// than relying on unrelated cohort behavior to detect a wrong policy target.
const load=n=>fs.readFileSync(path.join(__dirname,"..","src",n+".js"),"utf8");
const fixture=`
const Dleg=()=>"";const EL={m:1};const NATD=()=>({tf:0,im:0});
function stepS(s,n){(s.trace??=[]).push({im:n.im,tf:n.tf});}
`;
const run=new Function("P","dl","seed","roundTrip",load("util")+"\n"+fixture+"\n"+load("policy")+"\n"+load("parser")+"\n"+load("politics")+`
const s={id:"OH",u:4,h:5,w:50,pop:10,laws:[]};
G={n:{q:8},home:"OH",S:{OH:s},F:{imm:0,tar:0}};R=seed;
if(roundTrip){G=JSON.parse(JSON.stringify(G));P=JSON.parse(JSON.stringify(P));}
const home=G.S.OH,before=JSON.stringify({G,P,R}),r=proj(home,P,dl,"Temporary proposal",true);
const unchanged=before===JSON.stringify({G,P,R});
const L=mkLaw(1,"Actual law",P,G.n.q,dl);L.fed=1;L.items.forEach(it=>it.fed=1);home.laws.push(L);
const expected=[];let im=0,tf=0;
for(let i=0;i<8;i++){
  sched(home,G.n.q+i);
  im+=.3*(G.F.imm-im);tf+=.35*(G.F.tar-tf);
  expected.push({im,tf});
}
return {actual:r.B.trace,expected,baseline:r.A.trace,unchanged,R,
  states:r.B.laws[0].items.map(it=>({start:it.start,end:it.end,st:it.st})),
  parsed:takeExp("raise legal immigration by 20 percent for 2 quarters")};
`);
function check(P,dl=0,seed=101,roundTrip=false){
 const r=run(P,dl,seed,roundTrip);
 assert.equal(r.actual.length,8);assert.equal(r.expected.length,8);
 for(let i=0;i<8;i++)for(const k of ["im","tf"])assert.ok(Math.abs(r.actual[i][k]-r.expected[i][k])<1e-10,k+" quarter "+i+": "+r.actual[i][k]+" != "+r.expected[i][k]);
 assert.ok(r.baseline.every(n=>n.im===0&&n.tf===0));
 assert.equal(r.unchanged,true);assert.equal(r.R,seed);
 return r;
}
test("temporary immigration target decays after duration ends",()=>{const r=check([{t:"immig",d:20,len:2}]);assert.ok(r.actual[2].im<r.actual[1].im);});
test("absolute expiry is relative to proposal quarter",()=>check([{t:"immig",d:-30,until:3}]));
test("bill default delay plus duration",()=>check([{t:"immig",d:25,len:2}],2));
test("explicit provision delay overrides bill delay",()=>check([{t:"immig",d:30,dl:1,len:2}],4));
test("independent temporary increases and reductions",()=>check([{t:"immig",d:20,len:2},{t:"immig",d:-10,dl:1,until:5}]));
test("permanent immigration stays active",()=>check([{t:"immig",d:20}]));
test("tariff expiry unaffected in combined proposal",()=>check([{t:"tariff",d:5,len:2},{t:"immig",d:20}]));
test("parser expiry and seeded JSON replay",()=>{
 const P=[{t:"immig",d:20,len:2},{t:"tariff",d:4,dl:2,until:6}];
 for(const seed of [11,29,113,20261220]){
   const a=check(P,0,seed),b=check(P,0,seed,true);
   assert.equal(JSON.stringify(a),JSON.stringify(b));assert.equal(a.parsed.len,2);
 }
});
