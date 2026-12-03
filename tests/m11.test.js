const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (seed = 21, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); return g; };
const tickN = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1)"); };
const share = (g, ch) => g.run(`(()=>{const a=${ch};return a.filter(m=>m.p=="D").length/a.length})()`);

test("M11 load safety: a malformed or damaged save never replaces the current career", () => {
  const g = fresh(3); tickN(g, 3); const before = g.run("saveText()"), q = g.run("G.n.q");
  const good = JSON.parse(before);
  const bad = [
    "not json at all", "{}", '{"v":10,"G":{"S":{},"leg":[],"n":{}}}',
    JSON.stringify({ ...good, G: { ...good.G, me: null } }),                         // passes the old shallow check, crashes in the init code
    JSON.stringify({ ...good, G: { ...good.G, leg: "x" } }),
    JSON.stringify({ ...good, G: { ...good.G, n: { ...good.G.n, q: "soon" } } }),
    JSON.stringify({ ...good, G: { ...good.G, cap: null } }),
    JSON.stringify({ ...good, G: { ...good.G, ex: { broken: true }, ct: 5, sx: { st: 7, biz: null } } }), // breaks later initialisers
  ];
  for (const t of bad) { assert.equal(g.run(`loadText(${JSON.stringify(t)})`), false, t.slice(0, 60)); assert.equal(g.run("saveText()"), before, "current game is byte-for-byte untouched"); assert.equal(g.run("G.n.q"), q); }
  assert.match(g.run("msg"), /untouched|damaged|newer/); tickN(g, 2); assert.equal(g.run("G.n.q"), q + 2, "and the game still runs");
  const h = fresh(4); assert.equal(h.run(`loadText(${JSON.stringify(before)})`), true); assert.equal(h.run("G.n.q"), q, "a good save still loads");
});

test("M11 pacing: advancing a year stops at the player's election night instead of running past it", () => {
  const g = fresh(7, "PA", "R"); const q0 = g.run("G.n.q"); g.run("nq(12)");
  const q = g.run("G.n.q"); assert.ok(q - q0 < 12, "stopped early: " + (q - q0));
  assert.ok(g.run("!!(G.en&&!G.en.seen&&!G.en.none)"), "the unseen election night is waiting"); assert.match(g.run("msg") || "election", /election|night|advance/i);
  g.run("enClose()"); g.run("nq(3)"); assert.ok(g.run("G.n.q") - q >= 1);
});

test("M11 out of office: only one rebuilding situation is ever active, and it ends when you win a seat", () => {
  const g = fresh(12); g.run("G.off=-1;G.me.lost=1;G.sx.st=[];G.sx.cl={};G.inbox=[]");
  for (let i = 0; i < 16; i++) { g.run("G.sx.cl={};tick(1)"); assert.ok(g.run("G.sx.st.filter(s=>s.k=='out'&&s.open).length") <= 1, "never two at once at quarter " + i); }
  assert.ok(g.run("G.sx.st.some(s=>s.k=='out')"), "and one does appear");
});

test("M11 institutions: starting chambers follow district geography, not a near-unanimous state lean", () => {
  const rows = [["AL", "D"], ["AL", "R"], ["CA", "D"], ["CA", "R"], ["MA", "D"], ["WY", "R"], ["TX", "R"], ["OH", "D"]];
  for (const [st, pt] of rows) for (const seed of [3, 9]) {
    const g = fresh(seed, st, pt), lean = g.run("G.S[G.home].lean"), d = share(g, "G.leg"), s = share(g, "G.sen");
    const lo = Math.max(.02, .5 + lean / 100 - .27), hi = Math.min(.98, .5 + lean / 100 + .27);   // wide band around the real-world relationship
    assert.ok(d > lo && d < hi, `${st} House D share ${d.toFixed(2)} for lean ${lean}`);
    if (g.run("G.sen.length") > 20) assert.ok(s > lo - .05 && s < hi + .05, `${st} Senate D share ${s.toFixed(2)}`);
    if (st != "WY") { assert.ok(g.run("G.leg.filter(m=>m.p=='D').length") >= 3 && g.run("G.leg.filter(m=>m.p=='R').length") >= 3, st + " has a real minority party"); }
  }
  const al = fresh(3, "AL", "R"); assert.ok(share(al, "G.leg") > .1, "Alabama keeps urban and Black Belt Democrats (not 3 of 105)");
  const ca = fresh(3, "CA", "D"); assert.ok(share(ca, "G.sen") < .95 && ca.run("G.sen.filter(m=>m.p=='R').length") >= 3, "California Senate has Republicans (not 40-0)");
  // geography is varied inside a state: different kinds of districts with different leans
  const kinds = new Set(ca.run("G.leg.map(m=>m.ar)")); assert.ok(kinds.size >= 4, "several district types: " + [...kinds]);
  const core = ca.run("G.leg.filter(m=>m.ar=='core').map(m=>m.dl)"), farm = ca.run("G.leg.filter(m=>m.ar=='farm').map(m=>m.dl)");
  if (farm.length) assert.ok(core.reduce((a, b) => a + b, 0) / core.length > farm.reduce((a, b) => a + b, 0) / farm.length + 30, "urban cores lean far more Democratic than farm country");
});
