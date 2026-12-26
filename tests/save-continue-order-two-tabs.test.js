"use strict";
// CH151 #637: two live tabs saved different slots in the same millisecond with identical visible labels.
// Each tab only saw its own archive labels, so both metadata got the same continueOrder and Continue
// picked the older slot 1. A shared order counter in localStorage orders saves across tabs.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const menu = fs.readFileSync(path.join(__dirname, "..", "desktop-preview", "src", "menu.js"), "utf8");
function tab(shared, now, opts = {}) {
  const metas = opts.metas || {};
  const c = vm.createContext({
    SB: { enabled: opts.enabled !== false, metas }, slotMeta: k => metas[k],
    G: { me: { nm: "Test" }, home: "OH", p: "D" }, OFF: () => "Office", ageFor: () => 45, appr: () => 50, dt: () => "Q1",
    Date: { now: () => now },
    localStorage: opts.noStorage ? undefined : { getItem: k => (k in shared ? shared[k] : null), setItem: (k, v) => { shared[k] = String(v) } }
  });
  vm.runInContext(menu.slice(menu.indexOf("function metaOf()"), menu.indexOf("function metaPort(")) +
    menu.slice(menu.indexOf("function bestSlot()"), menu.indexOf("const mbtn=")), c);
  return { metas, record: () => c.metaOf(), best: () => c.bestSlot()?.[0], order: m => c.desktopSaveOrder ? c.desktopSaveOrder(m) : (m.continueOrder ?? m.ts) };
}
const FIXED = 1797688800000;
const order = m => m.continueOrder ?? m.ts;
test("two tabs saving different slots in the same millisecond order by save request", () => {
  const shared = {};
  // Both tabs still show the same archived autosave label from the shared profile.
  const a = tab(shared, FIXED, { metas: { A: { ts: FIXED } } }), b = tab(shared, FIXED, { metas: { A: { ts: FIXED } } });
  const first = a.record();
  a.metas["1"] = first;
  const second = b.record();
  b.metas["2"] = second;
  assert.equal(first.ts, second.ts, "both saves have the same visible timestamp");
  assert.ok(order(second) > order(first), `slot 2 must rank after slot 1: ${order(first)} vs ${order(second)}`);
  const reopened = tab({}, FIXED, { metas: { "1": first, "2": second } });
  assert.equal(reopened.best(), "2", "Continue picks the slot saved second");
});
test("tabs keep their old local ordering when localStorage is unavailable", () => {
  const a = tab({}, FIXED, { noStorage: true, metas: { A: { ts: FIXED } } });
  const one = a.record();
  const two = a.record();
  assert.ok(order(two) > order(one), "local consecutive saves still rank in order");
});
test("localStorage keeps its original metadata: no continueOrder outside the browser store", () => {
  const metas = {};
  const legacy = tab({}, 5000, { metas, enabled: false });
  const m = legacy.record();
  assert.equal(m.continueOrder, undefined, "plain localStorage saves do not carry continueOrder");
});
