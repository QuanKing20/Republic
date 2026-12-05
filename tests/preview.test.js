// World preview for career setup (issue #55): real, isolated, identical to the world the career starts in.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
const cfg = (o = {}) => JSON.stringify({ st: "OH", pt: "D", sd: 41, se: "comp", nm: "Test", ix: -20, bg: "teacher", start: "office", pri: ["edu"], ...o });
const fresh = () => { const g = load(); g.run("render=function(){}"); return g };
test("the preview is the world the career then starts in", () => {
  for (const start of ["office", "organizer", "citizen"]) {
    const g = fresh(), w = JSON.parse(g.run(`JSON.stringify(wpWorld(${cfg({ start })}))`));
    g.run(`newGame(${cfg({ start })})`);
    const real = JSON.parse(g.run(`JSON.stringify(wpRead(${cfg({ start })}))`));
    assert.deepEqual(w, real, start);
    assert.equal(w.house.D + w.house.R, w.house.n); assert.ok(w.seat.nm && w.gov.nm && w.next.yr >= 2027);
  }
});
test("building a preview changes nothing: not the running career, not the random stream, not the next real game", () => {
  const g = fresh(); g.run(`newGame(${cfg({ st: "TX", pt: "R", sd: 7 })})`); g.run("TTL='Draft title';DR=null");
  const before = g.run("saveText()"), r0 = g.run("R"), title = g.run("TTL");
  g.run(`wpWorld(${cfg({ sd: 99 })});wpWorld(${cfg({ start: "citizen", sd: 99 })});wpLandscape(${cfg({ st: "CA", sd: 5 })})`);
  assert.equal(g.run("saveText()"), before); assert.equal(g.run("R"), r0); assert.equal(g.run("TTL"), title); assert.equal(g.run("MN.on"), 0);
  const a = fresh(); a.run(`newGame(${cfg({ sd: 123 })})`); const direct = a.run("saveText()");
  const b = fresh(); b.run(`wpWorld(${cfg({ sd: 123 })});wpWorld(${cfg({ st: "CA", sd: 5 })});newGame(${cfg({ sd: 123 })})`);
  assert.equal(b.run("saveText()"), direct, "a game started after previews equals one started without them");
});
test("the preview changes with the state, the seed and the start, and says nothing it does not know", () => {
  const g = fresh(), p = o => JSON.parse(g.run(`JSON.stringify(wpWorld(${cfg(o)}))`));
  const a = p({}), b = p({ st: "TX" }), c = p({ sd: 42 }), d = p({ start: "citizen" });
  assert.notEqual(a.gov.nm + a.seat.nm + a.house.D, b.gov.nm + b.seat.nm + b.house.D, "state matters");
  assert.notEqual(a.gov.nm + a.seat.nm + a.house.D, c.gov.nm + c.seat.nm + c.house.D, "seed matters");
  assert.equal(d.sig, 100); assert.equal(a.sig, null); assert.ok(d.holder && d.holder.nm, "a citizen's district has a sitting member"); assert.equal(a.holder, null);
  assert.equal(g.run("wpWorld({st:'ZZ',pt:'D',sd:1,se:'comp',start:'office'})"), null, "an impossible setup is unavailable, not guessed");
  assert.match(g.run("wpLandscape({st:'ZZ',pt:'D',sd:1,se:'comp',start:'office'})"), /could not be built/);
});
test("escaped, and the landscape draws every figure from the preview", () => {
  const g = fresh(), h = g.run(`wpLandscape(${cfg({ nm: "<b>x</b>" })})`), w = JSON.parse(g.run(`JSON.stringify(wpWorld(${cfg({ nm: "<b>x</b>" })}))`));
  assert.ok(h.includes(w.seat.nm) && h.includes(w.gov.nm) && h.includes(`${w.house.D}–${w.house.R}`) && h.includes(w.econ.u.toFixed(1)));
  assert.doesNotMatch(h, /<b>x/);
});
