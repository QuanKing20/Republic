"use strict";
// A player's committee bill that is stalling gets a last-chance inbox notice with three quarters left, whatever stalls it.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function run(extra) {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Stall QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}');
  for (let i = 0; i < 2; i++) g.run("tick()");
  return JSON.parse(g.run(`JSON.stringify((()=>{const ch=pch();const C=G.cm[ch][0];const chair=who(C.chair);if(chair.P)return {skip:1};
   const b={id:7771,t:"Stall Act",sp:{id:0,p:G.me.p},ch,org:ch,st:"committee",cm:C.id,age:6,pass:{},ver:{},p:[],att:0};${extra}
   const n0=G.inbox.length;dyingNote(b,chair,C);const it=G.inbox.slice(n0).find(i=>i.bill==7771);return {txt:it&&it.body,t:it&&it.t,n:G.inbox.length-n0,dn:b.dn===G.n.q,again:(dyingNote(b,chair,C),G.inbox.filter(i=>i.bill==7771&&/will die/.test(i.t)).length)}})())`));
}
test("no hearing: names the chair, the countdown and the way out", () => {
  const r = run("b.hs=2;");
  assert.equal(r.n, 1);
  assert.equal(r.dn, true, "the bill records that it was warned");
  assert.match(r.t, /will die in committee/);
  assert.match(r.txt, /declined to schedule a hearing/);
  assert.match(r.txt, /dies in 3 quarters/);
});
test("hearing held but no markup says so", () => {
  const r = run("b.hn=1;");
  assert.match(r.txt, /held its hearing, but Chair .* has not called a markup/);
});
test("the notice is not posted twice", () => {
  const r = run("b.hs=1;");
  assert.equal(r.again, 1);
});
