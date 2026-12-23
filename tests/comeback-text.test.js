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


test("twelve years out of office: no two consecutive opening paragraphs match, and the last move and the reason are named", () => {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd: 831, nm: "Out", start: "office", age: 35 }) + ");G.intro=0;MN.on=0;G.off=-1;G.run='none';syncSeat();G.me.car=(G.me.car||[]).concat([{q:0,t:'Lost the 2028 race for U.S. House'}]);G.me.lost=1;var __O=[],__s=new Set()");
  for (let q = 0; q < 48; q++) run(`tick(1);for(const it of G.inbox){if(it.t&&/Rebuild/.test(it.t)&&!__s.has(it.id)){__s.add(it.id);__O.push(String(it.body).split("\\n")[0]);if(it.st=="open"&&it.opts&&it.opts.length){try{inboxAct(it.id,it.opts[0].id)}catch(e){}}}}`);
  const L = JSON.parse(run("JSON.stringify(__O)"));
  assert.ok(L.length >= 8, "enough episodes: " + L.length);
  for (let i = 1; i < L.length; i++) assert.notEqual(L[i].replace(/\d+ years?/g, "N"), L[i - 1].replace(/\d+ years?/g, "N"), "back-to-back repeat at " + i + ": " + L[i]);
  assert.ok(L.some(x => /Last time you chose to /.test(x)), "the last move is named");
  assert.ok(L.slice(0, 2).some(x => /You lost the 2028 race for U\.S\. House\./.test(x)), "the reason is named early: " + JSON.stringify(L.slice(0, 2)));
  assert.ok(L.every(x => !/\. voters /.test(x)), "sentences start with a capital");
});
