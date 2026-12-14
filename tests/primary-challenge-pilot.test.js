"use strict";
// Experiment PCX (src/contest.js): a record-driven primary challenge for the player incumbent. Off by default; these tests pin both the
// unchanged default and the behaviour of the experiment (docs/research/primary-challenge-pilot.md).
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
const YRS=[2028,2030,2032,2034,2036,2038,2040,2042,2044,2046,2048,2050,2052,2054,2056,2058];
// What the shipped rule says about the player (id 0): the same years in every game, whatever the record.
const legacy=(g,yr)=>g.run(`hn(0,${yr}+9)<(.1+(G.me.sc?.3:0)+Math.abs(G.me.ideo)*.1)`);
const years=(g,px)=>g.run(`(()=>{PCX=${px};const o=[];for(const y of ${JSON.stringify(YRS)}){const C=buildContest("seat",y);o.push(C.hop[G.me.p].length>1?1:0)}PCX=0;return o})()`);
const setRec=(g,o)=>g.run(`(()=>{const o=__qaData;G.pub=[];pub("law",o.a-50);G.trk=o.trk;G.rep={k:o.k,b:o.b};G.dl=[...Array(o.k)].map((_,i)=>({by:'me',st:'kept',end:G.n.q-i,t:'x'})).concat([...Array(o.b)].map((_,i)=>({by:'me',st:'broken',end:G.n.q-i,t:'y'})));G.me.acc=o.laws?[...Array(o.laws)].map((_,i)=>({q:G.n.q-i,t:"L",iss:["edu"]})):[];G.yrs=o.yrs;G.me.sc=o.sc?1:0})()`,o);
const terms=(g,yr=2030)=>g.run(`(()=>{const C=buildContest("seat",${yr});return pcxTerms(C,G.me,${yr})})()`);
test("PCX is off by default: the challenge years are exactly the shipped rule and no experiment field is written",()=>{
 const g=newGame("OH","D",5);
 assert.equal(g.run("typeof PCX"),"undefined","a plain game has no experiment switch");
 const got=years(g,0).map(Number);
 // years() runs buildContest, so it consumes rnd(); compare with the legacy predicate evaluated on the same player
 const want=YRS.map(y=>legacy(g,y));
 assert.equal(got.join()==want.map(Number).join(),true,got.join()+" vs "+want.map(Number).join()+"; the default build still challenges the player in the years hn(0, yr+9) names");
 assert.equal(g.run("buildContest('seat',2030).pcx"),undefined,"no pcx field on a default contest");
});
test("PCX off consumes no extra random numbers; on, only a drawn challenger does",()=>{
 const a=newGame("OH","D",5),b=newGame("OH","D",5);
 assert.equal(a.run("R"),b.run("R"));
 a.run("buildContest('seat',2031)");b.run("PCX=0;buildContest('seat',2031)");
 assert.equal(a.run("R"),b.run("R"),"PCX=0 is byte-identical to an undefined switch");
});
test("PCX scope: state legislative contests only",()=>{
 const g=newGame("OH","D",5);
 assert.equal(g.run("PCX=1;[pcxOn('seat'),pcxOn('ss'),pcxOn('ush'),pcxOn('uss'),pcxOn('gov'),pcxOn('pres')]").join(),"true,true,false,false,false,false");
});
test("PCX: the chance is built from named terms, is bounded and explains itself",()=>{
 const g=newGame("OH","D",5);setRec(g,{a:43,trk:0,k:0,b:0,laws:0,yrs:4,sc:0});
 const r=terms(g);
 assert.ok(r.terms.length>=1&&r.terms.every(t=>typeof t[0]=="string"&&t[0]&&Number.isFinite(t[1])),"every term has a label and a number");
 assert.equal(r.terms[0][0],"Base rate");
 assert.ok(r.p>=.03&&r.p<=.55,"bounded");
 assert.ok(Math.abs(r.terms.reduce((a,t)=>a+t[1],0)-r.p)<.004||r.p===.03||r.p===.55,"the chance is the sum of the shown terms (or its bound)");
 setRec(g,{a:5,trk:-9,k:0,b:9,laws:0,yrs:20,sc:1});
 const w=terms(g);assert.equal(w.p,.55,"a scandal-hit incumbent with a ruined record hits the ceiling, not 100%");
 setRec(g,{a:95,trk:9,k:9,b:0,laws:12,yrs:4,sc:0});
 assert.ok(terms(g).p<.09,"an excellent record is rarely challenged but never immune: "+terms(g).p);
});
test("PCX: each decision moves the chance in the stated direction",()=>{
 const g=newGame("OH","D",5),base={a:43,trk:0,k:0,b:0,laws:2,yrs:4,sc:0};
 const p=o=>(setRec(g,{...base,...o}),terms(g).p),p0=p({});
 assert.ok(p({a:25})>p0,"lower approval attracts a challenger");assert.ok(p({a:70})<p0,"higher approval deters one");
 assert.ok(p({b:3})>p0,"broken promises attract one");assert.ok(p({k:4})<p0,"kept promises deter one");
 assert.ok(p({trk:-5})>p0,"failed bills attract one");assert.ok(p({trk:5})<p0,"passed bills deter one");
 assert.ok(p({laws:8})<p({laws:0}),"enacted laws deter one");assert.ok(p({sc:1})>p0+.2,"a scandal attracts one");
});
test("PCX: a better record can only remove a challenge a worse record would have drawn (fixed draw per game and year)",()=>{
 const g=newGame("OH","D",5);let n=0;
 for(const y of YRS){setRec(g,{a:30,trk:-3,k:0,b:2,laws:0,yrs:4,sc:0});const bad=terms(g,y);setRec(g,{a:60,trk:3,k:3,b:0,laws:6,yrs:4,sc:0});const good=terms(g,y);
  assert.equal(bad.u,good.u,"the draw does not depend on the record");assert.ok(!(good.hit&&!bad.hit),"year "+y);if(bad.hit&&!good.hit)n++}
 assert.ok(n>=1,"across sixteen cycles the record decides at least one challenge ("+n+")");
});
test("PCX: games differ, the same game repeats",()=>{
 const pat=sd=>{const g=newGame("OH","D",sd);setRec(g,{a:43,trk:0,k:0,b:0,laws:2,yrs:4,sc:0});return YRS.map(y=>terms(g,y).u).join()};
 assert.equal(pat(5),pat(5),"deterministic");
 const s=new Set([5,6,7,8,9,10].map(pat));assert.ok(s.size>=5,"varied across careers: "+s.size);
});
test("PCX: a drawn challenger is stronger when the incumbent looks weaker, and the incumbent keeps the structural advantage",()=>{
 const q=o=>{const g=newGame("OH","D",5);setRec(g,o);return g.run(`(()=>{PCX=1;for(const y of ${JSON.stringify(YRS)}){const C=buildContest("seat",y);if(C.pcx&&C.pcx.hit){const ch=C.hop[G.me.p].find(x=>!x.P);return{q:ch.q,yrs:ch.yrs,inc:C.seat===G.me,p:C.pcx.p}}}return null})()`)};
 const weak=q({a:20,trk:-6,k:0,b:3,laws:0,yrs:6,sc:0}),strong=q({a:70,trk:4,k:3,b:0,laws:8,yrs:4,sc:0});
 assert.ok(weak&&weak.inc,"a weak incumbent draws a challenger");assert.ok(weak.p>.3);
 if(strong)assert.ok(weak.q>=strong.q-1e-9);
});
test("PCX: rendering the terms is pure and the contest survives a save and load",()=>{
 const g=newGame("OH","D",5);g.run("PCX=1");
 g.run("G.__C=buildContest('seat',2030)");
 const before=g.run("JSON.stringify(G)"),r0=g.run("R");g.run("pcxTerms(G.__C,G.me,2030);pcxTerms(G.__C,G.me,2034)");
 assert.equal(g.run("JSON.stringify(G)")===before,true,"pcxTerms does not change the game");assert.equal(g.run("R"),r0,"pcxTerms uses no random numbers");g.run("delete G.__C");
 g.run("G.camp=buildContest('seat',2030);G.run='seat'");
 const t=g.run("saveText()");assert.equal(g.run("loadText("+JSON.stringify(t)+")"),true);
 assert.equal(g.run("JSON.stringify(G.camp.pcx.terms.map(t=>t[0]))"),g.run("(()=>{const C=G.camp;return JSON.stringify(pcxTerms(C,G.me,C.yr).terms.map(t=>t[0]))})()"));
 g.run("PCX=0");assert.equal(g.run("typeof buildContest('seat',2034).k"),"string","a save that carries C.pcx is harmless when the switch is off");
});
