"use strict";
// Reputation that travels (experiment switch REPX, src/office.js): off by default; a betrayal reaches the victim's committee, caucus, delegation and party,
// weighted by character; the placebo (3) has the same size with the ties shuffled; nothing is stored or random.
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
const J=(g,c)=>JSON.parse(g.run(`JSON.stringify((()=>{${c}})())`));
const setup=()=>{const g=newGame("OH","D",1500);g.run("render=function(){}");for(let i=0;i<8;i++)g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");return g};
const spread=`const M=G.USH.filter(x=>!x.P);for(let i=0;i<M.length;i+=5)remember(M[i],"betray",-14,"t",0);`;
test("off by default: nobody has heard anything and the vote has no reputation term",()=>{
 const g=setup();const r=J(g,`${spread}const o=[];const b=G.bills[0];if(b){const bb=bv(b,b.p);bb.sp=Object.assign({},bb.sp,{id:0});V(G.USH.find(x=>!x.P),bb,o)}return{h:G.USH.map(m=>rpHeard(m)).reduce((a,c)=>a+Math.abs(c),0),t:o.some(x=>x[0]=="reputation")}`);
 assert.equal(r.h,0);assert.equal(r.t,false);
});
test("on: members who were not betrayed themselves hear of it, mostly the ones who share a committee or delegation with a victim",()=>{
 const g=setup();const r=J(g,`REPX=1;${spread}const non=M.filter((m,i)=>i%5);const heard=non.map(m=>rpHeard(m));return{n:non.length,neg:heard.filter(h=>h<-.1).length,pos:heard.filter(h=>h>0).length}`);
 assert.ok(r.neg>.8*r.n,"heard "+r.neg+"/"+r.n);assert.equal(r.pos,0);
});
test("a lone victim reaches only that member's circle, not the whole chamber",()=>{
 const g=setup();const r=J(g,`REPX=1;const M=G.USH.filter(x=>!x.P);remember(M[0],"betray",-14,"t",0);const h=M.map(m=>rpHeard(m));return{near:h.filter(x=>x<-.02).length,all:M.length,self:h[0]}`);
 assert.ok(r.near>=3&&r.near<r.all*.5,"reached "+r.near+" of "+r.all);assert.equal(r.self,0);
});
test("bad news travels farther than good, and character decides how it is weighed",()=>{
 const g=setup();const r=J(g,`REPX=1;const M=G.USH.filter(x=>!x.P);const keep=rpHeard;rpHeard=m=>m.id==-5?-1:1;const bad=[.1,.9].map(i=>rpTerm({int:i,id:-5})[0]),good=[.1,.9].map(i=>rpTerm({int:i,id:-6})[0]);rpHeard=keep;return{bad,good}`);
 assert.ok(r.bad[1]<r.bad[0]&&r.bad[1]<-.4,"principled punish more "+r.bad);assert.ok(r.good[0]>r.good[1]&&r.good[0]>0,"transactional value favors "+r.good);
});
test("placebo (3): same size of testimony, ties shuffled, deterministic, no random numbers, nothing saved",()=>{
 const g=setup();const x=g.run("rnd()");const h=setup();
 const r=J(h,`${spread}const out={};for(const a of[1,3]){REPX=a;_RP=null;out[a]=M.map(m=>rpHeard(m))}REPX=0;const sum=a=>a.reduce((s,c)=>s+c,0);return{a:sum(out[1]),b:sum(out[3]),same:out[1].every((v,i)=>v===out[3][i])}`);
 assert.ok(Math.abs(r.a-r.b)/Math.abs(r.a)<.35,"mass "+r.a+" vs "+r.b);assert.equal(r.same,false);assert.equal(h.run("rnd()"),x);
 const s0=h.run("JSON.stringify(G).length");h.run("REPX=1;G.USH.forEach(m=>rpHeard(m));REPX=0");assert.equal(h.run("JSON.stringify(G).length"),s0);
});
