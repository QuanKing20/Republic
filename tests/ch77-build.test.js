"use strict";
// CH77: the portrait candidate build selects its base explicitly and fails closed. Needs the CH73 package (dist/ChamberV849, built by tools/qa/ch73/build.js); skipped otherwise.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.join(__dirname, ".."), PKG = path.join(ROOT, "dist/ChamberV849"), BUILD = path.join(ROOT, "tools/qa/ch75/build.js"), have = fs.existsSync(path.join(PKG, "CH73-MANIFEST.json"));
const copy = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "ch77-pkg-")); fs.cpSync(PKG, path.join(d, "pkg"), { recursive: true }); return path.join(d, "pkg"); };
const build = (base, extra = []) => cp.spawnSync(process.execPath, [BUILD, "--base=" + path.join(base, "Game"), "--force", "--no-preflight", ...extra], { cwd: ROOT, encoding: "utf8" });
const edit = (pkg, f, fn) => { const p = path.join(pkg, f), j = JSON.parse(fs.readFileSync(p, "utf8")); fn(j); fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n"); };

test("no base chosen -> refused (no silent default to a historical or clean tree)", () => {
  const r = cp.spawnSync(process.execPath, [BUILD, "--force"], { cwd: ROOT, encoding: "utf8" }); assert.equal(r.status, 1); assert.match(r.stderr, /choose a base/);
});
test("CH73 base: 28 modes (26 CH73 in order + 2 portrait), historical CH65/68/71 manifests recorded as ignored, never read", { skip: !have }, () => {
  const r = build(PKG); assert.equal(r.status, 0, r.stderr); const m = JSON.parse(fs.readFileSync(path.join(ROOT, "dist/V849-PORTRAIT/CH75-MANIFEST.json"), "utf8")), b = JSON.parse(fs.readFileSync(path.join(PKG, "CH73-MANIFEST.json"), "utf8"));
  assert.equal(m.modes.length, 28); b.modes.forEach((x, i) => assert.deepEqual(m.modes[i], x)); assert.deepEqual(m.modes.slice(26).map(x => x.id), ["portrait-ids", "portrait-full"]);
  assert.equal(m.modes[0].id, "default"); assert.equal(m.modes[0].query, "Game/index.html"); assert.deepEqual(m.ignoredHistoricalManifests.sort(), ["CH65-MANIFEST.json", "CH68-MANIFEST.json", "CH71-MANIFEST.json"]);
  assert.deepEqual(Object.keys(m.changedSources).sort(), ["index.html", "src/screens.js"]); assert.ok(m.rules.every(x => x.result === "ok"));
});
test("regression: the old first-CH*-MANIFEST selection would have picked the 16-mode CH65 manifest", { skip: !have }, () => {
  const first = fs.readdirSync(PKG).find(f => /^CH\d+-MANIFEST\.json$/.test(f)); assert.equal(first, "CH65-MANIFEST.json");
  assert.equal(JSON.parse(fs.readFileSync(path.join(PKG, first), "utf8")).modes.length, 16);
});
test("fail closed: wrong schema, wrong pin, missing/duplicated mode, tampered file, missing manifest", { skip: !have }, () => {
  const cases = [["schema", p => edit(p, "CH73-MANIFEST.json", j => { j.schema = "republic-ch71-combined-ch70/1" }), /schema/], ["pin", p => edit(p, "CH73-MANIFEST.json", j => { j.base.commit = "0".repeat(40) }), /pin/],
    ["mode count", p => edit(p, "CH73-MANIFEST.json", j => { j.modes.pop() }), /exactly 26/], ["duplicate mode", p => edit(p, "CH73-MANIFEST.json", j => { j.modes[5] = j.modes[4] }), /exactly 26/],
    ["default not off", p => edit(p, "CH73-MANIFEST.json", j => { j.modes[0].query = "Game/index.html?ch58=on" }), /all-off/], ["tampered source", p => fs.appendFileSync(path.join(p, "Game/src/chamber-ch73.js"), "\n//x"), /differs from its manifest hash/],
    ["tampered index", p => fs.appendFileSync(path.join(p, "Game/index.html"), "\n<!--x-->"), /differs from its manifest hash/], ["no manifest", p => fs.rmSync(path.join(p, "CH73-MANIFEST.json")), /manifest not found/]];
  for (const [n, mut, re] of cases) { const p = copy(); mut(p); const r = build(p); assert.equal(r.status, 1, n + ": " + r.stdout); assert.match(r.stderr, re, n); }
});
test("clean runtime is an explicit separate choice and yields only the two portrait modes", () => {
  const r = cp.spawnSync(process.execPath, [BUILD, "--clean", "--force"], { cwd: ROOT, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, "dist/V849-PORTRAIT/CH75-MANIFEST.json"), "utf8")); assert.equal(m.modes.length, 3); assert.equal(m.baseManifest, null);
  if (have) assert.equal(build(PKG).status, 0);   // leave the combined build in place
});
