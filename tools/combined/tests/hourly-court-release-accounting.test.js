"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const source = name => fs.readFileSync(path.join(__dirname, "..", "src", name), "utf8");
const boot = new Function("seed", "state", "stress",
  "const PROV={},PARSERS=[],events=[];const sn=x=>x,news=(...x)=>events.push(x),alog=()=>{};\n" +
  source("util.js") + "\n" + source("justice.js") + String.raw`
R=seed;
const s={id:state,pop:3+rnd()*4,oth:1200+rnd()*250,pov:12+rnd()*4,u:4+rnd(),h:5+rnd(),mood:0};
G={home:state,n:{q:0},S:{[state]:s}};const J=jxInit(s);
if(stress){
 const p={t:"prison",beds:-Math.floor(J.cap0*.5)};
 if(PROV.prison.val(p,{},s)!==null)throw Error("invalid capacity closure");
 PROV.prison.on(s,{p,rt:{}});
 s.px={jx:jxX({})};const limits={};
 for(const cat of JCN){const p={t:"sent",cat,m:2};if(PROV.sent.val(p,limits)!==null)throw Error("invalid sentencing change");PROV.sent.tk(s,{p},s.px)}
}
return {
 step(){G.n.q++;return jxStep(G.S[state],{})},
 state(){return G.S[state]}, events,
 snap(){return JSON.stringify({G,R})},
 load(text){const saved=JSON.parse(text);G=saved.G;R=saved.R},
 project(){G.n.q++;const copy=JSON.parse(JSON.stringify(G.S[state]));const before=JSON.stringify(G);jxStep(copy,{});return {copy,unchanged:before===JSON.stringify(G)}},
 rng(){return R}
};
`);
const seeds=[[1,"AL"],[17,"OH"],[177,"VA"],[601,"TX"]];
const count=J=>J.inm.v+J.inm.p+J.inm.d;
function consistent(s){
 const J=s.jx, n=count(J), oc=n/Math.max(1,J.cap);
 assert.equal(J.oc,oc,"occupancy must use closing population");
 assert.equal(J.h.at(-1)[3],Math.round(n),"historical population must use closing population");
 assert.equal(J.h.at(-1)[4],+oc.toFixed(2),"historical occupancy must use closing population");
 const expected=n*J.cpi0*(1-.2*Math.min(1,Math.max(0,oc-1)))/(s.pop*1e6);
 assert.ok(Math.abs(J.corr-expected)<1e-9,"prison cost must use actual closing crowding");
}
for(const [seed,state] of seeds)test("court release reconciles live and recorded occupancy: "+state,()=>{
 const sim=boot(seed,state,true), rng=sim.rng();let orders=0;
 for(let q=1;q<=40;q++){const J=sim.step();if(J.ord===q)orders++;consistent(sim.state());}
 assert.ok(orders>0,"fixture must actually trigger release");assert.equal(sim.rng(),rng);
});
test("release news preserves the pre-release count and original release percentage",()=>{
 const sim=boot(1,"AL",true);for(let i=0;i<6;i++)sim.step();
 const J=sim.state().jx;assert.equal(J.ord,6);assert.equal(J.over,0);
 const released=Math.round(count(J)/.82*.18).toLocaleString("en-US");
 const before=Math.round(count(J)/.82/J.cap*100);
 const msg=sim.events.find(e=>e[0].includes("orders AL"));
 assert.ok(msg);assert.ok(msg[1].includes(before+"%"));assert.ok(msg[1].includes(released));
});
test("ordinary quarters without release retain consistent history and costs",()=>{
 const sim=boot(1,"AL",false),rng=sim.rng();for(let i=0;i<16;i++){const J=sim.step();assert.equal(J.ord,0);consistent(sim.state());}assert.equal(sim.rng(),rng);
});
test("serialized justice state at intervention and next-quarter continuation",()=>{
 for(const [seed,state] of seeds){
  const a=boot(seed,state,true);for(let q=0;q<6;q++)a.step();assert.equal(a.state().jx.ord,6);
  const saved=a.snap(),b=boot(seed,state,true);b.load(saved);assert.equal(b.snap(),saved);
  consistent(b.state());for(let q=0;q<12;q++){a.step();b.step();assert.equal(a.snap(),b.snap());consistent(b.state());}
 }
});
test("projection clone release does not write live history or news",()=>{
 const sim=boot(177,"VA",true);for(let q=0;q<5;q++)sim.step();
 const events=sim.events.length,result=sim.project();assert.ok(result.unchanged);assert.equal(sim.events.length,events);
 assert.equal(result.copy.jx.ord,6);consistent(result.copy);assert.equal(sim.state().jx.ord,0);
});
