"use strict";
// A bill you co-sponsored that becomes law is a visible small win (record, press, milestone), with the sponsor's goodwill as before.
// Source: "Selective Reciprocity in Bipartisan Collaboration" (SPPQ 2025): minority members build standing by co-sponsoring majority bills.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const game = () => { const g = previewLoader()(); g.run('newGame({st:"OH",pt:"D",sd:33,nm:"Cos QA",start:"office",age:41,se:"safe"});G.intro=0;MN.on=0;render=function(){}'); return g; };
const law = (g, own) => J(g, `(()=>{const ch=pch();const P=parse("Spend $80 million on roads.",G.S[G.home],false).P;const sp=members(ch).find(m=>!m.P&&m.p!=G.me.p);const b=mkB("Roads Act",P,{id:sp.id,p:sp.p},h0(),G.bid++);fileBill(b,ch,false);b.cos=${own ? "[0]" : "[]"};b.fin=P;const n0=G.pub.length,ms0=G.ms.length;lawOf(b,false);return{cl:G.me.cl||[],ms:G.ms.filter(m=>m.k=="cosl").length,pub:G.pub.slice(0,G.pub.length-n0>0?G.pub.length-n0:0).filter(x=>/co-sponsored/.test(x.t)).length,sp:sp.nm,st:b.st}})()`);
test("a law you co-sponsored is recorded, praised in the press and marked as a milestone", () => {
  const r = law(game(), true);
  assert.equal(r.st, "law");
  assert.equal(r.cl.length, 1); assert.equal(r.cl[0].t, "Roads Act"); assert.equal(r.cl[0].x, 1, "across the aisle");
  assert.equal(r.ms, 1); assert.ok(r.pub >= 1, "press credit: " + JSON.stringify(r));
});
test("a law you did not co-sponsor leaves no such record", () => {
  const r = law(game(), false);
  assert.equal(r.st, "law"); assert.equal(r.cl.length, 0); assert.equal(r.ms, 0);
});

test("signing on to another member's bill uses one schedule slot; the chamber list button reflects it", () => {
  const g = game();
  for (let i = 0; i < 3; i++) g.run("G.en=null;G.cap=4;tick()");
  const r = J(g, `(()=>{const b=G.bills.find(b=>b.sp.id&&b.sp.id!=0&&b.sp.p!=G.me.p&&["committee","calendar"].includes(b.st)&&b.ch==pch());const before=coSignBtn(b),cap0=G.cap;cosJoin(b.id);const after=coSignBtn(b);G.cap=0;const full=coSignBtn(Object.assign({},b,{cos:[]}));return{cap:cap0-G.cap+0,before,after,full,cos:(b.cos||[]).includes(0)}})()`);
  assert.match(r.before, /Co-sponsor \(1 slot\)/); assert.doesNotMatch(r.before, /disabled/);
  assert.equal(r.cos, true); assert.match(r.after, /You are a co-sponsor/);
  assert.match(r.full, /disabled/, "no slot, no button");
});
