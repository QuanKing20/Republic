"use strict";
// CH80: the People desk package builds on the CH77 package fail-closed and is inert without ?ch80=1. Needs dist/V849-PORTRAIT (tools/qa/ch75/build.js --base=dist/ChamberV849/Game); skipped otherwise.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.join(__dirname, ".."), BASE = path.join(ROOT, "dist/V849-PORTRAIT"), BUILD = path.join(ROOT, "tools/qa/ch80/build.js"), have = fs.existsSync(path.join(BASE, "CH75-MANIFEST.json"));
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "ch80-"));
const run = (base, out) => cp.spawnSync(process.execPath, [BUILD, "--force", "--base=" + base, "--out=" + out], { cwd: ROOT, encoding: "utf8" });

test("builds 31 modes: the 28 CH77 modes unchanged in order, then three desk modes; default stays all-off", { skip: !have }, () => {
  const out = path.join(tmp(), "o"), r = run(BASE, out); assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(fs.readFileSync(path.join(out, "CH80-MANIFEST.json"), "utf8")), b = JSON.parse(fs.readFileSync(path.join(BASE, "CH75-MANIFEST.json"), "utf8"));
  assert.equal(m.modes.length, 31); b.modes.forEach((x, i) => assert.deepEqual(m.modes[i], x));
  assert.deepEqual(m.modes.slice(28).map(x => x.id), ["people-desk", "people-desk-cat2", "people-desk-chamber-b"]); assert.equal(m.modes[0].query, "Game/index.html");
  assert.deepEqual(Object.keys(m.changedSources), ["index.html"]); assert.ok(m.rules.every(x => x.result === "ok"));
});
test("only index.html differs from the base besides the two new files and the launcher; every other byte is identical", { skip: !have }, () => {
  const out = path.join(tmp(), "o"); assert.equal(run(BASE, out).status, 0);
  const walk = (d, rel = "") => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name), rel + e.name + "/") : [rel + e.name]);
  const diff = walk(path.join(out, "Game")).filter(f => !fs.existsSync(path.join(BASE, "Game", f)) || sha(path.join(out, "Game", f)) !== sha(path.join(BASE, "Game", f))).sort();
  assert.deepEqual(diff, ["index.html", "src/ch80.css", "src/ch80.js"]);
});
test("overlay is inert without the switch: guarded before any listener or DOM change, CSS scoped to html[data-ch80]", () => {
  const js = fs.readFileSync(path.join(ROOT, "tools/qa/ch80/overlay/ch80.js"), "utf8"), css = fs.readFileSync(path.join(ROOT, "tools/qa/ch80/overlay/ch80.css"), "utf8");
  assert.ok(js.indexOf("return;") < js.indexOf("MutationObserver") && js.indexOf("ch80") < js.indexOf("addEventListener"));
  const code = (js.replace(/^\s*\/\/.*$/gm, "") + css.replace(/\/\*[\s\S]*?\*\//g, "")); assert.ok(!/Math\.random|\brnd\(|localStorage|fetch\(|XMLHttpRequest|url\(/.test(code));
  for (const sel of css.split("}").map(x => x.split("{")[0].trim()).filter(x => x && !x.startsWith("@") && !x.startsWith("/*"))) assert.ok(sel.split(",").every(s => s.trim().startsWith("html[data-ch80]")), "unscoped selector: " + sel);
});
test("fail closed: tampered base overlay file, wrong schema, missing manifest", { skip: !have }, () => {
  for (const [n, mut, re] of [["tampered", p => fs.appendFileSync(path.join(p, "Game/src/pid75.js"), "\n//x"), /differs from manifest/], ["schema", p => { const f = path.join(p, "CH75-MANIFEST.json"), j = JSON.parse(fs.readFileSync(f)); j.schema = "x"; fs.writeFileSync(f, JSON.stringify(j)); }, /not the CH77/], ["no manifest", p => fs.rmSync(path.join(p, "CH75-MANIFEST.json")), /manifest missing/]]) {
    const d = path.join(tmp(), "b"); fs.cpSync(BASE, d, { recursive: true }); mut(d); const r = run(d, path.join(tmp(), "o")); assert.equal(r.status, 1, n); assert.match(r.stderr, re, n);
  }
});
