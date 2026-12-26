"use strict";
// Guard: the game must agree with tests/facts/real-world-facts.json; every fact needs a source and a review date, none may be past it, and listed known gaps must still be gaps.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s, data) => { if (data === undefined) return vm.runInContext(s, ctx); ctx.__qaData = JSON.parse(JSON.stringify(data)); try { return vm.runInContext(s, ctx); } finally { delete ctx.__qaData; } };
}
const ROOT = path.join(__dirname, "..", "desktop-preview");
const DOC = JSON.parse(fs.readFileSync(path.join(__dirname, "facts", "real-world-facts.json"), "utf8"));
const TODAY = process.env.FACTS_TODAY || new Date().toISOString().slice(0, 10);
const gap = id => DOC.knownGaps.some(g => id === g || (g.endsWith(".") && id.startsWith(g)));
const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d));

test("every fact has an id, a check, a value, an https source, a valid date and a review date after it", () => {
  const ids = new Set();
  for (const f of DOC.facts) {
    assert.ok(f.id && !ids.has(f.id), "unique id " + f.id); ids.add(f.id);
    assert.ok(f.what && f.check && typeof f.value === "number" && typeof f.tol === "number", f.id + " needs what, check, value, tol");
    assert.match(f.source || "", /^https:\/\/[^ ]+\.[^ ]+/, f.id + " needs a source link");
    assert.ok(isDate(f.asOf) && isDate(f.reviewBy) && f.reviewBy > f.asOf, f.id + " needs asOf and a later reviewBy");
  }
  for (const s of DOC.simplifications) assert.ok(s.id && s.what && (s.reason || "").length > 15, "simplification " + s.id + " needs a reason");
});
test("no fact is past its review date", () => {
  const stale = DOC.facts.filter(f => f.reviewBy < TODAY).map(f => f.id);
  assert.deepEqual(stale, [], "re-check these against their source and move reviewBy: " + stale.join(", "));
});
test("known gaps name real facts and are not stale entries", () => {
  for (const g of DOC.knownGaps) assert.ok(DOC.facts.some(f => f.id === g || (g.endsWith(".") && f.id.startsWith(g))), "known gap " + g + " matches no fact");
});
test("the game agrees with every fact (except listed known gaps, which must still disagree)", () => {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd: 31, nm: "Bal", start: "office", age: 40, se: "comp" }) + ")");
  const wrong = [], fixed = [];
  for (const f of DOC.facts) {
    const got = run("(" + f.check + ")"), ok = typeof got === "number" && Math.abs(got - f.value) <= f.tol + 1e-9;
    if (gap(f.id)) { if (ok) fixed.push(f.id); } else if (!ok) wrong.push(f.id + ": game " + got + ", source " + f.value);
  }
  assert.deepEqual(wrong, [], "game disagrees with its source");
  assert.deepEqual(fixed, [], "these now agree; remove them from knownGaps");
});
