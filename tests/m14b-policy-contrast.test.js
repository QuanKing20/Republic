const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b contrasting policies on identical seeded worlds do different, understandable things", () => {
  const base = erun(null, 60), carbon = erun(`[{t:"ctax",d:50}]`, 60), rps = erun(`[{t:"erps",pct:60,yr:2040,clean:false}]`, 60), coal = erun(`[{t:"estd",kind:"coal",yr:2034}]`, 60);
  assert.ok(carbon.coal < base.coal - .08, `a carbon price squeezes coal out: ${carbon.coal} vs ${base.coal}`);
  assert.ok(carbon.p > base.p + .4, `and raises prices: ${carbon.p} vs ${base.p}`);
  assert.ok(carbon.co2 < base.co2 * .85, `and cuts emissions: ${carbon.co2} vs ${base.co2}`);
  assert.ok(rps.ren > base.ren + .1, `a renewable standard builds wind and solar: ${rps.ren} vs ${base.ren}`);
  assert.ok(coal.coal < .01 && base.coal > .05, `a coal deadline ends coal burning: ${coal.coal} vs ${base.coal}`);
  assert.ok(coal.minrm < base.minrm - .02, `and the transition squeezes reliability on the way: min reserve ${coal.minrm} vs ${base.minrm}`);
  assert.ok(Math.abs(base.cap - carbon.cap) / base.cap < .5, "capacity numbers stay physical");
});
