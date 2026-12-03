const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const STATES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");

test("10 states x both parties simulate 15 years without crashing or NaN", () => {
  for (const st of STATES.filter((_, i) => i % 5 == 0)) for (const pt of ["D", "R"]) {
    const g = newGame(st, pt, 7);
    g.run("for(let i=0;i<60;i++){tick(1);if(i%20==0)render()}");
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
  for (const off of [0, 1, 2, 3, 4, 5, -1]) g.run(`G.off=${off};syncSeat();for(let i=0;i<8;i++){tick(1);render()}`);
});
