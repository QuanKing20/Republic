"use strict";
// Distinct personal behaviour (src/world.js, experiment switch PRS): off by default, mean-preserving, deterministic, not one-trait stereotypes.
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
const J=(g,c)=>JSON.parse(g.run(`JSON.stringify((()=>{${c}})())`));
test("off by default: absence and endorsement factors are neutral",()=>{
 const g=newGame("OH","D",5);const r=J(g,`const m=G.USH.find(x=>!x.P);return{a:prsAbs(m),p:prsPres(m),e:prsEnd(m)}`);
 assert.deepEqual(r,{a:1,p:1,e:0});
});
test("on: officials differ in how often they miss votes, and the average stays near one",()=>{
 const g=newGame("OH","D",5);g.run("PRS=1");
 const r=J(g,`const a=G.USH.concat(G.USS,G.sen,G.leg).filter(x=>!x.P).map(prsAbs).sort((x,y)=>x-y);return{n:a.length,mean:a.reduce((s,v)=>s+v,0)/a.length,lo:a[Math.floor(.1*a.length)],hi:a[Math.floor(.9*a.length)]}`);
 assert.ok(r.mean>.85&&r.mean<1.15,"mean "+r.mean);assert.ok(r.hi/r.lo>2,"spread "+r.lo+" to "+r.hi);
});
test("no single trait fixes the behaviour: ambition explains under a third of the spread in absence rates, endorsements need both sources",()=>{
 const g=newGame("OH","D",5);g.run("PRS=1");
 const r=J(g,`const M=G.USH.concat(G.USS,G.sen,G.leg).filter(x=>!x.P);const c=(x,y)=>{const n=x.length,mx=x.reduce((a,b)=>a+b)/n,my=y.reduce((a,b)=>a+b)/n;let a=0,p=0,q=0;for(let i=0;i<n;i++){a+=(x[i]-mx)*(y[i]-my);p+=(x[i]-mx)**2;q+=(y[i]-my)**2}return a/Math.sqrt(p*q)};
  const lo={loy:1,int:0,amb:.5,ideo:0,id:999999,P:0};const hi={loy:1,int:1,amb:.5,ideo:0,id:999998,P:0};
  return{abAmb:c(M.map(prsAbs),M.map(x=>x.amb)),abLoy:c(M.map(prsAbs),M.map(x=>x.loy)),loyalCorrupt:prsEnd(lo),loyalHonest:prsEnd(hi)}`);
 assert.ok(Math.abs(r.abAmb)<.6&&Math.abs(r.abLoy)<.3,JSON.stringify(r));assert.ok(r.loyalHonest>r.loyalCorrupt+.5,"integrity counts as well as loyalty");
 assert.ok(r.loyalCorrupt>-2&&r.loyalHonest<=2);
});
test("deterministic: the same seed gives the same personal rates and consumes no random numbers",()=>{
 const a=newGame("OH","D",7),b=newGame("OH","D",7);a.run("PRS=1");b.run("PRS=1");
 assert.equal(a.run("G.USH.slice(0,30).map(prsAbs).join()"),b.run("G.USH.slice(0,30).map(prsAbs).join()"));
 const x=a.run("rnd()");a.run("G.USH.map(prsAbs);G.USH.map(prsEnd)");assert.equal(newGame("OH","D",7).run("rnd()"),x);
});
test("the personal rate sets how often a habitual absentee is out against a habitual attender, using the same hash as the flat rate",()=>{
 const g=newGame("OH","D",5);g.run("PRS=1");
 const r=JSON.parse(g.run(`JSON.stringify((()=>{const M=G.USH.filter(x=>!x.P).sort((a,b)=>prsAbs(a)-prsAbs(b));const lo=M[5],hi=M[M.length-6],cnt=m=>{let c=0;for(let b=1;b<=4000;b++)if(hn(m.id*1.37,b*5+3)<.03*prsAbs(m))c++;return c/4000};return{fl:prsAbs(lo),fh:prsAbs(hi),rl:cnt(lo),rh:cnt(hi)}})())`));
 assert.ok(r.fh/r.fl>3,"habit spread "+r.fl+" to "+r.fh);assert.ok(r.rh>2.5*r.rl,"rates "+r.rl+" vs "+r.rh);
});
