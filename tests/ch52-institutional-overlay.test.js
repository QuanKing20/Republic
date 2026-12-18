// CH52: the institutional comparison overlay is default-off, scoped, presentation-only, and its law statuses have no severity precedence.
const test = require("node:test"), assert = require("node:assert"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const dir = path.join(__dirname, "..", "tools", "qa", "ch52");
const js = fs.readFileSync(path.join(dir, "ch52.js"), "utf8"), css = fs.readFileSync(path.join(dir, "ch52.css"), "utf8");
function load(search = "") {
  const dataset = {}, ctx = { document: { documentElement: { dataset, removeAttribute: k => delete dataset[k.replace("data-", "")] } }, URLSearchParams, location: { search }, addEventListener() {}, G: { n: { q: 20 }, home: "OH" }, qlab: n => "Q" + n, console };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(js, ctx);
  return { CH52: ctx.window.CH52, dataset };
}
const L = (st, items) => ({ st, items: items.map(i => (typeof i === "string" ? { st: i, out: {} } : { out: {}, ...i })) });
test("default off: no query leaves the page untouched; ?ch52=on enables it", () => {
  assert.equal(load().CH52.on(), false);
  assert.equal(load("?ch52=on").CH52.on(), true);
  assert.equal(load("?ch52=0").CH52.on(), false);
});
test("every CSS rule is scoped to html[data-ch52=on]", () => {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter(l => l.trim() && !l.trim().startsWith("@media") && l.includes("{"));
  assert.ok(rules.length > 10);
  for (const r of rules) assert.match(r.replace(/^@media[^{]*\{/, ""), /^html\[data-ch52="on"\]/, r.slice(0, 80));
});
test("the overlay never writes state or draws random numbers", () => {
  assert.doesNotMatch(js.replace(/\/\/.*$/gm, ""), /\brnd\s*\(|Math\.random|\bG\.[A-Za-z_.\[\]]+\s*=[^=]|\bG\s*=[^=]/);
});
test("a partly suspended or partly struck law is Mixed, not the most severe status", () => {
  const { CH52 } = load();
  const a = L("active", ["active", "enj", "pending"]);
  assert.deepEqual(CH52.lawCats(a), ["inforce", "sched", "susp"]);
  assert.equal(CH52.lawBadge(a, CH52.lawCats(a)), "Mixed · 1 in force, 1 scheduled, 1 suspended");
  const b = L("active", [{ st: "void", blk: [{ m: "void" }] }, "active"]);
  assert.deepEqual(CH52.lawCats(b), ["inforce", "struck"]);
  assert.equal(CH52.lawBadge(L("active", ["enj", "enj"]), ["susp"]), "Suspended");
});
test("court strikes, repeals and expiries are told apart", () => {
  const { CH52 } = load();
  const struck = L("struck", [{ st: "void", blk: [{ m: "void" }] }]);
  assert.equal(CH52.itemCat(struck, struck.items[0]), "struck");
  assert.equal(CH52.itemWhy(struck, struck.items[0]), "struck down by a court");
  const rep = L("repealed", [{ st: "void" }, { st: "ended", rep: 1 }]);
  assert.deepEqual(rep.items.map(i => CH52.itemCat(rep, i)), ["repealed", "repealed"]);
  assert.equal(CH52.itemWhy(rep, rep.items[0]), "canceled by repeal");
  const exp = L("active", [{ st: "ended", end: 18 }, { st: "ended", out: { superseded: 1 } }, { st: "done" }]);
  assert.deepEqual(exp.items.map(i => CH52.itemWhy(exp, i)), ["expired Q18", "replaced by a later provision", "carried out"]);
  assert.deepEqual(exp.items.map(i => CH52.itemCat(exp, i)), ["ended", "ended", "ended"]);
});
test("production sources and the V8.4 package tooling are not edited by this lane", () => {
  const { execFileSync } = require("node:child_process");
  let base; try { base = execFileSync("git", ["merge-base", "HEAD", "08f66e3f02497f8b4f6b5b552387d9db3cb3c309"], { encoding: "utf8" }).trim(); } catch (e) { return; }
  const changed = execFileSync("git", ["diff", "--name-only", base], { encoding: "utf8" }).split("\n").filter(Boolean);
  const bad = changed.filter(f => /^(src\/|index\.html$|tools\/qa\/comparison-v8_4\/)/.test(f));
  assert.deepEqual(bad, []);
});
