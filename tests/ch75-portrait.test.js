"use strict";
// CH75: deterministic portrait identity overlay (tools/qa/ch75/overlay/pid75.js). Production src/ is not modified by the overlay; these tests load it on top of the harness.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const { load } = require("./harness.js");
const OVER = fs.readFileSync(path.join(__dirname, "../tools/qa/ch75/overlay/pid75.js"), "utf8");
const LIB = fs.readFileSync(path.join(__dirname, "../assets/portraits/index.js"), "utf8");
function boot(on, overlay = true) {
  const g = load(); vm.runInContext(LIB, g.ctx); g.run("PFL=PLIB;ST.pf=1;ST.p75=" + (on ? 1 : 0));
  if (overlay) vm.runInContext(OVER, g.ctx);
  return g;
}
function game(on, { st = "OH", seed = 7, q = 3, overlay = true } = {}) {
  const g = boot(on, overlay);
  g.run(`newGame({st:'${st}',pt:'D',sd:'${seed}',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})`); g.run("render=function(){}");
  for (let i = 0; i < q; i++) g.run("tick(1);G.inbox=[]");
  return g;
}
const ids = (g, n = 120) => g.run(`pid75Roster().map(r=>r[1]).slice(0,${n})`);
const face = (g, id) => g.run(`(()=>{const f=pfFile(who(${id}));return f&&f.replace(/[a-e]$/,"")})()`);
const strip = g => g.run("(()=>{const o=JSON.parse(JSON.stringify(G));delete o.pf75;return JSON.stringify(o)})()");

test("off: overlay loaded but unused changes nothing (saves, portraits, G)", () => {
  const a = game(false), b = game(false, { overlay: false });
  assert.equal(a.run("G.pf75"), undefined);
  assert.equal(a.run("saveText()"), b.run("saveText()"));
  const list = ids(a, 60);
  assert.deepEqual(list.map(i => a.run(`portrait(who(${i}),64)`)), list.map(i => b.run(`portrait(who(${i}),64)`)));
  assert.doesNotMatch(list.map(i => a.run(`portrait(who(${i}),64)`)).join(""), /pid-gap/);
});
test("on: same seed and actions give identical allocation whatever the navigation order or filter", () => {
  const a = game(true), b = game(true), list = ids(a, 150);
  for (const i of list) a.run(`portrait(who(${i}),64)`);                                     // ascending
  for (const i of [...list].reverse()) b.run(`portrait(who(${i}),34)`);                      // descending, other size
  for (const i of list.filter((_, k) => k % 3 === 0)) b.run(`portrait(who(${i}),110,"priority")`);
  assert.equal(a.run("JSON.stringify(G.pf75)"), b.run("JSON.stringify(G.pf75)"));
  assert.deepEqual(list.map(i => face(a, i)), list.map(i => face(b, i)));
});
test("on: rendering never mutates the game, consumes rnd() or creates people", () => {
  const g = game(true), s0 = g.run("saveText()"), r0 = g.run("R");
  for (const i of ids(g, 200)) g.run(`portrait(who(${i}),64)`);
  g.run("portrait({nm:'Stranger',p:'D',fac:'x'},64)");
  assert.equal(g.run("saveText()"), s0); assert.equal(g.run("R"), r0);
});
test("sync consumes no rnd() and writes only G.pf75", () => {
  const g = game(true), s0 = strip(g), r0 = g.run("R"); g.run("pid75Sync('again')");
  assert.equal(strip(g), s0); assert.equal(g.run("R"), r0); assert.equal(g.run("P75.err"), null);
});
test("on: no two people share a painted face and the player's face is reserved; faces persist across quarters and save/load", () => {
  const g = game(true), list = ids(g, 150), f1 = list.map(i => face(g, i));
  const seen = new Map(); let painted = 0;
  list.forEach((i, k) => { if (!f1[k]) return; painted++; assert.ok(!seen.has(f1[k]), `${f1[k]} shared by ${seen.get(f1[k])} and ${i}`); seen.set(f1[k], i) });
  assert.ok(painted >= 90, "painted " + painted);
  assert.ok(!seen.has(g.run("pfPick(G.me).i")));
  for (let i = 0; i < 4; i++) g.run("tick(1);G.inbox=[]");
  assert.deepEqual(list.map(i => face(g, i)), f1);
  assert.equal(g.run("loadText(saveText())"), true); g.run("render=function(){}");
  assert.deepEqual(list.map(i => face(g, i)), f1);
  assert.ok(g.run("G.pf75.v") === 1 && g.run("Object.keys(G.pf75.m).length") > 100);
});
test("on: three states, role coverage (prominent people are always painted while capacity lasts)", () => {
  for (const st of ["OH", "CA", "TX"]) {
    const g = game(true, { st, seed: 11, q: 2 });
    assert.equal(g.run("P75.err"), null);
    const st0 = g.run("pid75Stats()"); assert.equal(st0.sharedPeople, 0, st + " shared faces");
    assert.ok(st0.painted >= 95, st + " painted " + st0.painted);
    const prom = g.run("pfProminent()").filter(i => g.run(`!!who(${i})&&!who(${i}).P`));
    assert.ok(prom.length > 10);
    for (const i of prom) assert.ok(face(g, i), st + " prominent person " + i + " has no painted face");
  }
});
test("old save adoption: recorded faces and first holders keep what they showed; only duplicate holders move, recorded in G.pf75.mig", () => {
  const old = game(false, { overlay: false, q: 5 });
  const text = old.run("saveText()");
  const g = boot(true); assert.equal(g.run(`loadText(${JSON.stringify(text)})`), true); g.run("render=function(){}");
  assert.equal(g.run("P75.err"), null);
  const roster = ids(g, 400), pfBefore = old.run("JSON.stringify(G.pf)");
  assert.equal(g.run("JSON.stringify(G.pf)"), pfBefore, "G.pf (recorded faces) untouched");
  const mig = g.run("G.pf75.mig"); let kept = 0, moved = 0;
  for (const i of roster) {
    const was = old.run(`(()=>{const e=pfPick(who(${i}));return e&&e.i})()`), now = face(g, i);
    if (mig[i]) { moved++; assert.equal(mig[i][0], was); assert.notEqual(now, was); }
    else if (was) { kept++; assert.equal(now, was, `person ${i} lost the face they had`); }
  }
  assert.ok(kept > 40, "kept " + kept); assert.ok(moved > 0, "the legacy roster has duplicates to move");
  assert.equal(g.run("pid75Stats().sharedPeople"), 0);
  // second load of the same save is idempotent
  const s1 = g.run("JSON.stringify(G.pf75)"); g.run("loadText(saveText())"); assert.equal(g.run("JSON.stringify(G.pf75)"), s1);
});
test("art import: gaps fill in roster order, existing identities never change, later import is deterministic", () => {
  const mk = () => { const g = game(true, { q: 2 }); return g; };
  const a = mk(), full = a.run("PFL.slice()");
  const g = boot(true); g.run("PFL=PLIB.slice(0,60)");
  g.run("newGame({st:'OH',pt:'D',sd:'7',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']});render=function(){}");
  for (let i = 0; i < 2; i++) g.run("tick(1);G.inbox=[]");
  const before = g.run("JSON.stringify(G.pf75.m)"), s0 = g.run("pid75Stats()");
  assert.ok(s0.gaps > 0);
  const painted0 = Object.entries(JSON.parse(before)).filter(([, v]) => v !== "-");
  const r = g.run("pid75Import(PLIB.slice(60))"); assert.equal(r.added, 40);
  const after = g.run("G.pf75.m"); for (const [k, v] of painted0) assert.equal(after[k], v, "identity " + k + " changed on import");
  assert.ok(r.stats.painted > s0.painted); assert.equal(r.stats.sharedPeople, 0);
  const again = g.run("pid75Import(PLIB.slice(60))"); assert.equal(again.added, 0);
  void full;
});
test("gap: person with no free compatible identity is drawn procedurally and marked pid-gap, never someone else's face", () => {
  const g = game(true), gap = g.run("pid75Roster().map(r=>r[1]).find(i=>G.pf75.m[i]==='-')");
  assert.ok(gap > 0); const h = g.run(`portrait(who(${gap}),64)`);
  assert.match(h, /^<svg/); assert.match(h, /pid-gap/);
});
test("synthetic leaders: negative ids that never equal a real id and never collide", () => {
  const g = game(true), names = []; for (let i = 0; i < 400; i++) names.push({ nm: "Leader " + i, p: i % 2 ? "D" : "R", fac: "f" + (i % 9) });
  const syn = names.map(m => g.run("pid75Syn(__qaData)", m));
  assert.ok(syn.every(x => x < 0)); assert.equal(new Set(syn).size, syn.length);
  assert.ok(syn.every(x => g.run(`who(${x})`) == null));
  assert.equal(g.run("pid75Syn({id:77,nm:'x'})"), 77);
  assert.equal(g.run("pfPick({id:" + syn[0] + ",nm:'x',p:'D'})"), null);
});
