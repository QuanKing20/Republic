// Loads the CH56 comparison build (not the production src tree) into a Node context. The production harness is untouched.
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const { build, ROOT } = require("../tools/ch56/build.js");
let DIR = null;
function buildDir() { if (!DIR) { DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ch56-")); build(DIR); } return DIR; }
// Same script order as the production harness, with the two overlay files inserted after exview.
const prodOrder = JSON.parse(/const ORDER = (\[[^\]]*\])/.exec(fs.readFileSync(path.join(ROOT, "tests", "harness.js"), "utf8"))[1]);
const ORDER = prodOrder.flatMap(f => f === "exview" ? ["exview", "raceview", "deskview"] : [f]);
function load(dir, order) {
  const store = {}, els = {};
  const el = id => els[id] || (els[id] = { id, value: "", innerHTML: "", style: {} });
  const ctx = vm.createContext({ document: { getElementById: el }, console, Date, Math, JSON, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } });
  for (const f of order) vm.runInContext(fs.readFileSync(path.join(dir, "src", f + ".js"), "utf8"), ctx, { filename: f + ".js" });
  const run = code => vm.runInContext(code, ctx); run('$("st").value="OH"');
  return { ctx, run, els, store, el };
}
function newGame(st = "OH", pt = "D", seed = 21, useBuild = true) {
  const g = useBuild ? load(buildDir(), ORDER) : load(ROOT, prodOrder);
  g.el("st").value = st; g.el("pt").value = pt; g.el("sd").value = String(seed); g.el("nm").value = "Tester"; g.el("ix").value = pt === "D" ? "-45" : "45";
  g.run("newGame()"); return g;
}
module.exports = { newGame, buildDir, ORDER, prodOrder };
