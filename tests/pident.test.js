"use strict";
// CH72 pilot: identity-consistent portraits (src/pident.js). Default off must be byte-identical to before; on, one person keeps one face and no two people share one.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const { load } = require("./harness.js");
function game(on, seed = 7) {
  const g = load(); vm.runInContext(fs.readFileSync(path.join(__dirname, "../assets/portraits/index.js"), "utf8"), g.ctx);
  g.run("PFL=PLIB;ST.pf=1;ST.pu=" + (on ? 1 : 0));
  g.run(`newGame({st:'OH',pt:'D',sd:'${seed}',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})`); g.run("render=function(){}");
  for (let i = 0; i < 3; i++) g.run("tick(1);G.inbox=[]");
  return g;
}
const people = g => g.run("(()=>{const o=[];for(const c of ['SH','SS'])members(c).forEach(m=>{if(!m.P&&m.id)o.push(m.id)});return o})()");
const ident = (g, id) => g.run(`(()=>{const f=pfFile(who(${id}));return f&&f.replace(/[a-e]$/,"")})()`);

test("default off: nothing is recorded and portraits are identical to the standard ones", () => {
  const a = game(false), b = game(false);
  assert.equal(a.run("pidOn()"), false);
  const before = a.run("JSON.stringify(G.pf)"), ids = people(a).slice(0, 60);
  const h1 = ids.map(id => a.run(`portrait(who(${id}),64)`));
  assert.equal(a.run("pidFlush()"), false);
  assert.equal(a.run("JSON.stringify(G.pf)"), before);
  assert.deepEqual(ids.map(id => b.run(`portrait(who(${id}),64)`)), h1);
  assert.doesNotMatch(h1.join(""), /pid-gap/);
});
test("on: after recording, distinct people never share a painted face and the player's face is reserved", () => {
  const g = game(true), ids = people(g).slice(0, 90);
  for (const id of ids) g.run(`portrait(who(${id}),64)`);
  assert.equal(g.run("pidFlush()"), true);
  const seen = new Map(); let painted = 0;
  for (const id of ids) { const f = ident(g, id); if (!f) continue; painted++; assert.ok(!seen.has(f), `${f} shared by ${seen.get(f)} and ${id}`); seen.set(f, id); }
  assert.ok(painted >= 60, "capacity is 100 identities; most of 90 people must be painted, got " + painted);
  const me = g.run("pfPick(G.me).i"); assert.ok(!seen.has(me), "the player's face is never given to anyone else");
});
test("on: a face is permanent through order, repeated drawing and save/load", () => {
  const g = game(true), ids = people(g).slice(0, 40);
  for (const id of ids) g.run(`portrait(who(${id}),64)`); g.run("pidFlush()");
  const f1 = ids.map(id => ident(g, id));
  for (const id of [...ids].reverse()) g.run(`portrait(who(${id}),34)`); g.run("pidFlush()");
  assert.deepEqual(ids.map(id => ident(g, id)), f1);
  assert.equal(g.run("loadText(saveText())"), true); g.run("render=function(){}");
  assert.deepEqual(ids.map(id => ident(g, id)), f1);
  g.run("tick(1);G.inbox=[]"); assert.deepEqual(ids.map(id => ident(g, id)), f1);
});
test("on: a person with no free compatible identity is a recorded gap drawn by the painter, never someone else's face", () => {
  const g = game(true);
  g.run("PFL=PFL.slice(0,3)"); const ids = people(g).slice(0, 30);
  for (const id of ids) g.run(`portrait(who(${id}),64)`); g.run("pidFlush()");
  const gaps = ids.filter(id => g.run(`G.pf[${id}]`) === "-");
  assert.ok(gaps.length > 0);
  const h = g.run(`portrait(who(${gaps[0]}),64)`); assert.match(h, /^<svg/); assert.match(h, /pid-gap/);
  const faces = ids.map(id => ident(g, id)).filter(Boolean); assert.equal(new Set(faces).size, faces.length);
});
test("on: recording uses no random numbers and changes only G.pf", () => {
  const a = game(true), b = game(true);
  const ids = people(a).slice(0, 50), strip = x => x.run("(()=>{const o=JSON.parse(JSON.stringify(G));delete o.pf;return JSON.stringify(o)})()");
  for (const id of ids) a.run(`portrait(who(${id}),64)`);
  const s0 = strip(a), r0 = a.run("R"); a.run("pidFlush()");
  assert.equal(strip(a), s0); assert.equal(a.run("R"), r0);
  assert.equal(strip(a), strip(b));
});
test("synthetic leaders get a stable id that is never a real person's id", () => {
  const g = game(true), m = { nm: "A. Name", p: "D", fac: "x" };
  const id = g.run("pidSyn(" + JSON.stringify(m) + ")"); assert.ok(id < 0); assert.equal(g.run("pidSyn(" + JSON.stringify(m) + ")"), id);
  assert.equal(game(false).run("pidSyn(" + JSON.stringify(m) + ")"), "A. Name".length * 7 + 3);
});
