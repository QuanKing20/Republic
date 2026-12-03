const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const STATES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
test("10 states x party R simulate 15 years without crashing or NaN", () => {
  for (const st of STATES.filter((_, i) => i % 5 == 0)) for (const pt of ["R"]) {
    const g = newGame(st, pt, 7);
    g.run("for(let i=0;i<60;i++){tick(1);if(i%20==0)render()}");
    assert.equal(g.run("Object.values(G.S).some(s=>['u','w','pop','pov','h','res','inv'].some(k=>!isFinite(s[k])))"), false, st + pt);
  }
});
