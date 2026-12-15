// The judicial classifier is the model's own: ph() labels a justice and phBand() groups that label for the bench
// panel. The atlas and the screen must both follow the same documented boundaries, not two private cuts.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

const FIXTURE = `render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];
  for(let i=0;i<16;i++)tick(1);
  G.en=null;PRO=null;HLP=0;MNU=0;G.off=2;syncSeat();setExec('pres',G.me);
  CTV='F';CTC=null;JSUB='st'`;
const stage = (seed = 91) => { const g = newGame("OH", "D", seed); g.run(FIXTURE); return g; };
const bands = h => Object.fromEntries([...h.matchAll(/<div class="judicial-band (lib|mid|con)"><span>[^<]+<\/span><strong>(\d+)<\/strong>/g)].map(m => [m[1], +m[2]]));
// Extract text nodes from the expected heading fixture. Never render the result.
const heading = h => {
  const match = h.match(/<div class="judicial-alignment-heading">([\s\S]*?)<\/div>/);
  assert.ok(match, "the judicial alignment heading must exist");
  return Array.from(match[1].matchAll(/>([^<>]+)</g), m => m[1]).join("");
};
// Fixture values are data, never code: validate them, then pass them through the harness's JSON data binding.
const setPh = (g, lv, phs) => {
  assert.ok(lv === "F" || lv === "S", "court level must be F or S");
  assert.ok(Array.isArray(phs) && phs.every(Number.isFinite), "ph values must be finite numbers");
  return g.run("(function(){const L=sitting(__qaData.lv),P=__qaData.phs;L.forEach((m,i)=>m.ph=P[i])})()", { lv, phs });
};

test("judicial fixture helper validates its level and values before running script", () => {
  const g = { run() { throw new Error("script must not run for invalid fixture arguments"); } };
  assert.throws(() => setPh(g, "F');throw Error('executed');//", []), /court level must be F or S/);
  assert.throws(() => setPh(g, "F", ["1"]), /finite numbers/);
  assert.throws(() => setPh(g, "F", [1, NaN]), /finite numbers/);
  assert.throws(() => setPh(g, "S", "not-a-list"), /finite numbers/);
});

test("ph() and phBand() agree at every boundary, including exactly ±.2", () => {
  const g = stage(), xs = [-.551, -.55, -.201, -.2, -.001, 0, .001, .2, .201, .549, .55];
  const rows = JSON.parse(g.run("JSON.stringify(__qaData.map(x=>[x,ph(x),phBand(x)]))", xs));
  const group = p => p === "liberal" || p === "moderate-liberal" ? "lib" : p === "centrist" ? "mid" : "con";
  for (const [x, label, band] of rows) assert.equal(band, group(label), `ph(${x})=${label} but phBand(${x})=${band}`);
  const at = x => rows.find(r => r[0] === x);
  assert.deepEqual(at(-.2), [-.2, "centrist", "mid"], "exactly -.2 is centrist");
  assert.deepEqual(at(.2), [.2, "centrist", "mid"], "exactly .2 is centrist, symmetric with -.2");
  assert.deepEqual(at(-.201), [-.201, "moderate-liberal", "lib"], "just left of the band is liberal");
  assert.deepEqual(at(.201), [.201, "moderate-conservative", "con"], "just right of the band is conservative");
  assert.deepEqual(at(-.55), [-.55, "moderate-liberal", "lib"], "the outer label cut is exclusive");
  assert.deepEqual(at(.55), [.55, "conservative", "con"], "the outer label cut is exclusive on the right too");
});

test("the bench summary states a lean or a tie, and counts only when a seat is empty", () => {
  const g = stage();
  setPh(g, "F", [-.5, -.5, -.5, -.5, -.17, .5, .5, .5, .5]);
  let h = g.run('benchH("F")');
  assert.deepEqual(bands(h), { lib: 4, mid: 1, con: 4 }, "four liberals, one centrist, four conservatives");
  assert.match(heading(h), /The bench is evenly split\./, "a 4-4 split with a centrist is still a tie");
  assert.ok(!/\d/.test(heading(h)), "the full-bench summary does not restate the band counts: " + heading(h));

  setPh(g, "F", [-.5, -.5, -.5, -.5, -.5, .5, .5, .5, .5]);
  h = g.run('benchH("F")');
  assert.deepEqual(bands(h), { lib: 5, mid: 0, con: 4 });
  assert.match(heading(h), /The bench leans liberal\./);

  setPh(g, "F", [-.5, -.5, -.5, -.5, .5, .5, .5, .5, .5]);
  h = g.run('benchH("F")');
  assert.deepEqual(bands(h), { lib: 4, mid: 0, con: 5 });
  assert.match(heading(h), /The bench leans conservative\./);

  setPh(g, "F", [-.5, -.5, -.5, -.5, .5, .5, .5, .5, .5]);
  g.run("G.ct.sc.F[2]=null;G.ct.vac=[{lv:'F',i:2,q:G.n.q-3}]");
  h = g.run('benchH("F")');
  assert.equal(Object.values(bands(h)).reduce((a, b) => a + b, 0), 8, "the empty seat is not in any band");
  assert.match(heading(h), /A vacancy leaves/, "the vacancy is explained");
  assert.match(heading(h), /The bench leans conservative\./, "the sitting majority still states its lean");
});

test("the state bench uses the same classifier on its seven judges", () => {
  const g = stage();
  setPh(g, "S", [-.5, -.5, -.5, -.5, .5, .5, .5]);
  g.run("CTV='S';CTC=null");
  const h = g.run("vCt()");
  assert.deepEqual(bands(h), { lib: 4, mid: 0, con: 3 }, "the state panel counts its own seven seats");
  assert.match(heading(h), /The bench leans liberal\./);
  assert.match(h, /The judges/, "the state bench calls them judges");
  assert.doesNotMatch(h, /The justices/, "no federal label leaks into the state page");
  assert.equal(Object.values(bands(h)).reduce((a, b) => a + b, 0), g.run("sitting('S').length"), "every sitting judge is counted once");
});
