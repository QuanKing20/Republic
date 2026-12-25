"use strict";
// Shared faces and maps: the same person is the same face on every tab, the people shown as "could go either way" really are the
// closest to the line, and the map frames the home state. Reading changes nothing.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game(seed, q) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd: seed, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`);
  for (let i = 0; i < q; i++) run("try{G.mm=[];if(G.en)enClose();G.inbox=[];tick(1);G.mm=[];if(G.en)enClose()}catch(e){}");
  return run;
}
test("one person, one face: the shared face is the portrait itself, the same on every call and size-for-size on every tab", () => {
  const run = game(5, 6);
  const same = run(`(()=>{const m=members(pch()).find(x=>!x.P);return [cpFace(m,40).includes(portrait(m,40)),portrait(m,40)===portrait(m,40),cpFace(m,40,"g")!==cpFace(m,40,"b"),cpFace(m,40).includes('data-pid="'+m.id+'"')]})()`);
  assert.deepEqual(JSON.parse(JSON.stringify(same)), [true, true, true, true]);
  const exec = run("cpExecH()"), head = run("(()=>{const l=exLv()||'S';const a=ags(l).find(x=>headOf(x));const h=headOf(a);return [h.id,portrait(h,40)]})()");
  assert.ok(exec.includes(`data-pid="${head[0]}"`) && exec.includes(head[1]), "the department head on the Executive board is the same face as everywhere else");
});
test("the people shown as could-go-either-way are the closest to the line, never the player, and the chair is the real chair", () => {
  const run = game(5, 6);
  run(`window.__b=(()=>{const P=[{t:"sp",k:"inf",d:44,o:1}];const b=mkB("Road Safety Act",P,G.me,h0(),G.bid++);fileBill(b,pch(),false);G.bills.push(b);return b})()`);
  const r = JSON.parse(run(`JSON.stringify((()=>{const b=__b,ch=b.ch,bb=bv(b,b.ver[ch]||b.p),sw=LGX.swingOf(b,ch,false,4).map(m=>[m.id,Math.abs(vote(m,bb)),!!m.P]);
    const all=members(ch).filter(m=>!m.P).map(m=>Math.abs(vote(m,bb))).sort((a,b)=>a-b);const C=cmte(ch,b.cm);return {sw,min4:all.slice(0,4),chair:C.chair}})())`));
  assert.equal(r.sw.length, 4);
  assert.ok(r.sw.every(x => !x[2]), "the player is never listed");
  assert.deepEqual(r.sw.map(x => +x[1].toFixed(6)), r.min4.map(x => +x.toFixed(6)), "exactly the four closest to the line");
  const html = run("LGX.billPathH(__b)");
  assert.equal((html.match(/class="lgx-path-faces"/g) || []).length, 3, "chair, committee and floor each show faces");
  assert.ok(html.includes(`data-pid="${r.chair}"`), "the chair's face is the committee chair's");
});
test("the map frames the home state and says what it shows", () => {
  const run = game(5, 2), before = run("JSON.stringify(G)");
  const zoom = run("cpMapH([],{zoom:true,cap:'<x>'})"), full = run("cpMapH('all',{})");
  assert.match(zoom, /viewBox="(?!0 0 975 610)[-\d]+ [-\d]+ \d+ \d+"/, "zoomed to the home state");
  assert.match(full, /viewBox="0 0 975 610"/, "national races show the whole map");
  assert.ok(zoom.includes("&lt;x&gt;") && !zoom.includes("<x>"), "the caption is escaped");
  const road = run("cpRoadH()");
  assert.match(road, /class="cp-map"/);
  assert.equal(run("JSON.stringify(G)"), before);
});
