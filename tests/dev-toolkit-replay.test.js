"use strict";
// Deterministic replay: a fresh context every run, a stable signature, a negative control on the fixed tree, and a
// minimiser that keeps the signature while dropping steps that do not matter.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { boot, runSequence, capture, normalizeSignature } = require("../tools/dev/replay");
const { minimize } = require("../tools/dev/replay-minimize");

function miniTree(src) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "replay-"));
  fs.mkdirSync(path.join(dir, "src"));
  fs.writeFileSync(path.join(dir, "index.html"), '<html><script src="src/game.js"></script></html>');
  fs.writeFileSync(path.join(dir, "src", "game.js"), src);
  return dir;
}
// The defect only shows at the end of three real steps, so a shortened sequence must stop failing: that is what makes
// minimisation meaningful rather than an oracle that reports the same signature for any input.
const BUGGY = "var state={n:0},log=[];\nfunction step(){ state.n++ }\nfunction note(){ log.push(1) }\nfunction total(){ return state.n===3 ? 0 : state.n }";
const FIXED = "var state={n:0},log=[];\nfunction step(){ state.n++ }\nfunction note(){ log.push(1) }\nfunction total(){ return state.n }";
const scenario = {
  id: "mini", class: "synthetic", setup: true,
  steps: [{ id: "n1", run: "note()" }, { id: "a", run: "step()" }, { id: "n2", run: "note()" }, { id: "b", run: "step()" }, { id: "c", run: "step()" }],
  expect: "state.n===3 && total()!==3 ? 'SIG:three-steps-do-not-add-up' : null",
};

test("the real game boots from its own index.html with no missing script", () => {
  const root = path.resolve(__dirname, ".."), g = boot(root);
  assert.deepEqual(g.missing, [], "every script that index.html lists exists");
  assert.ok(g.loaded.length >= 50, "the whole game is loaded");
  assert.equal(typeof g.ctx.newGame, "function", "the game API is live in the context");
  g.run('newGame({st:"OH",pt:"D",sd:4,ix:-45,nm:"Tester"})');
  assert.equal(g.run("G.me.nm"), "Tester", "the game state is readable through the context");
  assert.equal(g.run("G.n.q"), 0, "a new game starts at quarter 0, before the first tick");
});

test("two runs from fresh contexts give the same state, so a replay is deterministic", () => {
  const root = path.resolve(__dirname, "..");
  const code = 'newGame({st:"OH",pt:"D",sd:9,ix:-45,nm:"Tester"});for(let i=0;i<4;i++)tick();G.n.q+"|"+G.nlaws.length+"|"+Math.round(G.S[G.home].u*1000)';
  const a = boot(root).run(code), b = boot(root).run(code);
  assert.equal(a, b, "the seeded simulation is reproducible across contexts");
});

test("the bug reproduces on the old tree and the negative control passes on the fixed one", () => {
  const bad = miniTree(BUGGY), good = miniTree(FIXED);
  const onBad = runSequence(scenario, { root: bad }), onGood = runSequence(scenario, { root: good });
  assert.equal(onBad.signature, "SIG:three-steps-do-not-add-up");
  assert.equal(onGood.signature, null, "the fixed tree does not fail");
  assert.equal(runSequence(scenario, { root: bad }).signature, onBad.signature, "the signature is stable");
});

test("capture records the source hash, reports stability, and refuses to call a pass a failure", () => {
  const bad = miniTree(BUGGY), good = miniTree(FIXED);
  const c = capture(scenario, { root: bad });
  assert.equal(c.stable, true);
  assert.match(c.srcHash, /^[0-9a-f]{20}$/);
  assert.equal(c.runs, 2);
  const ok = capture(scenario, { root: good });
  assert.equal(ok.signature, null);
  assert.equal(ok.stable, false, "a passing sequence is not a stable failure");
});

test("minimisation keeps the signature and drops the steps that do not matter", async () => {
  const bad = miniTree(BUGGY), ids = scenario.steps.map(s => s.id);
  assert.deepEqual(runSequence(scenario, { root: bad, stepIds: ["a", "b"] }).signature, null, "two steps do not fail");
  const r = await minimize(ids, seq => runSequence(scenario, { root: bad, stepIds: seq }).signature, { maxRuns: 80 });
  assert.equal(r.status, "reproduced");
  assert.deepEqual(r.actions, ["a", "b", "c"], "the two noise steps are dropped and the three real steps stay");
  assert.deepEqual(ids, ["n1", "a", "n2", "b", "c"], "the caller's sequence is not changed");
  assert.equal(r.actions.length < ids.length, true);
});

test("a throwing step becomes a stable error signature with a source frame", () => {
  const bad = miniTree(BUGGY + "\nfunction bang(){ throw new Error(\"1234567 tokens\") }");
  const s = { id: "boom", class: "synthetic", steps: [{ id: "go", run: "bang()" }], expect: "null" };
  const one = runSequence(s, { root: bad }), two = runSequence(s, { root: bad });
  assert.equal(one.signature, two.signature, "the error signature is stable");
  assert.match(one.signature, /^ERR:Error:# tokens/);
  assert.match(one.signature, /game\.js:5/);
});

test("signature normalisation removes checkout paths and long numbers but keeps the shape", () => {
  assert.equal(normalizeSignature("Error at D:\\work\\repo\\src\\a.js:12:7 99999"), "Error at a.js:12:7 #", "the checkout path is dropped, the file and line stay");
  assert.equal(normalizeSignature(" at (src/a.js:3:4)"), "at src/a.js:3:4");
  assert.equal(normalizeSignature("SIG:small(2 of 2)"), "SIG:small(2 of 2)", "short numbers are meaningful and stay");
});

test("an expect that returns something other than a string is refused, not treated as a pass", () => {
  const bad = miniTree(FIXED);
  const s = { id: "bad-expect", class: "synthetic", steps: [{ id: "a", run: "step()" }], expect: "42" };
  assert.match(runSequence(s, { root: bad }).signature, /^ERR:Error:expect must return a string or null/);
});

test("an incomplete replay tree cannot be reported as a stable failure",()=>{
  const root=miniTree(FIXED);
  try {
    fs.unlinkSync(path.join(root,"src/game.js"));
    assert.throws(()=>capture(scenario,{root}),/Missing replay script/);
    assert.throws(()=>require("../tools/dev/replay").materialize(root,"--help"),/commit ID/);
  } finally {fs.rmSync(root,{recursive:true,force:true})}
});
