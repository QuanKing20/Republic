"use strict";
// Load saved careers in a fresh harness, verify packed storage round-trip, and record
// both direct tick and UI-style advance (G.intro=0; tick) continuations.
// Usage: node ch13-resume.cjs SAVE.json...
const fs = require("node:fs"), assert = require("node:assert/strict");
const { ROOT, sha256, runtimeInfo } = require("./ch13-lib.cjs");
const { load } = require(require("node:path").join(ROOT, "tests/harness.js"));
const out = [];
for (const file of process.argv.slice(2)) {
  const src = fs.readFileSync(file, "utf8");
  // Direct tick path
  const g = load();
  g.run("render=function(){}");
  assert.equal(g.run("loadText(__qaData)", src), true, "loadText rejected " + file);
  const restored = g.run("saveText()");
  const rawStored = g.run('sv("1",1);slotRaw("1")');
  const decoded = g.run('slotText("1")');
  assert.equal(decoded, restored, "packed slot did not decode exactly");
  assert.equal(g.run("loadText(__qaData)", decoded), true, "packed slot failed to reload");
  const restoredPacked = g.run("saveText()");
  const before = {
    q: g.run("G.n.q"), R: g.run("R"), storyR: g.run("G.sx&&G.sx.r"),
    press: g.run('G.sx.st.filter(s=>s.k==="int").map(s=>s.d&&s.d.j)')
  };
  g.run("tick(1)");
  const next = g.run("saveText()");
  const after = {
    q: g.run("G.n.q"), R: g.run("R"), storyR: g.run("G.sx&&G.sx.r"),
    press: g.run('G.sx.st.filter(s=>s.k==="int").map(s=>s.d&&s.d.j)'),
    luis: g.run("(()=>{const m=G.pool&&G.pool[50146];return m?{nm:m.nm,lv:m.lv,out:m.out||null}:null})()")
  };
  // UI-style path: nq(1) sets G.intro=0 before tick(1); no DOM mutation beyond no-op render.
  const u = load();
  u.run("render=function(){}");
  assert.equal(u.run("loadText(__qaData)", src), true, "UI load rejected " + file);
  u.run("G.intro=0");
  u.run("tick(1)");
  const nextUi = u.run("saveText()");
  const afterUi = {
    q: u.run("G.n.q"), R: u.run("R"), storyR: u.run("G.sx&&G.sx.r"),
    press: u.run('G.sx.st.filter(s=>s.k==="int").map(s=>s.d&&s.d.j)'),
    luis: u.run("(()=>{const m=G.pool&&G.pool[50146];return m?{nm:m.nm,lv:m.lv,out:m.out||null}:null})()")
  };
  out.push({
    file: require("node:path").basename(file),
    inputHash: sha256(src), q: before.q,
    restoredHash: sha256(restored), packed: rawStored !== restored,
    rawStoredHash: sha256(rawStored), decodedMatches: decoded === restored,
    reloadedPackedHash: sha256(restoredPacked),
    before, tickNextHash: sha256(next), after,
    uiNextHash: sha256(nextUi), afterUi
  });
}
process.stdout.write(JSON.stringify({ ...runtimeInfo(), saves: process.argv.slice(2).length, out }, null, 1) + "\n");
