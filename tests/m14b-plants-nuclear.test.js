const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b a nuclear plant cannot lower prices at once: permit, build, overrun, then ratepayers pay", () => {
  const prov = `[{t:"eplant",src:"nuc",gw:1.2,own:"util"}]`;
  const base = erun(null, 36, [7, 8, 9]), nuke = erun(prov, 36, [7, 8, 9]);
  for (let i = 0; i < nuke.R.length; i++) assert.ok(nuke.R[i].cn <= 2.4 * 1.0001 + 1e-9 || nuke.R[i].cn <= base.R[i].cn + .01, "no nuclear capacity added within nine years of authorizing: " + nuke.R[i].cn + " vs " + base.R[i].cn);
  const g = newGame("OH", "D", 7); idle(g, 4); g.run(`enact(G.S.OH,{p:${prov},dl:0},"Nuclear Authorization Act",G.n.q)`); idle(g, 1);
  const j = J(g, "G.S.OH.en.pj.find(x=>x.law)"); assert.ok(j && j.src == "nuc" && j.st == "permit" && j.tp >= 12 && j.tb >= 20, "the law creates a project that must be permitted for years then built for years: " + JSON.stringify(j));
  // Hold demand, fuel, regulation and weather constant. A pending project cannot supply power or lower rates.
  const matched = J(g, `(()=>{const pending=JSON.parse(JSON.stringify(G.S.OH)), control=JSON.parse(JSON.stringify(pending));control.en.pj=control.en.pj.filter(x=>!x.law);enStep(pending,G.n);enStep(control,G.n);return [pending,control].map(s=>({price:s.en.p,nuclearGeneration:s.en.g.nuc}))})()`);
  assert.deepEqual(matched[0], matched[1]);
  // Eight worlds, not three: one world's baseline can carry an unrelated price spike (seed 9 does under baseline law) larger than the plant's whole effect.
  const far = erun(prov, 100, [7, 8, 9, 10, 11, 12, 13, 14]), bs = erun(null, 100, [7, 8, 9, 10, 11, 12, 13, 14]);
  assert.ok(far.R.some((r, i) => r.cn > bs.R[i].cn + .8), "it does eventually come online in at least one world: " + JSON.stringify(far.R.map(r => r.cn)));
  assert.ok(far.p > bs.p - .05, "its capital cost is paid by ratepayers afterwards: " + far.p + " vs " + bs.p);
});
