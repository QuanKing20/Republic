"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const load=p=>fs.readFileSync(path.join(__dirname,"..","src",p),"utf8");
const hash=load("politics.js").split("\n").find(s=>s.startsWith("const hn="));
assert.ok(hash,"actual gameplay hash must be available");
const fixture = `
const STY={},SXC={};
function sxLog(s,t){s.log.push(t)}
function sxStage(s,n){s.stg=n;s.t0=G.n.q;s.pend=0}
function sxEnd(s,t){s.open=0;s.log.push(t)}
function fxOneOff(x){G.F.debt+=x}
function pub(){}
function sxLock(ok,why){return ok?null:why}
function sxSlot(){if(G.cap<1)return false;G.cap--;return true}
function who(){return null}
`;
const game=new Function(load("util.js")+"\n"+hash+"\n"+fixture+"\n"+load("foreign.js")+"\n"+`
return {
 start(rd,sd,off=0,q=10,age=2){
  R=123;G={off,cap:4,n:{q},F:{debt:0,dfx:1},fr:{rd,tn:60,al:60,sd}};
  return {d:{sev:1,res:0},t0:q-age,stg:0,open:1,log:[]};
 },
 step(s){STY.frc.step(s);return {s,G,R}},
 ask(s){return STY.frc.ask(s)},
 snapshot(s){return JSON.stringify({s,G,R})},
 restore(x){const a=JSON.parse(x);G=a.G;R=a.R;return a.s},
 advance(s,n){for(let i=0;i<n;i++){G.n.q++;frTick();if(s.open)STY.frc.step(s)}return JSON.stringify({s,G,R})},
 chance(sd,q=10){return hn(sd+3,q)}
};`)();
test("unready NPC chooses existing talks rather than opening a deployment",()=>{
 const s=game.start(10,1),r=game.step(s);assert.equal(r.s.d.res,"talks");assert.equal(r.G.fr.rd,10);assert.equal(r.G.F.debt,0);assert.equal(r.s.stg,0);assert.equal(r.s.d.wp,undefined);assert.equal(r.G.fr.tn,52);assert.equal(r.G.fr.al,62);assert.equal(r.R,123);
});
test("all below-threshold readiness values honor the limit across seeds",()=>{
 for(const rd of [5,10,19,19.99])for(let seed=0;seed<32;seed++){
  const r=game.step(game.start(rd,seed));assert.equal(r.s.d.res,"talks");assert.equal(r.G.F.debt,0);assert.equal(r.G.fr.rd,rd);
 }
});
test("readiness 20 still permits a deployment under the original hash",()=>{
 const r=game.step(game.start(20,1));assert.equal(r.s.d.res,"deploy");assert.equal(r.s.d.wp,1);assert.equal(r.s.stg,1);assert.equal(r.G.F.debt,12);assert.equal(r.G.fr.rd,14);assert.equal(r.R,123);
});
test("eligible NPC decision probabilities remain the same",()=>{
 for(const rd of [20,30,54.99,55,80])for(let seed=0;seed<32;seed++){
  const expected=rd>=55||game.chance(seed)<.35?"deploy":"talks";
  const r=game.step(game.start(rd,seed));assert.equal(r.s.d.res,expected);assert.equal(r.R,123);
 }
});
test("player President's existing readiness lock is unchanged",()=>{
 for(const rd of [10,19.99,20,55]){const s=game.start(rd,1,2);const a=game.ask(s);assert.equal(Boolean(a.opts.find(o=>o.id==="deploy").lock),rd<20);const r=game.step(s);assert.equal(r.s.d.res,0);assert.equal(r.G.F.debt,0);}
});
test("NPC decisions do not fire before the existing two-quarter delay",()=>{
 const r=game.step(game.start(10,1,0,10,1));assert.equal(r.s.d.res,0);assert.equal(r.G.F.debt,0);assert.equal(r.R,123);
});
test("low-readiness NPC decisions survive JSON continuation deterministically",()=>{
 for(let seed=0;seed<8;seed++){
  const s=game.start(10,seed);const before=game.snapshot(s);const a=game.step(s);assert.equal(a.s.d.res,"talks");const post=game.snapshot(s);const next=game.advance(s,8);
  const b=game.restore(before);game.step(b);assert.equal(game.snapshot(b),post);
  const c=game.restore(post);assert.equal(game.advance(c,8),next);
 }
});
