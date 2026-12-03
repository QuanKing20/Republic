const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const STATES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");

test("all 50 states x both parties simulate 40 years without crashing or NaN", () => {
  for (const st of STATES) for (const pt of ["D", "R"]) {
    const g = newGame(st, pt, 7);
    g.run("for(let i=0;i<160;i++){tick(1);if(i%20==0)render()}");
    assert.equal(g.run("Object.values(G.S).some(s=>['u','w','pop','pov','h','res','inv'].some(k=>!isFinite(s[k])))"), false, st + pt);
  }
});
test("every tab renders", () => {
  const g = newGame();
  g.run("tick(1)");
  for (const t of ["Overview", "Legislature", "Draft", "Elections", "News"]) { g.run(`tab="${t}";render()`); assert.ok(g.el("app").innerHTML.length > 100, t); }
});
test("same seed gives identical games", () => {
  const a = newGame("TX", "R", 5), b = newGame("TX", "R", 5);
  for (const g of [a, b]) g.run("for(let i=0;i<20;i++)tick(1)");
  assert.equal(a.run("JSON.stringify(G.S.TX)"), b.run("JSON.stringify(G.S.TX)"));
});
test("bill parser understands core provisions", () => {
  const g = newGame(), p = t => g.run(`parse(${JSON.stringify(t)},G.S.OH)`);
  assert.deepEqual(p("Raise the minimum wage by $2.50.").P, [{ t: "mw", d: 2.5 }]);
  assert.deepEqual(p("Cut income tax by 1 point").P, [{ t: "tax", k: "inc", d: -1 }]);
  assert.equal(p("Raise minimum wage by $2 in 2 years").dl, 8);
  assert.equal(p("Spend $1 billion on healthcare").P[0].k, "hlt");
  assert.equal(p("gibberish").bad.length, 1);
});
test("save and load round-trips", () => {
  const g = newGame(); g.run("tick(1);sv('1',1)");
  const q = g.run("G.n.q"); g.run("tick(1);tick(1);ld('1')");
  assert.equal(g.run("G.n.q"), q);
});
test("player text cannot inject HTML", () => {
  const g = newGame(); g.run("TXT='</textarea><img src=x onerror=alert(1)>';tab='Draft';DR=null;render()");
  assert.ok(!g.el("app").innerHTML.includes("<img"));
  g.el("nm").value = "<b>x</b>"; g.run("newGame()");
  assert.ok(!g.run("G.leg[0].nm").includes("<"));
});
test("player can hold every office and keep simulating", () => {
  const g = newGame();
  for (const off of [0, 1, 2, -1]) g.run(`G.off=${off};for(let i=0;i<8;i++){tick(1);render()}`);
});
