"use strict";
// Loads the shipped game (desktop-preview/index.html, exactly its script list) into the same {run} shape tests/harness.js returns,
// so the scripted players in this folder can drive the build the owner actually plays.
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function previewLoader(root) {
  root = path.resolve(root || path.join(__dirname, "..", "..", "..", "desktop-preview"));
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !["src/main.js", "src/install.js"].includes(f));
  const src = new Map(files.map(f => [f, fs.readFileSync(path.join(root, f), "utf8")]));
  return function load() {
    const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
    const store = {}, els = {}, el = id => els[id] || (els[id] = { id, value: "", innerHTML: "", style: {}, dataset: {}, classList: node.classList, firstElementChild: null, setAttribute: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] });
    const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" },
      document: { documentElement: node, body: node, addEventListener: noop, getElementById: el, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) },
      localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
      setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
    ctx.window = ctx;
    for (const f of files) vm.runInContext(src.get(f), ctx, { filename: f });
    vm.runInContext("render0=function(){};render=function(){}", ctx);
    function run(code, data) {
      if (arguments.length === 1) return vm.runInContext(code, ctx);
      ctx.__qaData = JSON.parse(JSON.stringify(data));
      try { return vm.runInContext(code, ctx); } finally { delete ctx.__qaData; }
    }
    return { ctx, run, els, store, el };
  };
}
module.exports = { previewLoader };
