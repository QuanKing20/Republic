"use strict";
// A governor or president is held to account for the economy they preside over: job approval follows the economic mood, once.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s, data) => { if (data === undefined) return vm.runInContext(s, ctx); ctx.__qaData = JSON.parse(JSON.stringify(data)); try { return vm.runInContext(s, ctx); } finally { delete ctx.__qaData; } };
}
const ROOT = path.join(__dirname, "..", "desktop-preview");
function game(off) {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd: 5, nm: "Bal", start: "office", age: 50, se: "safe" }) + ");G.intro=0;MN.on=0;G.en=null;G.pub=[];G.off=" + off);
  return run;
}
// n quarters of a given economic mood in the player's jurisdiction, then the approval
const quarters = (run, n, mood) => run('(()=>{for(let i=0;i<' + n + ';i++){G.n.q++;G.S[G.home].mood=' + mood + ';G.n.mood=' + mood + ';econAppr()}return appr()})()');
test("a governor's approval falls in a bad economy and rises in a good one; a president is held more responsible", () => {
  const bad = quarters(game(1), 8, -2), good = quarters(game(1), 8, 2), flat = quarters(game(1), 8, 0);
  assert.equal(flat, 50);
  assert.ok(good - 50 >= 3 && 50 - bad >= 3, `governor: bad ${bad}, good ${good}`);
  const pb = quarters(game(2), 8, -2);
  assert.ok(50 - pb >= (50 - bad) * 1.4, `president ${pb} against governor ${bad}`);
});
test("legislators are not judged on the economy, and nothing is drawn from the random stream", () => {
  for (const off of [0, 3, -1]) assert.equal(quarters(game(off), 8, -2), 50, "office " + off);
  const run = game(1);
  const same = run('(()=>{const r0=R;G.n.q++;G.S[G.home].mood=-2;econAppr();return r0===R})()');
  assert.equal(same, true);
});
test("the election counts the economy once: the Public record term ignores the economic events", () => {
  const run = game(1);
  const before = run('pollEx("gov")[0][1]');
  quarters(run, 8, -2);
  assert.ok(run("appr()") < 50, "approval moved");
  assert.equal(run('pollEx("gov")[0][1]'), before, "the election's public-record term did not");
});
test("the text appears once a year and names the real unemployment rate", () => {
  const run = game(1);
  quarters(run, 8, -2);
  const t = JSON.parse(run("JSON.stringify(G.pub.filter(e=>e.k=='econ'&&e.t).map(e=>e.t))"));
  assert.equal(t.length, 2);
  assert.match(t[0], /economy of Ohio is weak: unemployment is [0-9.]+%/);
});
test("the Office screen names the economy among what moves approval", () => {
  const run = game(1);
  quarters(run, 10, -1.6);
  assert.match(run("officeStandingH((G.apH||[]).slice(-16),word())"), /What moves it: the economy −[0-9.]+/);
});
