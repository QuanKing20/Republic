"use strict";
// The 2030 census apportionment (a published projection, not a count) first governs the 2032 elections: news in early 2031, new House map and electoral votes in early 2032.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("the House stays at 435 and 538 electoral votes, Texas gains four, California loses four, and the new map arrives in 2032", () => {
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame({st:"PA",pt:"D",sd:6,nm:"T",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0;G.en=null');
  const before = JSON.parse(run("JSON.stringify({ap:G.ap,n:G.USH.length})"));
  assert.equal(before.ap.TX, 38); assert.equal(before.ap.CA, 52);
  const adv = n => { for (let i = 0; i < n; i++) run("tick(1);try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}"); };
  adv(16);
  assert.equal(run("G.ap.TX"), 38, "the new map does not apply in 2031");
  assert.ok(JSON.parse(run("JSON.stringify(G.news.map(n=>n.h))")).some(h => /2030 census moves House seats/.test(h)), "the census result is in the news in 2031");
  adv(4);
  const mid = JSON.parse(run("JSON.stringify({ap:G.ap,ev:G.ev,n:G.USH.length,tx:G.USH.filter(m=>m.st=='TX').length,ca:G.USH.filter(m=>m.st=='CA').length,ids:G.USH.map(m=>m.id)})"));
  assert.equal(mid.ap.TX, 42, "the count is new from 2032"); assert.equal(mid.ev.TX, 44, "electoral votes use it for the 2032 presidential election");
  assert.equal(mid.tx, 38, "but nobody changes seats before the 2032 House election"); assert.equal(mid.ca, 52);
  adv(4);
  const a = JSON.parse(run("JSON.stringify({ap:G.ap,ev:G.ev,n:G.USH.length,per:Object.keys(G.ap).map(id=>[id,G.USH.filter(m=>m.st==id).map(m=>m.dist).sort((a,b)=>a-b)])})"));
  assert.equal(a.n, 435);
  assert.equal(Object.values(a.ap).reduce((x, y) => x + y, 0), 435, "gains and losses cancel: eleven seats gained, eleven lost");
  assert.equal(Object.values(a.ev).reduce((x, y) => x + y, 0) + 3, 538);
  assert.equal(a.ap.TX, 42); assert.equal(a.ap.CA, 48); assert.equal(a.ap.FL, 30); assert.equal(a.ap.RI, 1); assert.equal(a.ev.TX, 44);
  for (const [id, d] of a.per) assert.deepEqual(d, Array.from({ length: a.ap[id] }, (_, i) => i + 1), id + " has districts 1 to " + a.ap[id]);
  const gains = Object.values(a.ap).length; assert.ok(gains === 50);
});
test("the player's House seat is never taken, even in a state that loses seats", () => {
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame({st:"CA",pt:"D",sd:8,nm:"T",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0;G.en=null');
  run('(()=>{const m=G.USH.filter(x=>x.st=="CA").sort((a,b)=>b.dist-a.dist)[0];const me=G.me;me.P=1;const i=G.USH.indexOf(m);G.USH[i]=Object.assign(me,{st:"CA",dist:m.dist,cls:undefined});me.dl=m.dl;G.off=4})()');
  const adv = n => { for (let i = 0; i < n; i++) run("tick(1);try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}"); };
  adv(24);
  assert.equal(run("G.USH.filter(m=>m.P).length"), 1, "the player still holds a House seat after the 2032 election map");
  assert.equal(run("G.USH.length"), 435);
});
