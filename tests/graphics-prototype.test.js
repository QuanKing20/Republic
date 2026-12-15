"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
test("prototype loads only with ?proto and is inert without ?proto", () => {
  assert.ok(!read("index.html").includes("proto"), "index.html is pinned by evidence tests; the prototype loads through src/help.js");
  assert.match(read("src/help.js"), /proto=.*document\.write\('<script src="src\/proto\.js">/s);
  const run = (search, store) => { const classes = [], links = []; const ss = { s: store || {}, getItem(k) { return this.s[k] || null }, setItem(k, v) { this.s[k] = v }, removeItem(k) { delete this.s[k] } };
    const doc = { head: { appendChild: e => links.push(e) }, documentElement: { classList: { add: (...c) => classes.push(...c) } }, createElement: () => ({ setAttribute() {}, set innerHTML(v) {} }), addEventListener() {}, body: { classList: { add() {} }, appendChild() {} } };
    new Function("document", "location", "sessionStorage", read("src/proto.js"))(doc, { search }, ss); return { classes, links, ss } };
  assert.deepEqual(run("").classes, []);
  assert.deepEqual(run("?proto=zzz").classes, []);
  assert.ok(run("?proto=a").classes.includes("proto-a"));
  assert.ok(run("?proto=b").classes.includes("proto-b"));
  assert.deepEqual(run("?proto=off", { rpsProto: "a" }).classes, []);
});
test("prototype CSS is scoped to html.proto and enforces the 12px floor", () => {
  const css = read("src/proto.css").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const rule of css.split("}")) { const sel = rule.split("{")[0].trim(); if (!sel || sel.startsWith("@") || sel.startsWith("from") || /^[\d.]+%/.test(sel)) continue; for (const s of sel.split(",")) assert.match(s.trim(), /^(html\.proto|\.proto-switch)/, "unscoped selector: " + s.trim()); }
  assert.match(css, /font-size:max\(12px,1em\)/);
  assert.match(css, /--fs-xs:12px/);
});
test("design documents exist and the evidence is in the repository", () => {
  assert.ok(read("docs/design/DESIGN-SYSTEM.md").includes("Rules for Republic"));
  const m = JSON.parse(read("docs/design/graphics-audit-1215/measure.json"));
  assert.ok(m.a["zoom200"].visibleContentPx > 2 * m.baseline["zoom200"].visibleContentPx - 20);
  assert.equal(m.a.errors.length + m.b.errors.length, 0);
});
