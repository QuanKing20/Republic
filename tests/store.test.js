"use strict";
// Where saves live (BL-040): IndexedDB first, localStorage fallback, older saves still load, failures are visible and recoverable.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness");
const wait = ms => new Promise(r => setTimeout(r, ms));
function fakeIdb(opt = {}) {
  const data = opt.data || {};
  return { data, open() { const r = {}; setTimeout(() => { r.result = { createObjectStore() {}, onversionchange: null, transaction() { const tx = { objectStore() { return {
    put(v, k) { setTimeout(() => { if (opt.failPut) { tx.error = new Error("QuotaExceededError"); tx.onerror && tx.onerror(); return; } data[k] = v; tx.oncomplete && tx.oncomplete(); }, 1); },
    get(k) { const q = {}; setTimeout(() => { q.result = data[k]; q.onsuccess && q.onsuccess(); }, 1); return q; } }; } }; return tx; } };
    r.onupgradeneeded && r.onupgradeneeded(); r.onsuccess && r.onsuccess(); }, 1); return r; } };
}
const fresh = (opt) => { const g = newGame("OH", "D", 7); if (opt) g.ctx.indexedDB = fakeIdb(opt); return g; };

test("with a browser database the save goes there, the slot description stays in localStorage, and a reload gives the identical game", async () => {
  const g = fresh({}); g.run("tick(1);tick(1)"); const before = g.run("saveText()");
  g.run("sv('A',1)"); await wait(40);
  assert.equal(g.ctx.indexedDB.data.A, before, "the whole game is in the database");
  assert.equal(g.store.rpwA, "db"); assert.ok(g.store.rpmA, "the menu can still describe the slot"); assert.ok(!g.store.rpsA, "no second copy eating the 5 MB quota");
  g.run("tick(1)"); g.run("ld('A')"); await wait(40);
  assert.equal(g.run("saveText()"), before, "loading gives back exactly the saved game");
  assert.match(g.run("sgNote()"), /browser database/);
});
test("a save made by an older version (localStorage only) still loads, and the next save moves it to the database", async () => {
  const g = fresh({}); const old = g.run("saveText()"); g.store.rps1 = old; g.store.rpm1 = JSON.stringify(g.run("metaOf()"));
  assert.ok(g.run("slotMeta('1')") && !g.run("slotMeta('1')").bad, "the old slot is listed");
  g.run("tick(1)"); g.run("ld('1')"); await wait(30); assert.equal(g.run("saveText()"), old);
  g.run("sv('1',1)"); await wait(40); assert.equal(g.store.rpw1, "db"); assert.ok(!g.store.rps1, "the old copy is gone once the new one is safe"); assert.ok(g.ctx.indexedDB.data["1"]);
});
test("when the database refuses a write the save falls back to localStorage and loads from there", async () => {
  const g = fresh({ failPut: true }); const t = g.run("saveText()"); g.run("sv('2',1)"); await wait(40);
  assert.equal(g.store.rpw2, "ls"); assert.equal(g.store.rps2, t); g.run("tick(1)"); g.run("ld('2')"); await wait(30); assert.equal(g.run("saveText()"), t);
});
test("when nothing can store the save, the player is told on every screen, can export, and the warning clears after a good save", async () => {
  const g = fresh(); let full = true; const real = g.ctx.localStorage;
  g.ctx.localStorage = { getItem: k => real.getItem(k), setItem: (k, v) => { if (full && /^rps[A0-9]/.test(k)) { const e = new Error("quota"); e.name = "QuotaExceededError"; throw e; } real.setItem(k, v); } };
  g.run("sv('A',1)"); await wait(10);
  assert.ok(g.run("SG.err"), "the failure is recorded, not swallowed"); assert.match(g.run("sgAlert()"), /not being saved/); assert.match(g.run("sgAlert()"), /Export file now/);
  g.run("tab='Office';render0()"); assert.match(g.els.app.innerHTML, /not being saved/, "shown on the game screen");
  g.run("sv('A',1)"); await wait(10); assert.ok(g.run("SG.err"), "a second failure keeps the warning");
  full = false; g.run("sv('A',1)"); await wait(10); assert.equal(g.run("SG.err"), null); assert.equal(g.run("sgAlert()"), "");
});
test("rapid saves are written one at a time and the newest wins", async () => {
  const g = fresh({}); g.run("sv('A',1)"); g.run("tick(1)"); const mid = g.run("saveText()"); g.run("sv('A',1)"); g.run("tick(1)"); const last = g.run("saveText()"); g.run("sv('A',1)");
  await wait(80); assert.equal(g.ctx.indexedDB.data.A, last, "the database ends with the newest game, not the one in the middle"); assert.notEqual(mid, last);
});
