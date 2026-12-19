"use strict";
// CH58 — cross-screen graphical finish contract tests (comparison overlay only; V8.4.1 and production source preserved).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.join(__dirname, "..");
const dir = path.join(root, "tools/qa/comparison-v8_4_2");
const read = p => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = read(path.join(dir, "chamber-ch58.css")), js = read(path.join(dir, "chamber-ch58.js")), build = read(path.join(dir, "build.py"));

test("CH58 stylesheet is fully scoped to the default-off switch", () => {
  const body = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors = body.split("}").map(b => b.split("{")[0].trim()).filter(Boolean);
  assert.ok(selectors.length >= 10);
  for (const group of selectors) for (const sel of group.split(",")) assert.match(sel.trim(), /^html\[data-ch58="on"\] /, "unscoped selector: " + sel);
  for (const target of [".op-route", "#pv dl dt", ".mp-no", ".cir-exec-record", '[data-screen="Draft"]']) assert.ok(css.includes(target), target + " is addressed");
  assert.match(css, /white-space: nowrap/);
});

test("CH58 script is post-render, read-only and default off", () => {
  assert.doesNotMatch(strip(js), /Math\.random|\brnd\(|innerHTML|insertAdjacentHTML|\bG\.\w+(\.\w+)*\s*=[^=]|\bNG\.\w+\s*=[^=]/);
  assert.match(js, /set\(q === "on"\)/);
  assert.match(js, /KeyF/);
  assert.match(js, /textContent/);
});

test("CH58 case-list splitting restores each distinct name and counts the rest", () => {
  const sections = [];
  const mk = (title, text, count) => { const el = { dataset: {}, _p: { textContent: text, replaced: null, replaceWith(n) { this.replaced = n; } }, _b: { textContent: String(count) }, querySelector(s) { return s.endsWith("> p") ? this._p : this._b; } }; sections.push(el); return el; };
  const html = { dataset: { ch58: "on" }, removeAttribute() {} };
  const created = [];
  const sandbox = {
    document: { documentElement: html, body: null, addEventListener() {}, querySelectorAll: () => sections, createElement: t => { const e = { tag: t, children: [], className: "", textContent: "", append(...c) { this.children.push(...c); }, after(n) { this.next = n; } }; created.push(e); return e; } },
    URLSearchParams, location: { search: "?ch58=on" }, MutationObserver: class { observe() {} disconnect() {} }, requestAnimationFrame: f => 0,
    window: {}, G: { ct: { cs: [{ nm: "Tenants Union v. State of OH" }, { nm: "Taxpayers Association v. State of OH" }, { nm: "Tenants Union v. United States" }] }, ex: { ord: [] }, bills: [] },
  };
  sandbox.window = sandbox;
  const sec = mk("Before the court", "Tenants Union v. State of OHTaxpayers Association v. State of OH", 3);
  vm.runInNewContext(js, sandbox);
  const ul = sec._p.replaced;
  assert.equal(ul.className, "ch58-list");
  assert.deepEqual(ul.children.map(li => li.textContent), ["Tenants Union v. State of OH", "Taxpayers Association v. State of OH"]);
  assert.equal(ul.next.textContent, "+1 more");
  assert.equal(sec.dataset.ch58, "1");
});

test("CH58 case-list splitting leaves single, empty and unknown text alone", () => {
  const mkSec = text => { const el = { dataset: {}, _p: { textContent: text, replaced: null, replaceWith(n) { this.replaced = n; } }, querySelector(s) { return s.endsWith("> p") ? this._p : { textContent: "1" }; } }; return el; };
  const secs = [mkSec("No case pending."), mkSec("Tenants Union v. State of OH"), mkSec("Mystery docket entry")];
  const sandbox = { URLSearchParams, document: { documentElement: { dataset: { ch58: "on" } }, addEventListener() {}, querySelectorAll: () => secs, createElement: () => ({}) }, URLSearchParams, location: { search: "?ch58=on" }, MutationObserver: class { observe() {} disconnect() {} }, requestAnimationFrame: () => 0, G: { ct: { cs: [{ nm: "Tenants Union v. State of OH" }] }, ex: { ord: [] }, bills: [] } };
  sandbox.window = sandbox;
  vm.runInNewContext(js, sandbox);
  for (const s of secs) assert.equal(s._p.replaced, null);
});

test("CH58 builder layers over V8.4.1 without touching it or production source", () => {
  assert.match(build, /base, root = Path\('dist\/ChamberV841'\), Path\('dist\/ChamberV842'\)/);
  assert.match(build, /chamber-ch58\.css/);
  assert.match(build, /'default': 'off'/);
  const idx = read(path.join(root, "index.html"));
  assert.doesNotMatch(idx, /ch58/);
  assert.ok(!fs.existsSync(path.join(root, "src/chamber-ch58.js")));
  assert.ok(fs.existsSync(path.join(root, "tools/qa/comparison-v8_4_1/build.py")), "V8.4.1 tooling preserved");
});
