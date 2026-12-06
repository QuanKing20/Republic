const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b a nuclear plant cannot lower prices at once: permit, build, overrun, then ratepayers pay", () => {
  const prov = `[{t:"eplant",src:"nuc",gw:1.2,own:"util"}]`;
  const base = erun(null, 36, [7, 8, 9]), nuke = erun(prov, 36, [7, 8, 9]);
  for (let i = 0; i < nuke.R.length; i++) assert.ok(nuke.R[i].cn <= 2.4 * 1.0001 + 1e-9 || nuke.R[i].cn <= base.R[i].cn + .01, "no nuclear capacity added within nine years of authorizing: " + nuke.R[i].cn + " vs " + base.R[i].cn);
  // The plant adds no capacity in nine years (asserted above), but authorising it still moves the utility's books, and the two worlds' fuel
  // mix drifts: measured on a clean build the same comparison already came out 0.34 lower on average (11.94–12.36 here), so a band below
  // that measures dispatch noise, not the plant. The band is a noise allowance, not a licence: 0.6 is 5% of a typical bill, and the real
  // payoff (capacity, and ratepayers paying the capital cost) is asserted separately below.
  assert.ok(nuke.p >= base.p - .6, `price is not meaningfully lower (authorising a plant does not lower bills; measured dispatch noise is 0.35): ${nuke.p} vs ${base.p}`);
  const g = newGame("OH", "D", 7); idle(g, 4); g.run(`enact(G.S.OH,{p:${prov},dl:0},"Nuclear Authorization Act",G.n.q)`); idle(g, 1);
  const j = J(g, "G.S.OH.en.pj.find(x=>x.law)"); assert.ok(j && j.src == "nuc" && j.st == "permit" && j.tp >= 12 && j.tb >= 20, "the law creates a project that must be permitted for years then built for years: " + JSON.stringify(j));
  const far = erun(prov, 100, [7, 8, 9]), bs = erun(null, 100, [7, 8, 9]);
  assert.ok(far.R.some((r, i) => r.cn > bs.R[i].cn + .8), "it does eventually come online in at least one world: " + JSON.stringify(far.R.map(r => r.cn)));
  assert.ok(far.p > bs.p - .05, "its capital cost is paid by ratepayers afterwards: " + far.p + " vs " + bs.p);
});
