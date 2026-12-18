"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {newGame,load}=require("./harness");
const hash=t=>require("node:crypto").createHash("sha256").update(t).digest("hex");
function fixture(mode){
 const g=newGame("OH","D",42);
 // Control only preferences. Exercise actual committee, compromise, history and settlement.
 g.run(`
 const d41=mkDeal({k:"pledge",by:"me",mid:0,cid:G.con[0].id,iss:"edu",t:"act on education",due:6});
 const b41=fileBill(mkB("Schools",parse("Increase education spending by 2%.",h0(),false).P,{id:0,p:G.me.p},h0()),"SH",false);
 b41.hn=1;G.n.q=1;
 const chair41=cmte("SH",b41.cm).chair;
 V=m=>${mode==="refused"?"-10":mode==="failed"?"m.id===chair41?10:-10":"10"};
 stepCommittee(b41)`);
 return g;
}
for(const mode of ["refused","failed","reported"])test("committee "+mode+" survives exact reload",()=>{
 const g=fixture(mode),s=g.run("saveText()"),h=load();
 if(process.env.CH41_WRITE)require("node:fs").writeFileSync(process.env.CH41_WRITE+"/"+mode,s);
 assert(h.run("loadText(__qaData)",s));assert.equal(hash(h.run("saveText()")),hash(s));
 const event=g.run("b41.hist.at(-1)");
 for(const ctx of [g,h]){
  const st=ctx.run('pledgesDue();pledgesDue();G.dl.find(d=>d.k==="pledge").st');
  console.log(mode,hash(s),event,st);
  assert.equal(st,mode==="reported"?"kept":"open");
  assert.equal(ctx.run('G.n.q=6;pledgesDue();G.dl.find(d=>d.k==="pledge").st'),mode==="reported"?"kept":"broken");
  assert.equal(ctx.run("G.con[0].mood"),mode==="reported"?1.5:-2);
 }
 assert.equal(event.outcome.kind,mode);
});
if(process.env.CH41_READ)for(const mode of ["refused","failed","reported"])test("import base "+mode,()=>{
 const h=load(),s=require("node:fs").readFileSync(process.env.CH41_READ+"/"+mode,"utf8");
 assert(h.run("loadText(__qaData)",s));assert.equal(hash(h.run("saveText()")),hash(s));
 console.log("base import",mode,hash(s));
 assert.equal(h.run('pledgesDue();G.dl.find(d=>d.k==="pledge").st'),mode==="reported"?"kept":"open");
});
test("outcome, timing, sponsor and subject controls",()=>{
 const g=fixture("reported");
 const rows=g.run(`(()=>{
 const e=b41.hist.at(-1),legacy={...e};delete legacy.outcome;
 const check=(event,b={},d={})=>{
  G.n.q=7;G.dl=[{...d41,...d}];G.bills=[{...b41,hist:[event],...b}];pledgesDue();return G.dl[0].st
 };
 return {
  legacy:check(legacy),deadline:check({...legacy,q:qlab(6)}),
  late:check({...legacy,q:qlab(7)}),early:check(legacy,{qn:1},{q:2}),
  ambiguous:check(legacy,{}, {q:1}),stale:check({...legacy,q:qlab(4)},{qn:0},{q:3}),
  unknown:check({...legacy,t:"markup"}),tie:check({...legacy,t:"Markup: Education Committee voted 4–4 to report the bill to the floor."}),
  refused:check({...legacy,t:"Chair Voss refused to hold a markup."}),
  hearing:check({...legacy,ev:"hearing"}),missing:check({...legacy,q:null}),
  wrong:check(e,{}, {iss:"hlt"}),npc:check(e,{sp:{id:9}}),request:check(e,{req:1}),
  program:check(legacy,{p:[{t:"program",k:"edu"}]},{iss:"wel"}),
  invalid:check({...e,outcome:null}),minority:check({...e,outcome:{...e.outcome,yes:1,no:5}}),
  unrelated:check({...legacy,ev:"lawyer"}),signed:check({...legacy,ev:"law",t:"Signed into law by the Governor."},{st:"law",fin:b41.p}),
  veto:check({...legacy,ev:"law",t:"Vetoed."}),pass:check({...legacy,ev:"passage",t:"Passed the State House on third reading: Yeas 60, Nays 39 (D)."}, {rc:[{kind:"passage",ch:e.ch,q:e.q,y:60,n:39}]}),
  beforeDeal:check(e,{}, {q:1,id:99}),otherBill:check(e,{}, {bill:123456}),
  changed:check({...legacy,ev:"law",t:"Signed into law by the Governor."},{st:"law",fin:[{t:"mw",d:1}]})
 }
})()`);
 console.log(rows);
 for(const [k,v] of Object.entries(rows))assert.equal(v,["legacy","deadline","signed","pass"].includes(k)?"kept":"broken",k);
});
test("passage and enactment use the text actually advanced",()=>{
 const g=fixture("reported");
 const records=g.run(`(()=>{
 const b=b41;
 // Exclude the earlier report so neither later path can borrow its credit.
 b.hist=[];floor(b);
 const pass=b.hist.find(e=>e.ev==="passage"),passHit=pledgeHit(d41,b);
 b.hist=[];b.fin=[{t:"mw",d:1}];lawOf(b,false);
 return [pass?.outcome?.kind,passHit,b.hist.find(e=>e.ev==="law")?.outcome?.kind,pledgeHit(d41,b),pledgeHit({...d41,iss:"wel"},b)];
 })()`);
 assert.deepEqual(Array.from(records),["passed",true,"enacted",false,true]);
});
