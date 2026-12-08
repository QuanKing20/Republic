// Baseline law (#169 PT-008): every state starts under its real, sourced tax and wage law.
// Research: docs/research/baseline-law.md. Data: docs/research/baseline-law-data.json (embedded in src/baseline.js).
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const { newGame } = require("./harness.js");
const J = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "docs/research/baseline-law-data.json"), "utf8")).states;
const q = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));

test("embedded table matches the sourced research data for all 50 states", () => {
  const g = newGame("OH", "D", 42), ids = Object.keys(J);
  assert.equal(ids.length, 50);
  const t = q(g, "BLD");
  for (const id of ids) {
    const s = J[id], r = t[id];
    assert.ok(r, id);
    assert.deepEqual(r[1], s.inc.brackets.map(b => [b[0], b[1]]), id + " brackets");
    assert.equal(r[2], s.inc.stdDeduction, id + " deduction");
    assert.equal(r[3], s.corpTop, id + " corporate");
    assert.equal(r[4], s.salesState, id + " sales");
    assert.equal(r[5], s.propEffective, id + " property");
    assert.equal(r[6], s.minWageState, id + " wage");
  }
});

test("a new world starts under each state's own law, not one shared default", () => {
  const g = newGame("OH", "D", 42), S = q(g, "Object.fromEntries(Object.values(G.S).map(s=>[s.id,{tx:s.tx,mw:s.mw,bl:s.bl}]))");
  assert.equal(Object.keys(S).length, 50);
  for (const id in S) {
    assert.ok(S[id].mw >= 7.25, id + " minimum wage may not be below the federal floor");
    assert.ok(S[id].bl && S[id].bl.mw === S[id].mw, id + " law record agrees with the model");
  }
  assert.equal(S.TX.tx.inc, 0); assert.equal(S.FL.tx.inc, 0); assert.equal(S.WA.tx.inc, 0);
  for (const id of ["AK", "DE", "MT", "NH", "OR"]) assert.equal(S[id].tx.sal, 0, id + " has no state sales tax");
  assert.equal(S.CA.mw, 16.9); assert.equal(S.WA.mw, 17.13); assert.equal(S.AL.mw, 7.25); assert.equal(S.MS.mw, 7.25);
  assert.equal(S.CA.bl.top, 13.3); assert.equal(S.IL.bl.k, "f"); assert.equal(S.TX.bl.k, "n");
  assert.ok(new Set(Object.values(S).map(s => s.tx.inc)).size > 20, "income tax must differ across states");
  assert.ok(new Set(Object.values(S).map(s => s.mw)).size > 15, "wage floors must differ across states");
  assert.ok(S.CA.tx.inc > S.TX.tx.inc && S.NY.tx.inc > S.TX.tx.inc);
});

test("the random stream is unchanged, so every other seeded system still draws the same numbers", () => {
  const g = newGame("OH", "D", 42);
  assert.equal(g.run(`JSON.stringify(["AL","OH","TX","WY"].map(id=>{const s=G.S[id];return [id,+s.pb.toFixed(6),+s.w.toFixed(4),+s.risk.toFixed(6)]}))+" "+rnd().toFixed(8)`),
    '[["AL",3.005519,58.797,0.669734],["OH",2.34514,60.9215,0.331922],["TX",4.676733,60.9916,0.809917],["WY",3.079314,58.6815,0.043318]] 0.76623191');
});

test("average income-tax rate rises with income under graduated schedules and is zero without a wage tax", () => {
  const g = newGame("OH", "D", 42);
  assert.ok(q(g, 'blAvg("CA",250000)') > q(g, 'blAvg("CA",30000)'));
  assert.ok(q(g, 'blAvg("NY",500000)') > q(g, 'blAvg("NY",75000)'));
  assert.equal(q(g, 'blAvg("IL",30000)'), 4.95, "a flat tax with no deduction is the same at every income");
  assert.equal(q(g, 'blAvg("TX",1e6)'), 0); assert.equal(q(g, 'blAvg("WA",1e6)'), 0);
  assert.equal(q(g, 'blAvg("CO",15000)'), 0, "income under the standard deduction owes nothing");
  assert.ok(Math.abs(q(g, 'blTax([[10,0],[20,1000]],2000)') - 300) < 1e-9, "marginal brackets, not a cliff");
});

test("nothing is invented: no enacted laws, no lawbook entries, and the card says what the statutes are", () => {
  const g = newGame("OH", "D", 42);
  assert.equal(q(g, "G.S[G.home].laws.length"), 0);
  g.run("tab='Laws';render()"); const h = g.el("app").innerHTML;
  assert.ok(h.includes("Law in force when the game began") && h.includes("Graduated income tax") && !/NaN|undefined/.test(h));
  const g2 = newGame("TX", "R", 5); g2.run("tab='Laws';render()"); const h2 = g2.el("app").innerHTML;
  assert.ok(h2.includes("No tax on wage income") && h2.includes("6.25% state rate") && h2.includes("federal floor of $7.25"));
});

test("saves from before the baseline record load unchanged and render without it", () => {
  const g = newGame("OH", "D", 42);
  g.run("delete G.S.OH.bl");
  assert.equal(g.run("blCardH(G.S.OH)"), "");
  g.run("tab='Laws';render()"); assert.ok(!/undefined|NaN/.test(g.el("app").innerHTML));
  const before = q(g, "G.S.OH.tx"); g.run("loadText(JSON.stringify(G))");
  assert.deepEqual(q(g, "G.S.OH.tx"), before);
});

test("the real wage floors and tax structure do not break eight years of idle simulation", () => {
  const g = newGame("CA", "D", 9);
  for (let i = 0; i < 32; i++) g.run("tick(1);G.inbox=[];G.cap=4");
  const r = q(g, "Object.values(G.S).map(s=>({id:s.id,u:s.u,rev:rev(s),res:s.res,mw:s.mw}))");
  for (const s of r) {
    assert.ok(Number.isFinite(s.u) && s.u >= 2.2 && s.u <= 16, s.id + " unemployment " + s.u);
    assert.ok(Number.isFinite(s.rev) && s.rev > 0 && Number.isFinite(s.res), s.id + " finances");
    assert.ok(s.mw >= 7.25 && s.mw < 40, s.id + " wage " + s.mw);
  }
  assert.ok(Math.max(...r.map(s => s.u)) < 12, "no state in a baseline-law world should be in a depression after eight idle years");
});
