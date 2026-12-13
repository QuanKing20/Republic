"use strict";
// Minority-party constraint: a majority chair prices the credit an opposition sponsor would earn (creditCost, src/congress.js).
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
const probe=(seed)=>JSON.parse(newGame("OH","D",seed).run(`JSON.stringify((()=>{
 const ch="SH",ld=G.ld[ch],maj=ld.maj,C=cmte(ch,1)||G.cm[ch][0],chair=who(C.chair);
 const M=members(ch).filter(m=>!m.P&&m.id!=chair.id),opp=M.filter(m=>m.p!=chair.p),same=M.filter(m=>m.p==chair.p&&m.id!=chair.id);
 const P=[{t:"tax",d:-1}];
 const mk=(sp,cos)=>({id:9001,t:"x",sp:{id:sp.id,p:sp.p},p:P,ver:{},cos:cos||[],req:0,ch,org:ch});
 const r={chairParty:chair.p,maj,
  opp:creditCost(chair,mk(opp[0]),ch),own:creditCost(chair,mk(same[0]),ch),
  shared1:creditCost(chair,mk(opp[0],[same[0].id]),ch),shared3:creditCost(chair,mk(opp[0],same.slice(0,2).map(x=>x.id)),ch),
  oppCos:creditCost(chair,mk(opp[0],[opp[1].id]),ch),chairCos:creditCost(chair,mk(opp[0],[chair.id]),ch),
  req:creditCost(chair,{...mk(opp[0]),req:1},ch)};
 return r})())`));
test("an opposition sponsor costs a majority chair credit; the chair's own party does not",()=>{
 let n=0;for(const seed of [1,2,3]){const r=probe(seed);
  if(r.chairParty!=r.maj)continue;n++;
  assert.ok(r.opp>0.1,"opposition bill carries a credit cost: "+r.opp);
  assert.equal(r.own,0);assert.equal(r.req,0)}
 assert.ok(n>=1,"at least one seed had a majority-party chair");
});
test("majority co-sponsors share the credit; the chair as co-sponsor removes it; opposition co-sponsors do not help",()=>{
 const r=probe(1);assert.equal(r.chairParty,r.maj,"seed 1 chair is in the majority");
 assert.ok(r.shared1<r.opp&&r.shared1>0,"one majority co-sponsor lowers but does not remove it");
 assert.equal(r.shared3,0);assert.equal(r.chairCos,0);
 assert.ok(r.oppCos>=r.opp&&r.oppCos>r.shared1,"a co-sponsor from the opposition adds support but does not share the credit: "+r.oppCos);
});
test("negative control: the cost is a real function of the bill (changing the sponsor's party changes it)",()=>{
 const r=probe(2);assert.notEqual(r.opp,r.own);
});

// Competing priorities: the agenda bar a bill must clear before a chair spends a hearing slot on it.
const bar=(seed)=>JSON.parse(newGame("OH","D",seed).run(`JSON.stringify((()=>{
 const ld=G.ld.SH,chair=who((cmte("SH",1)||G.cm.SH[0]).chair),mj=members("SH").filter(m=>m.p==ld.maj&&!m.P&&m.id!=chair.id),op=members("SH").filter(m=>m.p!=ld.maj&&!m.P);
 const mk=(sp,o)=>Object.assign({id:9002,t:"x",sp:{id:sp.id,p:sp.p},p:[{t:"tax",d:-1}],ver:{},cos:[],req:0,att:0,hn:0},o||{});
 return{theirs:agendaBar(chair,mk(op[0]),"SH"),mine:agendaBar(chair,mk(mj[0]),"SH"),
  pressed:agendaBar(chair,mk(op[0],{att:1}),"SH"),coal:agendaBar(chair,mk(op[0],{cos:[mj[0].id,mj[1].id,mj[2].id,op[1].id]}),"SH"),
  fedTheirs:agendaBar(chair,mk({id:op[0].id,p:G.ld.USH.maj=="D"?"R":"D"}),"USH"),req:agendaBar(chair,mk(op[0],{req:1}),"SH"),fast:agendaBar(chair,mk(op[0],{fast:1}),"SH")}})())`));
test("the agenda bar is higher for the opposition and in Congress, and falls with attention and co-sponsors",()=>{
 const r=bar(1);
 assert.ok(r.theirs>r.mine,"the majority's own bills clear a lower bar");
 assert.ok(r.pressed<r.theirs&&r.coal<r.theirs,"attention and co-sponsors lower it");
 assert.ok(r.fedTheirs>r.theirs,"Congress is more crowded than a state house");
 assert.equal(r.req,0);assert.equal(r.fast,0);
});

// Review fix: hypothetical bills (drafting desk, intel scans: id -1) must never share a cached popularity.
test("hypothetical bills are not cached, so two different drafts get their own credit cost",()=>{
 const run=(order)=>JSON.parse(newGame("OH","D",1).run(`JSON.stringify((()=>{
  const ld=G.ld.SH,chair=who((cmte("SH",1)||G.cm.SH[0]).chair),op=members("SH").filter(m=>m.p!=ld.maj&&!m.P);
  const A={id:-1,t:"A",sp:{id:0,p:op[0].p},p:[{t:"tax",d:-3}],ver:{},cos:[],req:0},B={id:-1,t:"B",sp:{id:0,p:op[0].p},p:[{t:"sp",k:"edu",d:60}],ver:{},cos:[],req:0};
  const out={};for(const k of ${JSON.stringify(order)})out[k]=creditCost(chair,k=="A"?A:B,"SH");out.cached=Object.keys(CRP.v).length;return out})())`));
 const ab=run(["A","B"]),ba=run(["B","A"]);
 assert.equal(ab.cached,0,"nothing cached for id -1 bills");
 assert.equal(ab.A,ba.A,"A costs the same whether or not B was scored first");
 assert.equal(ab.B,ba.B,"B costs the same whether or not A was scored first");
});
