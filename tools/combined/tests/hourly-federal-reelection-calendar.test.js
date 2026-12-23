"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path");
const modules=["util","calendar","congress","campaign","candidacy","career"];
const source=modules.map(p=>fs.readFileSync(path.join(__dirname,"../src",p+".js"),"utf8")).join("\n");
// Exercise actual calendar, chamber, candidacy and declaration modules. Only presentation
// and the age display are substituted; the fixture is an existing representative's career.
const runtime=new Function(source+`
function sn(s){return s}
function render(){}
function ageOf(m){return m.age0||45}
return {fixture(st,q,off=4,cal=2,seed=1){
 R=seed;G={home:st,off,cal,n:{q},me:{id:0,P:1,p:"D",age0:42},cash:20,yrs:3,
 leg:[],sen:[],USH:[],USS:[],run:"none",cst:{},camp:null};
 const L=members(pch());L.push(G.me);if(off===5)G.me.cls=clsOf(2028);
 return NEXTY();
 },avail,declare:setRun,next:NEXTY,cls:clsOf,stage(){
 const year=NEXTY();G.cst[year+"seat"]={k:"seat",yr:year,ph:"prim"};
 },state(){return JSON.stringify({G,R})},restore(s){const x=JSON.parse(s);G=x.G;R=x.R}};
`)();
test("own US House seat rejects odd-year races in all five odd-election states",()=>{
 for(const st of ["KY","LA","MS","NJ","VA"]){
  runtime.fixture(st,0);
  for(let y=2027;y<=2040;y++)assert.equal(runtime.avail("seat",y).ok,Number(y%2===0),st+" "+y);
 }
});
test("actual NEXTY in Virginia and New Jersey does not offer federal reelection",()=>{
 for(const st of ["VA","NJ"]){assert.equal(runtime.fixture(st,0),2027);
  assert.equal(runtime.avail("seat",runtime.next()).ok,0);}
});
test("actual declaration refuses off-cycle saved race without changing game or RNG",()=>{
 runtime.fixture("VA",0);runtime.stage();const before=runtime.state();
 const reason=runtime.declare("seat");assert.match(reason,/odd-numbered year/);
 assert.equal(runtime.state(),before);
});
test("valid even-year House reelection remains available and declaration resumes",()=>{
 assert.equal(runtime.fixture("VA",4),2028);runtime.stage();
 assert.equal(runtime.avail("seat",2028).ok,1);assert.equal(runtime.declare("seat"),"");
 const state=JSON.parse(runtime.state());assert.equal(state.G.run,"seat");assert.equal(state.G.camp.yr,2028);
});
test("odd-year state House re-election stays available in Virginia",()=>{
 runtime.fixture("VA",0,0);assert.equal(runtime.avail("seat",2027).ok,1);
 assert.equal(runtime.avail("seat",2028).ok,0);
});
test("Senate class and federal challenger checks remain unchanged",()=>{
 runtime.fixture("NJ",0,5);assert.equal(runtime.avail("seat",2027).ok,0);
 assert.equal(runtime.avail("seat",2028).ok,1);assert.equal(runtime.avail("seat",2030).ok,0);
 runtime.fixture("NJ",0,0);assert.equal(runtime.avail("ush",2027).ok,0);assert.equal(runtime.avail("ush",2028).ok,1);
});
test("legacy calendar still selects the next even year",()=>{
 assert.equal(runtime.fixture("VA",0,4,0),2028);assert.equal(runtime.avail("seat",2028).ok,1);
});
test("four deterministic serialized-state refusal replays preserve the career",()=>{
 for(const seed of [1,17,203,991]){runtime.fixture("NJ",0,4,2,seed);runtime.stage();const before=runtime.state();
  const first=runtime.declare("seat");assert.match(first,/odd-numbered year/);const after=runtime.state();
  runtime.restore(before);assert.equal(runtime.declare("seat"),first);assert.equal(runtime.state(),after);assert.equal(after,before);}
});
