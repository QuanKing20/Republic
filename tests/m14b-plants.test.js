const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b a nuclear plant cannot lower prices at once: permit, build, overrun, then ratepayers pay", () => {
  const prov = `[{t:"eplant",src:"nuc",gw:1.2,own:"util"}]`;
  const base = erun(null, 36, [7, 8, 9]), nuke = erun(prov, 36, [7, 8, 9]);
  for (let i = 0; i < nuke.R.length; i++) assert.ok(nuke.R[i].cn <= 2.4 * 1.0001 + 1e-9 || nuke.R[i].cn <= base.R[i].cn + .01, "no nuclear capacity added within nine years of authorizing: " + nuke.R[i].cn + " vs " + base.R[i].cn);
  assert.ok(nuke.p >= base.p - .4, `price is not meaningfully lower (the worlds diverge by chance once the law passes, so a 3% band is allowed): ${nuke.p} vs ${base.p}`);
  const g = newGame("OH", "D", 7); idle(g, 4); g.run(`enact(G.S.OH,{p:${prov},dl:0},"Nuclear Authorization Act",G.n.q)`); idle(g, 1);
  const j = J(g, "G.S.OH.en.pj.find(x=>x.law)"); assert.ok(j && j.src == "nuc" && j.st == "permit" && j.tp >= 12 && j.tb >= 20, "the law creates a project that must be permitted for years then built for years: " + JSON.stringify(j));
  const far = erun(prov, 100, [7, 8, 9]), bs = erun(null, 100, [7, 8, 9]);
  assert.ok(far.R.some((r, i) => r.cn > bs.R[i].cn + .8), "it does eventually come online in at least one world: " + JSON.stringify(far.R.map(r => r.cn)));
  assert.ok(far.p > bs.p - .05, "its capital cost is paid by ratepayers afterwards: " + far.p + " vs " + bs.p);
});

test("M14b stories spawn from real conditions over a long game, and every option runs", () => {
  let kinds = {}; for (const sd of [3, 9, 12]) { const g = newGame("OH", "D", sd); asGov(g);
    for (let i = 0; i < 130; i++) { g.run("G.off=1;tick(1);G.off=1;G.cap=4;G.inbox=[]");
      const o = J(g, `(()=>{const o=[];for(const s of G.sx.st){if(!["rate","grid","plant","ind"].includes(s.k)||!s.open||!s.pend)continue;const a=sxAskOf(s);if(a)o.push([s.id,s.k,a.opts.filter(x=>!x.lock).map(x=>x.id)])}return o})()`);
      for (const [id, k, opts] of o) { kinds[k] = (kinds[k] || 0) + 1; g.run(`G.cap=4;sxDo(${id},"${opts[(id + i) % opts.length]}")`); } }
    assert.ok(g.run("JSON.stringify(G.S.OH.en)").indexOf("NaN") < 0 && !/null/.test(g.run("JSON.stringify([G.S.OH.en.p,G.S.OH.en.rm,G.S.OH.en.H])")), "no NaN after playing them"); }
  for (const k of ["rate", "grid", "plant"]) assert.ok(kinds[k] >= 1, k + " stories occur: " + JSON.stringify(kinds));
});
