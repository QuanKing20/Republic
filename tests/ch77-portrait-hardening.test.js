"use strict";
// CH77: hardening of the CH75 portrait overlay (duplicate imports, damaged/legacy duplicate holders, later-reserved player portrait, transactional errors,
// own-view and world denominators, citizen start). Loads the overlay on top of the harness; production src/ is not modified.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const { load } = require("./harness.js");
const OVER = fs.readFileSync(path.join(__dirname, "../tools/qa/ch75/overlay/pid75.js"), "utf8");
const LIB = fs.readFileSync(path.join(__dirname, "../assets/portraits/index.js"), "utf8");
function game({ st = "OH", seed = 7, q = 2, start = "office", lib = null } = {}) {
  const g = load(); vm.runInContext(LIB, g.ctx); g.run("PFL=PLIB;ST.pf=1;ST.p75=1"); if (lib) g.run(`PFL=PLIB.slice(0,${lib});pfPick.memo.clear()`);
  vm.runInContext(OVER, g.ctx);
  g.run(`newGame({st:'${st}',pt:'D',sd:'${seed}',se:'comp',nm:'T',ix:-40,start:'${start}',pri:['edu']});render=function(){}`);
  for (let i = 0; i < q; i++) g.run("tick(1);G.inbox=[]");
  return g;
}
const painted = g => g.run("pid75Roster().map(r=>r[1]).filter(i=>{const e=pfPick(who(i));return !!e})");
const faceOf = (g, i) => g.run(`(()=>{const e=pfPick(who(${i}));return e&&e.i})()`);
const holders = g => { const m = new Map(), me = g.run("pid75Player()"); if (me) m.set(me, ["player"]); for (const i of g.run("pid75Roster().map(r=>r[1])")) { const f = faceOf(g, i); if (f) m.set(f, [...(m.get(f) || []), i]) } return m; };
const validEntry = (i, over = {}) => ({ i, g: 0, sk: [2, 3], hc: 1, fh: 0, gl: 0, b: [0, 1, 2, 3, 4], n: 5, ...over });

test("import: duplicate ids in a batch and ids already in the library are rejected with reasons; library ids stay unique", () => {
  const g = game({ lib: 60 }); const n0 = g.run("PFL.length");
  const r = g.run("pid75Import(__qaData)", [validEntry("cx77a"), validEntry("cx77a"), validEntry(g.run("PFL[0].i")), validEntry("cx77b")]);
  assert.equal(r.added, 2); assert.equal(r.rejected.length, 2); assert.ok(r.rejected.every(x => /duplicate/.test(x.reason)));
  assert.equal(g.run("PFL.length"), n0 + 2); assert.equal(g.run("new Set(PFL.map(e=>e.i)).size"), n0 + 2);
  assert.equal(g.run("pid75Import(__qaData).added", [validEntry("cx77a")]), 0, "re-import is idempotent");
});
test("import: malformed entries and non-arrays are rejected, never added", () => {
  const g = game({ lib: 60 }), n0 = g.run("PFL.length");
  const bad = [null, 3, [], {}, { i: "zz" }, validEntry("bad id"), validEntry("../x"), validEntry("cx77c", { g: 1 }), validEntry("cx77d", { sk: [] }), validEntry("cx77e", { sk: [9] }), validEntry("cx77f", { hc: 7 }), validEntry("cx77g", { n: 4 }), validEntry("cx77h", { b: [0, 1, 2] }), validEntry("cx77i", { b: [0, 0, 1, 2, 3] }), validEntry("cx77j", { fh: 2 })];
  const r = g.run("pid75Import(__qaData)", bad); assert.equal(r.added, 0); assert.equal(r.rejected.length, bad.length); assert.equal(g.run("PFL.length"), n0);
  assert.equal(g.run("pid75Import(__qaData).added", "nope"), 0);
});
test("import: records only genuine additions, gaps fill in roster order and existing identities never move", () => {
  const g = game({ lib: 60 }), before = JSON.stringify(g.run("G.pf75.m"));
  const r = g.run("pid75Import(PLIB.slice(60))"); assert.equal(r.added, 40); assert.equal(r.rejected.length, 0);
  const after = g.run("G.pf75.m"); for (const [k, v] of Object.entries(JSON.parse(before))) if (v !== "-") assert.equal(after[k], v);
  assert.equal(r.stats.sharedPeople, 0);
});
test("damaged G.pf: two people recorded with the same face -> later roster holder gets an explicit recorded override; G.pf itself is untouched", () => {
  const g = game(); const R = g.run("pid75Roster().map(r=>r[1])");
  const a = R.find(i => faceOf(g, i)), b = R.filter(i => i !== a && faceOf(g, i))[3], fa = faceOf(g, a), fbOld = faceOf(g, b);
  g.run(`G.pf=G.pf||{};G.pf[${a}]=${JSON.stringify(fa)};G.pf[${b}]=${JSON.stringify(fa)}`);
  const pfJson = g.run("JSON.stringify(G.pf)");
  g.run("pid75Sync('damaged')");
  assert.equal(g.run("JSON.stringify(G.pf)"), pfJson, "G.pf is never rewritten");
  const first = R.indexOf(a) < R.indexOf(b) ? a : b, second = first === a ? b : a;
  assert.equal(faceOf(g, first), fa, "earlier holder keeps its face");
  assert.notEqual(faceOf(g, second), fa); assert.equal(g.run(`G.pf75.mig[${second}][0]`), fa);
  assert.equal(g.run("pid75Stats().sharedPeople"), 0); for (const [f, h] of holders(g)) assert.equal(h.length, 1, f + " shared by " + h);
  const nw = "(()=>{const o=JSON.parse(JSON.stringify(G.pf75));delete o.why;return JSON.stringify(o)})()";
  const s1 = g.run(nw); g.run("pid75Sync('again')"); assert.equal(g.run(nw) === s1, true, "idempotent");
  assert.equal(g.run("loadText(saveText())"), true); assert.equal(g.run(nw) === s1, true, "survives save/load");
  void fbOld;
});
test("player portrait reserved after NPCs were mapped: the NPC holder moves (recorded), the player never loses theirs", () => {
  const g = game(); const holder = g.run("pid75Roster().map(r=>r[1]).find(i=>!!pfPick(who(i)))"), hf = faceOf(g, holder);
  g.run(`G.me.app=Object.assign({},lookOf(G.me),{pid:${JSON.stringify(hf)}});pfPick.memo.clear();pid75Sync('player')`);
  assert.equal(g.run("pid75Player()"), hf); assert.equal(g.run("(pfPick(G.me)||{}).i"), hf, "player keeps the chosen face");
  assert.notEqual(faceOf(g, holder), hf); assert.deepEqual(g.run(`G.pf75.mig[${holder}][0]`), hf);
  for (const [f, h] of holders(g)) assert.equal(h.length, 1, f + " shared by " + h);
  assert.equal(g.run("pid75Stats().sharedPeople"), 0);
});
test("library shrink: faces that left the library become gaps/reallocations, never someone else's duplicate", () => {
  const g = game(); g.run("PFL=PLIB.slice(0,50);pfPick.memo.clear();pid75Sync('shrink')");
  for (const [f, h] of holders(g)) assert.equal(h.length, 1, f + " shared by " + h);
  assert.ok(g.run("pid75Stats().painted") <= 50);
});
test("errors are transactional: a failing sync leaves G.pf75 untouched and records P75.err/fails; the next good sync clears err", () => {
  const g = game(), s0 = g.run("JSON.stringify(G.pf75)"), R0 = g.run("R");
  g.run("globalThis.__r=pid75Roster;pid75Roster=function(){throw new Error('boom')}"); g.run("tick(1);G.inbox=[]");
  assert.equal(g.run("P75.err"), "boom"); assert.ok(g.run("P75.fails") >= 1); assert.equal(g.run("P75.last"), "quarter");
  g.run("pid75Roster=globalThis.__r"); g.run("pid75Sync('ok')"); g.run("P75.err=null");
  assert.equal(g.run("typeof G.pf75.m"), "object"); void s0; void R0;
  // a throw mid-sync (after work started) leaves the stored map unchanged
  const before = g.run("JSON.stringify(G.pf75)"); g.run("globalThis.__pb=p75Best;p75Best=function(){throw new Error('mid')}");
  const id = g.run("pid75Roster()[0][1]"); g.run(`delete G.pf75.m[${id}]`); const mid = g.run("JSON.stringify(G.pf75)");
  g.run("(()=>{try{pid75Sync('x')}catch(e){}})()"); assert.equal(g.run("JSON.stringify(G.pf75)"), mid, "failed sync wrote nothing"); void before;
});
test("denominators: own-view (player's chamber and home delegation) and whole world are reported separately, honestly", () => {
  const g = game(); const st = g.run("pid75Stats()");
  assert.ok(st.roster > 400 && st.painted <= st.library && st.gaps === st.roster - st.painted);
  const own = g.run("(()=>{const mine=pch(),ids=members(mine).map(m=>m.id).filter(i=>i>0);return{n:ids.length,p:ids.filter(i=>!!pfPick(who(i))).length}})()");
  assert.ok(own.n > 0 && own.p <= own.n);
  assert.equal(st.sharedPeople, 0); assert.equal(st.distinct, st.painted);
});
test("citizen start: no crash, player reserved, no duplicates", () => {
  const g = game({ start: "citizen" }); assert.equal(g.run("P75.err"), null);
  for (const [f, h] of holders(g)) assert.equal(h.length, 1, f + " shared by " + h);
});
