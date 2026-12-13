"use strict";
// Co-sponsorship is a trade: obligations (G.ob) bind NPCs and the player alike (src/world.js obMake/obTick/obBreak).
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
test("a co-sponsor the player recruits becomes a creditor, and refusing them breaks the deal",()=>{
 const g=newGame("OH","D",3);
 const r=JSON.parse(g.run(`JSON.stringify((()=>{render=function(){};
  const ch=pch(),maj=G.ld[ch].maj,m=members(ch).find(x=>!x.P&&x.p==maj&&x.id>0);
  const b=G.bills.find(x=>x.sp.id>0&&x.ch==ch&&x.st=="committee")||null;
  // the player's own bill, in committee
  const mine={...b,id:777001,sp:{id:0,p:G.me.p},cos:[],st:"committee",ch,req:0,hist:[],ver:{},cmt:{}};G.bills.push(mine);
  const o=obMake(m,G.me,mine,"cosponsor");mine.cos=[m.id];
  const theirs={...b,id:777002,sp:{id:m.id,p:m.p},cos:[],st:"committee",ch,req:0,hist:[],ver:{},cmt:{}};G.bills.push(theirs);
  const before=relOf(m);let asked=null;
  for(let i=0;i<8&&!asked;i++){obTick();G.n.q+=1;asked=G.inbox.find(x=>x.ob==o.id)}
  const out={made:!!o,asked:!!asked,sub:asked&&asked.sub,cosBefore:mine.cos.length};
  obSettle(o.id,false);
  out.state=o.st;out.cosAfter=mine.cos.length;out.mem=relOf(m)<before;return out})()) `));
 assert.equal(r.made,true);assert.equal(r.asked,true,"the creditor asked for reciprocity");assert.equal(r.sub,"trade");
 assert.equal(r.cosBefore,1);assert.equal(r.state,"broken");assert.equal(r.cosAfter,0,"the creditor took their name off the bill");assert.equal(r.mem,true,"and remembers it");
});
test("honoring the obligation keeps the creditor on the player's bill (negative control against breaking)",()=>{
 const g=newGame("OH","D",3);
 const r=JSON.parse(g.run(`JSON.stringify((()=>{render=function(){};
  const ch=pch(),m=members(ch).find(x=>!x.P&&x.id>0),b=G.bills.find(x=>x.ch==ch&&x.st=="committee");
  const mine={...b,id:777003,sp:{id:0,p:G.me.p},cos:[m.id],st:"committee",ch,req:0,hist:[],ver:{},cmt:{}};G.bills.push(mine);
  const o=obMake(m,G.me,mine,"cosponsor");obSettle(o.id,true);return{st:o.st,cos:mine.cos.length}})()) `));
 assert.deepEqual(r,{st:"kept",cos:1});
});
test("NPC sponsors use the mechanic against each other: over 40 quarters obligations are made, some kept and some broken",()=>{
 let made=0,kept=0,broken=0,withdrawn=0;
 for(const [st,sd] of [["OH",3],["TX",4]]){const g=newGame(st,"D",sd);for(let q=0;q<40;q++)g.run("tick()");
  const o=JSON.parse(g.run(`JSON.stringify((G.ob||[]).filter(x=>x.cr>0&&x.db>0).map(x=>x.st))`));
  made+=o.length;kept+=o.filter(x=>x=="kept").length;broken+=o.filter(x=>x=="broken").length}
 assert.ok(made>=8,"NPC obligations were created: "+made);
 assert.ok(kept>=1,"some NPC debts are repaid: "+kept);
 assert.ok(broken>=1,"some NPC debts are broken: "+broken);
});

test("an unanswered request lapses (a slight) but only an explicit refusal breaks the deal",()=>{
 const g=newGame("OH","D",3);
 const r=JSON.parse(g.run(`JSON.stringify((()=>{render=function(){};
  const ch=pch(),m=members(ch).find(x=>!x.P&&x.id>0),b=G.bills.find(x=>x.ch==ch&&x.st=="committee");
  const mine={...b,id:777004,sp:{id:0,p:G.me.p},cos:[m.id],st:"committee",ch,req:0,hist:[],ver:{},cmt:{}};G.bills.push(mine);
  const theirs={...b,id:777005,sp:{id:m.id,p:m.p},cos:[],st:"committee",ch,req:0,hist:[],ver:{},cmt:{}};G.bills.push(theirs);
  const o=obMake(m,G.me,mine,"cosponsor");let it=null;
  for(let i=0;i<8&&!it;i++){obTick();G.n.q+=1;it=G.inbox.find(x=>x.ob==o.id)}
  G.n.q=it.due+1;expireInbox();return{asked:!!it,st:o.st,cos:mine.cos.length,item:it.st}})()) `));
 assert.deepEqual(r,{asked:true,st:"lapsed",cos:1,item:"expired"});
});
