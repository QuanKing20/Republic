"use strict";
// CH23 isolated VM adapter for corrected portable rules. QA only; restores VM loader in finally.
const assert = require("node:assert/strict"), vm = require("node:vm");
const { choice, power } = require("./rules.cjs");
const operators = {
  "economy.js": [["Math.max(0,r-x)**1.25", "labPower(Math.max(0,r-x),1.25)"]],
  "econ.js": [["(z.f/100)**.35", "labPower(z.f/100,.35)"], ["z.d**.6", "labPower(z.d,.6)"]],
  "sim.js": [["s.risk**3", "labPower(s.risk,3)"]],
  "policy.js": [".5", ".4", ".6"].map(x => [x + "**(qa+1)", "labPower(" + x + ",qa+1)"])
};
const EXPECT_POW = { "alliance.js": 1, "art.js": 1, "courts.js": 1, "energy.js": 3, "justice.js": 19, "office.js": 2, "politics.js": 2, "stories.js": 1 };
const EXPECT_EXP = { "economy.js": 1, "econ.js": 2, "sim.js": 1, "policy.js": 3 };
const EXPECT_TOTAL_POW = 30, EXPECT_TOTAL_EXP = 7;
function replace(code, a, b) {
  assert.equal(code.split(a).length, 2, "unrecognized site " + a);
  return code.replace(a, b);
}
function create(rule, seed, load) {
  assert.equal(rule, "portable", "CH23 adapter supports the corrected portable rule only");
  const selectors = choice(rule, seed), original = vm.runInContext, sites = new Set(), powCounts = {}, expCounts = {};
  try {
    vm.runInContext = function (code, ctx, opt) {
      const f = opt && opt.filename;
      if (f) {
        ctx.labChoices = selectors;
        if (f === "story.js") {
          code = replace(code, "X.jr.slice().sort((a,b)=>(b.skep*rnd())-(a.skep*rnd()))[0]", 'labChoices.press(X.jr,q,"int:"+q)');
          sites.add(f);
        }
        if (f === "exec.js") {
          code = replace(code, "ags(l).filter(x=>x!==a).sort(()=>rnd()-.5).slice(0,2)", 'labChoices.shift(ags(l).filter(x=>x!==a),q,l,it.id,a.id,"stf:"+q+":"+it.id)');
          sites.add(f);
        }
        ctx.labPower = power;
        const np = (code.match(/Math\.pow\(/g) || []).length;
        if (np) {
          assert.equal(np, EXPECT_POW[f], "unexpected Math.pow inventory in " + f);
          powCounts[f] = np;
        }
        code = code.replaceAll("Math.pow(", "labPower(");
        for (const [a, b] of operators[f] || []) {
          code = replace(code, a, b);
          expCounts[f] = (expCounts[f] || 0) + 1;
          sites.add(f);
        }
      }
      return original(code, ctx, opt);
    };
    const g = load();
    const totalPow = Object.values(powCounts).reduce((a, b) => a + b, 0), totalExp = Object.values(expCounts).reduce((a, b) => a + b, 0);
    assert.equal(totalPow, EXPECT_TOTAL_POW, "unexpected total Math.pow inventory");
    assert.equal(totalExp, EXPECT_TOTAL_EXP, "unexpected total ** inventory");
    assert.deepEqual(powCounts, EXPECT_POW);
    assert.deepEqual(expCounts, EXPECT_EXP);
    assert.equal(sites.size, 6);
    return g;
  } finally { vm.runInContext = original; }
}
module.exports = { create, EXPECT_POW, EXPECT_EXP, EXPECT_TOTAL_POW, EXPECT_TOTAL_EXP };
