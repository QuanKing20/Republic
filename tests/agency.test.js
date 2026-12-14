"use strict";
// Members weigh what you have done to them by character (experiment switch AGY, src/office.js): off by default, same ledger, explained in the vote.
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
const J=(g,c)=>JSON.parse(g.run(`JSON.stringify((()=>{${c}})())`));
const setup=()=>{const g=newGame("OH","D",1500);g.run("render=function(){}");for(let i=0;i<6;i++)g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");return g};
test("off by default: every member weighs the ledger at .005 a point",()=>{
 const g=setup();assert.deepEqual(J(g,`return[0,1,.5].map(i=>{const m={int:i,rel:-20};return agyK(m)})`),[.005,.005,.005]);
});
test("on: a principled member punishes broken faith harder than a transactional one, who values favors more",()=>{
 const g=setup();const r=J(g,`AGY=1;const p=n=>({int:n,rel:n>.5?-30:30});return{bP:agyK({int:.9,rel:-30}),bT:agyK({int:.1,rel:-30}),fP:agyK({int:.9,rel:30}),fT:agyK({int:.1,rel:30})}`);
 assert.ok(r.bP>2.5*r.bT,"betrayal "+r.bP+" vs "+r.bT);assert.ok(r.fT>1.5*r.fP,"favors "+r.fT+" vs "+r.fP);
});
test("a broken promise flips more votes on your bills, differently for different members, and the vote says why",()=>{
 const g=setup();
 const run=A=>J(g,`AGY=${A};const M=G.USH.filter(x=>!x.P).slice(0,120),bs=G.bills;let n=0,f=0;const d=[];const why=new Set();
  for(const b of bs)for(const m of M){const mk=()=>{const bb=bv(b,b.p);bb.sp=Object.assign({},bb.sp,{id:0});return bb};const base=m.mem.slice();const v0=V(m,mk());remember(m,"betray",-14,"x",b.id);const o=[];const v2=V(m,mk(),o);m.mem=base;relOf(m);n++;if((v0>0)!=(v2>0))f++;d.push(v2-v0);const t=o.find(x=>x[0]=="sponsor");if(t)why.add(t[2])}
  const mu=d.reduce((a,c)=>a+c,0)/d.length;AGY=0;return{flip:100*f/n,mu,sd:Math.sqrt(d.reduce((a,c)=>a+(c-mu)**2,0)/d.length),why:[...why]}`);
 const a0=run(0),a1=run(1);
 assert.ok(a1.mu<a0.mu*1.3&&a0.mu<0,"mean change in the vote "+a0.mu+" -> "+a1.mu);assert.ok(a1.sd>a0.sd*1.8,"spread "+a0.sd+" -> "+a1.sd);
 assert.ok(a1.why.some(w=>/forgive broken faith|remember what you owe/.test(w)),"reasons "+a1.why);
});
test("deterministic and free of random numbers",()=>{
 const g=setup();const x=g.run("rnd()");const h=setup();h.run("AGY=1;G.USH.forEach(m=>agyK(m))");assert.equal(h.run("rnd()"),x);
});
