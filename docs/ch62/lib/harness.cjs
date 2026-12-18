"use strict";
// Candidate harness: identical fake-DOM/VM contract to tests/harness.js, reading only the built candidate src dir.
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const { HARNESS_ORDER } = require("../build.cjs");
const ROOT = path.resolve(__dirname, "../../..");
function candidateSrcDir(arm) {
  const baseDir = arm === "ct" ? "docs/ch60/candidate/ct" : `docs/ch62/candidate/${arm}`;
  const dir = path.join(ROOT, baseDir, "src");
  if (!fs.existsSync(dir)) throw Error("Candidate build missing for arm " + arm + "; run node docs/ch62/build.cjs");
  return dir;
}
function loadCandidate(arm, skip) {
  const srcDir = candidateSrcDir(arm);
  const store = {}, els = {};
  const el = id => els[id] || (els[id] = { id, value: "", innerHTML: "", style: {} });
  const ctx = vm.createContext({
    document: { getElementById: el }, console, Date, Math, JSON, URLSearchParams,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
  });
  const skipSet = new Set(Array.isArray(skip) ? skip : []);
  for (const f of HARNESS_ORDER) {
    if (skipSet.has(f)) continue;
    // Mirror the real page: assets/portraits/index.js is loaded before pface.js (CH32 precedent).
    // CH62_NO_PLIB=1 reproduces the CH49 Node harness (no portrait catalog) for the C bridge only.
    if (f === "pface" && process.env.CH62_NO_PLIB !== "1") vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"), "utf8"), ctx, { filename: "assets/portraits/index.js" });
    vm.runInContext(fs.readFileSync(path.join(srcDir, f + ".js"), "utf8"), ctx, { filename: f + ".js" });
  }
  function run(code, data) {
    if (arguments.length === 1) return vm.runInContext(code, ctx);
    if (Object.hasOwn(ctx, "__qaData")) throw Error("Nested QA data binding");
    const json = JSON.stringify(data); if (typeof json !== "string") throw Error("QA binding must be JSON data");
    ctx.__qaData = JSON.parse(json);
    try { return vm.runInContext(code, ctx); } finally { delete ctx.__qaData; }
  }
  run('$("st").value="OH"');
  return { ctx, run, els, store, el, arm };
}
function candidateNewGame(arm, st = "OH", pt = "D", seed = 42, skip) {
  const g = loadCandidate(arm, skip);
  g.el("st").value = st; g.el("pt").value = pt; g.el("sd").value = String(seed);
  g.el("nm").value = "Tester"; g.el("ix").value = pt === "D" ? "-45" : "45";
  g.run("newGame()");
  return g;
}
module.exports = { candidateSrcDir, loadCandidate, candidateNewGame };
