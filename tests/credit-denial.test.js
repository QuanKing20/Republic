"use strict";
// Minority-party constraint: a majority chair prices the credit an opposition sponsor would earn on an issue that sponsor's party owns
// (creditCost, src/congress.js; Petrocik 1996, Egan 2013). Valence bills are not priced.
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
const probe=(st,seed)=>JSON.parse(newGame(st,"D",seed).run(`JSON.stringify((()=>{
 const ch="SH",ld=G.ld[ch],C=cmte(ch,1)||G.cm[ch][0],chair=who(C.chair);
 const M=members(ch).filter(m=>!m.P&&m.id!=chair.id),opp=M.filter(m=>m.p!=chair.p),same=M.filter(m=>m.p==chair.p);
 const own={D:[{t:"sp",k:"edu",d:60}],R:[{t:"tax",d:-1}]}[opp[0].p]||[{t:"sp",k:"edu",d:60}],valence=[{t:"sp",k:"inf",d:60}];
 const mk=(sp,P,cos,o)=>Object.assign({id:9001,t:"x",sp:{id:sp.id,p:sp.p},p:P,ver:{},cos:cos||[],req:0},o||{});
 return{chairParty:chair.p,maj:ld.maj,
  owned:creditCost(chair,mk(opp[0],own),ch),valence:creditCost(chair,mk(opp[0],valence),ch),sameParty:creditCost(chair,mk(same[0],own),ch),
  one:creditCost(chair,mk(opp[0],own,[same[0].id]),ch),two:creditCost(chair,mk(opp[0],own,same.slice(0,2).map(x=>x.id)),ch),
  oppCos:creditCost(chair,mk(opp[0],own,[opp[1].id]),ch),chairCos:creditCost(chair,mk(opp[0],own,[chair.id]),ch),
  req:creditCost(chair,mk(opp[0],own,[],{req:1}),ch)}})())`));
test("an opposition bill on the sponsor's own issue costs a majority chair credit; valence and own-party bills do not",()=>{
 let n=0;
 for(const [st,sd] of [["OH",1],["OH",2],["TX",3]]){const r=probe(st,sd);if(r.chairParty!=r.maj)continue;n++;
  assert.ok(r.owned>.15,"owned issue is priced: "+r.owned);
  assert.equal(r.valence,0,"a roads bill is not priced");assert.equal(r.sameParty,0);assert.equal(r.req,0)}
 assert.ok(n>=1,"at least one seed had a majority-party chair");
});
test("majority co-sponsors share the credit (two remove it), the chair as co-sponsor removes it, opposition co-sponsors do not help",()=>{
 const r=probe("OH",1);assert.equal(r.chairParty,r.maj);
 assert.ok(r.one<r.owned&&r.one>0,"one majority co-sponsor halves it: "+r.one+" vs "+r.owned);
 assert.equal(r.two,0);assert.equal(r.chairCos,0);assert.equal(r.oppCos,r.owned);
});
test("the cost is a pure function of the bill (no module cache): scoring one draft cannot change another",()=>{
 const run=(order)=>JSON.parse(newGame("OH","D",1).run(`JSON.stringify((()=>{
  const ld=G.ld.SH,chair=who((cmte("SH",1)||G.cm.SH[0]).chair),op=members("SH").filter(m=>m.p!=ld.maj&&!m.P)[0];
  const edu=op.p=="D"?[{t:"sp",k:"edu",d:60}]:[{t:"tax",d:-1}];
  const A={id:-1,sp:{id:0,p:op.p},p:edu,ver:{},cos:[],req:0},B={id:-1,sp:{id:0,p:op.p},p:[{t:"sp",k:"inf",d:60}],ver:{},cos:[],req:0};
  const out={};for(const k of ${JSON.stringify(order)})out[k]=creditCost(chair,k=="A"?A:B,"SH");return out})())`));
 const ab=run(["A","B"]),ba=run(["B","A"]);
 assert.ok(ab.A>0&&ab.B===0,"the owned draft is priced and the valence draft is not");
 assert.deepEqual([ab.A,ab.B],[ba.A,ba.B]);
});
