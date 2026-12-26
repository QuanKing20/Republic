"use strict";
// Balance: under divided government the NPC executive clears cabinet nominees with the confirming chamber, so posts are not left to acting heads for years.
// Real record: cabinet nominees are almost always confirmed (a rejection is a rare event); before this change about half of all cabinet seats sat empty in divided years.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s, data) => { if (data === undefined) return vm.runInContext(s, ctx); ctx.__qaData = JSON.parse(JSON.stringify(data)); try { return vm.runInContext(s, ctx); } finally { delete ctx.__qaData; } };
}
const ROOT = path.join(__dirname, "..", "desktop-preview");
// Twelve seeds, not six: the real 2024 chamber leans leave fewer divided-government quarters per seed, and the sample-size floor (800) and the 20% limit are unchanged.
test("divided government leaves under a fifth of federal cabinet posts without a confirmed head (was about half)", () => {
  let aq = 0, vac = 0;
  for (const sd of [301, 302, 303, 304, 305, 306, 307, 308, 309, 310, 311, 312]) {
    const run = runtime(ROOT); run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd, nm: "Bal", start: "office", age: 35 }) + ");G.intro=0;MN.on=0");
    for (let q = 0; q < 100; q++) { const r = JSON.parse(run("tick(1);(()=>{const d=G.prs&&G.prs.p!=(G.ld.USS||{}).maj;let a=0,v=0;if(d)for(const x of ags('F')){a++;if(!x.head)v++}return JSON.stringify([a,v])})()")); aq += r[0]; vac += r[1]; }
  }
  assert.ok(aq > 800, "the sample must include many divided-government quarters: " + aq);
  assert.ok(vac / aq < 0.2, `vacant share in divided quarters ${(100 * vac / aq).toFixed(1)}% must be under 20%`);
});
