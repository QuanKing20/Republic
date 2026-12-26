"use strict";
// Out of office: consecutive comeback episodes never open with the same paragraph, and they say why you are out and what you did last.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s, data) => { if (data === undefined) return vm.runInContext(s, ctx); ctx.__qaData = JSON.parse(JSON.stringify(data)); try { return vm.runInContext(s, ctx); } finally { delete ctx.__qaData; } };
}
const ROOT = path.join(__dirname, "..", "desktop-preview");

test("a first-time US House candidate with some standing is an underdog, not a long shot; other offices are unchanged", () => {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "TX", pt: "D", sd: 801, nm: "Bal", start: "office", age: 32, se: "safe" }) + ");G.intro=0;MN.on=0;G.en=null");
  for (let q = 0; q < 10; q++) run("tick(1)");
  const v = k => JSON.parse(run("JSON.stringify(viab('" + k + "'))"));
  const ush = v("ush"), ss = v("ss"), uss = v("uss"), gov = v("gov");
  assert.ok(ush.s >= 0.2 && ush.s < 0.4, "the probe sits in the 0.2 to 0.4 band: " + ush.s);
  assert.equal(ush.lbl, "Underdog", "US House band 0.2 to 0.4 won about one race in four");
  assert.equal(ss.lbl, "Long shot", "the same score is still a long shot for the state senate: " + ss.s);
  assert.equal(uss.lbl, "Long shot"); assert.equal(gov.lbl, "Long shot");
});
