"use strict";
// Per-official political history (src/history.js, experiment switch HXS): lazy, bounded, JSON-safe, no random numbers, off by default.
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
const adv=(g,n)=>{for(let i=0;i<n;i++)g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1")};
test("off by default: nothing is stored on any official",()=>{
 const g=newGame("OH","D",5);adv(g,12);
 assert.equal(g.run(`G.USH.concat(G.USS,G.sen,G.leg).filter(m=>m.hx).length`),0);
});
test("when on, officials gain a small bounded ledger, never the player, and the random stream is untouched",()=>{
 const a=newGame("OH","D",5),b=newGame("OH","D",5);b.run("HXS=1");adv(a,16);adv(b,16);
 assert.equal(b.run(`G.me.hx`),undefined);
 const r=JSON.parse(b.run(`JSON.stringify((()=>{const m=G.USH.concat(G.USS,G.sen,G.leg).filter(x=>x.hx);return{n:m.length,all:G.USH.length+G.USS.length+G.sen.length+G.leg.length,max:Math.max(...m.map(x=>JSON.stringify(x.hx).length)),s:Math.max(...m.map(x=>x.hx.s.length)),ap:[Math.min(...m.map(x=>x.hx.ap)),Math.max(...m.map(x=>x.hx.ap))]}})())`));
 assert.equal(r.n,r.all);assert.ok(r.max<140,"ledger bytes "+r.max);assert.ok(r.s<=3);assert.ok(r.ap[0]>=5&&r.ap[1]<=95);
 assert.equal(a.run("rnd()"),b.run("rnd()"),"history must not consume the seeded stream");
});
test("an old save without the field loads and the ledger is rebuilt lazily; the profile line says something once there is history",()=>{
 const g=newGame("OH","D",5);g.run("HXS=1");adv(g,10);const txt=g.run("saveText()");
 const h=newGame("OH","D",6);h.run("HXS=1");assert.ok(h.run(`loadText(${JSON.stringify(txt)})`)!==false);
 adv(h,2);const l=h.run(`(()=>{const m=G.USH.find(x=>x.hx&&!x.P);return hxLine(m)})()`);
 assert.match(l,/^Tenure approval about \d+%/);
});
test("a scandal is dated once, kept to three, and lowers the conduct term that elections read",()=>{
 const g=newGame("OH","D",5);g.run("HXS=1");adv(g,6);
 const r=JSON.parse(g.run(`JSON.stringify((()=>{const m=G.USH.find(x=>x.hx&&!x.P);const a=m.hx.pf;m.sc=1;for(let i=0;i<6;i++)hxTick();const n=m.hx.s.length;m.sc=0;hxTick();m.sc=1;hxTick();return{a,b:m.hx.pf,n,n2:m.hx.s.length,rec:hxRec(m,false),inc:hxRec(m,true)}})())`));
 assert.ok(r.b<r.a-.5,"conduct falls with a probe: "+r.a+" -> "+r.b);assert.equal(r.n,1);assert.equal(r.n2,2);assert.ok(r.inc>r.rec,"an incumbent's probe is counted once, by the incumbent's record");
});
