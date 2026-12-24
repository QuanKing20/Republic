"use strict";
// The computer-run Vice President: chosen with each President, optional in saves, never created by loading, breaks ties and succeeds.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s, data) => { if (data === undefined) return vm.runInContext(s, ctx); ctx.__qaData = JSON.parse(JSON.stringify(data)); try { return vm.runInContext(s, ctx); } finally { delete ctx.__qaData; } };
}
const ROOT = path.join(__dirname, "..", "desktop-preview");


const setup = sd => { const run = runtime(ROOT); run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd, nm: "VP", start: "office", age: 35 }) + ");G.intro=0;MN.on=0"); return run; };
test("a new game has a Vice President of the President's party, and a new President brings a new one", () => {
  const run = setup(42);
  const a = JSON.parse(run("JSON.stringify({vp:vpOf().id,p:vpOf().p,pp:G.prs.p,pres:G.prs.id,age:ageOf(vpOf()),name:vpName()})"));
  assert.equal(a.p, a.pp); assert.ok(a.age >= 35, "constitutional minimum age: " + a.age); assert.match(a.name, /^Vice President /);
  // The change of President is made directly, by the same call an election uses, so the check does not depend on seed luck.
  run('setExec("pres",mkExec("President",G.prs.p=="D"?"R":"D",h0().lean),"test")');
  run("for(let q=0;q<4;q++)tick(1)");
  const b = JSON.parse(run("JSON.stringify({vp:vpOf().id,p:vpOf().p,pp:G.prs.p,pres:G.prs.id})"));
  assert.notEqual(b.pres, a.pres, "the President changed"); assert.notEqual(b.pp, a.pp, "to the other party"); assert.notEqual(b.vp, a.vp); assert.equal(b.p, b.pp);
});
test("when the President dies the Vice President is the one who takes the oath, and a new Vice President is chosen", () => {
  const run = setup(9);
  const r = JSON.parse(run(`(()=>{const old=G.prs,v=vpOf(),q0=G.n.q;old.birthYear=Y0()-99;let died=false;for(const q of [0,1,2,3,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23]){G.n.q=q;presExit();if(G.prs!==old){died=true;break}}G.n.q=q0;
    return JSON.stringify({died,same:G.prs===v,newVp:!!vpOf()&&vpOf()!==v&&vpOf().p===G.prs.p})})()`));
  assert.ok(r.died && r.same && r.newVp, JSON.stringify(r));
});
test("an older save without a Vice President loads untouched, then gets one on the first quarter and saves and reloads", () => {
  const run = setup(5);
  run("for(let q=0;q<6;q++)tick(1)");
  // the shape of a save made before the Vice President existed
  run("delete G.pool[G.vp];delete G.vp");
  const text = run("saveText()");
  const run2 = runtime(ROOT); run2("render=()=>{};startFresh()");
  assert.equal(run2("loadText(" + JSON.stringify(text) + ")"), true);
  assert.equal(run2("G.vp===undefined"), true, "loading creates nobody");
  assert.equal(run2("saveText()"), text, "load then save is byte-identical");
  run2("tick(1)"); assert.equal(run2("!!vpOf()"), true);
  const t2 = run2("saveText()"), run3 = runtime(ROOT); run3("render=()=>{};startFresh()");
  assert.equal(run3("loadText(" + JSON.stringify(t2) + ")"), true); assert.equal(run3("vpOf().nm"), run2("vpOf().nm"));
  run3("for(let q=0;q<6;q++)tick(1)"); assert.equal(run3("!!vpOf()"), true);
});
