"use strict";
// A candidate who is short of what an office asks is told which requirement holds them back and how the game lets them raise it.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s, data) => { if (data === undefined) return vm.runInContext(s, ctx); ctx.__qaData = JSON.parse(JSON.stringify(data)); try { return vm.runInContext(s, ctx); } finally { delete ctx.__qaData; } };
}
const ROOT = path.join(__dirname, "..", "desktop-preview");
function game(sd) {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd, nm: "Bal", start: "office", age: 40, se: "comp" }) + ");G.intro=0;MN.on=0;G.en=null");
  for (let q = 0; q < 6; q++) run("tick(1)");
  return run;
}
test("a short governor candidate is told the weakest requirement and how to raise it", () => {
  const run = game(44);
  const r = JSON.parse(run('(()=>{const v=viab("gov"),a=viabAdvice("gov");return JSON.stringify({items:v.items.map(i=>[i.t,i.fr]),a,h:viabAdviceH("gov","m")})})()'));
  const low = r.items.filter(i => i[1] < 1).sort((x, y) => x[1] - y[1]);
  assert.ok(low.length > 0, "a passive state legislator at year 1.5 is short of something for governor");
  assert.equal(r.a.item, low[0][0], "it names the weakest line, the one that sets the score");
  assert.ok(r.a.text.length > 40 && !/Build this up before you declare/.test(r.a.text), "each known line has its own way to raise it: " + r.a.text);
  assert.match(r.h, /Holding you back: /);
  assert.ok(r.h.includes(r.a.item));
});
test("party relationships are named with the way to build them", () => {
  const run = game(45);
  const t = run('(()=>{const f=VADV.find(x=>x[0].test("Party colleagues who back you"));const g=VADV.find(x=>x[0].test("Standing with your party’s leaders"));return JSON.stringify([f&&f[1],g&&g[1]])})()');
  const [a, b] = JSON.parse(t);
  assert.match(a, /People tab/); assert.match(a, /kept promise|keep your promises/);
  assert.match(b, /leaders/);
});
test("a candidate who meets every requirement gets no warning, and the advice never writes to the game", () => {
  const run = game(46);
  const r = JSON.parse(run('(()=>{const g0=JSON.stringify(G),r0=R,none=viabAdvice("seat"),h=viabAdviceH("seat","m");viabAdvice("gov");return JSON.stringify({none,h,same:g0===JSON.stringify(G)&&r0===R})})()'));
  assert.equal(r.none, null); assert.equal(r.h, ""); assert.equal(r.same, true);
});
