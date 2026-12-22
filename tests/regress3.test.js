const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = () => { const g = newGame("OH", "D", 11); g.run("lbills=function(){};G.bills=[]"); return g; };
const parse = (g, t) => g.run("parse(__qaData.t,G.S.OH)", { t });
const enact = (g, t, title = "T") => g.run(`(()=>{const r=parse(__qaData.t,G.S.OH);if(r.bad.length)throw new Error(JSON.stringify(r.bad));return enact(G.S.OH,{p:r.P,dl:r.dl,t:__qaData.title},__qaData.title,G.n.q).id})()`, { t, title });
const rejected = (g, t) => { const r = parse(g, t); assert.equal(r.P.length, 0, t); assert.equal(r.bad.length, 1, t); };

test("regression: prohibitions and negations are rejected, never executed", () => {
  const g = fresh();
  for (const t of ["Prohibit construction of 5,000 homes", "Do not raise income tax by 2 points", "Don't cut sales tax by 1 point", "Never raise the minimum wage", "Raise income tax by 2 points except for seniors", "Ban new taxes", "Stop spending on roads"]) rejected(g, t);
  assert.equal(parse(g, "Ban rent increases above 3%").P[0].t, "rentcap");
  assert.equal(parse(g, "Cut sales tax by 1 point").P.length, 1);
});
test("regression: monthly/weekly benefits are annualised; one-time payments rejected", () => {
  const g = fresh();
  assert.equal(parse(g, "Pay $500 a month to every senior").P[0].per, 6000);
  assert.equal(parse(g, "Pay $100 per week to every veteran").P[0].per, 5200);
  assert.equal(parse(g, "Pay $2,000 a year to every senior").P[0].per, 2000);
  assert.equal(parse(g, "Create a $50 monthly tax credit for every child").P[0].amt, 600);
  rejected(g, "Pay a one-time $500 payment to every senior");
  rejected(g, "Pay $5,000 a month to every senior");
});
test("regression: category exemptions only apply to the sales tax", () => {
  const g = fresh();
  rejected(g, "Exempt groceries from the income tax"); rejected(g, "Exempt medicine from the property tax");
  assert.equal(parse(g, "Exempt groceries from the sales tax").P[0].k, "sal");
});
test("regression: two-threshold income ranges are real two-sided brackets", () => {
  const g = fresh();
  for (const t of ["Raise income tax by 2 points on incomes between $50,000 and $100,000", "Raise income tax by 2 points on incomes over $50,000 and under $100,000"]) {
    const p = parse(g, t).P; assert.equal(p.length, 1); assert.equal(p[0].t, "bracket"); assert.deepEqual([p[0].above, p[0].below], [50000, 100000]);
  }
  rejected(g, "Raise income tax by 2 points on incomes between $100,000 and $50,000");
  rejected(g, "Raise minimum wage between $10 and $15"); rejected(g, "Raise sales tax by 1 point between 2 and 3 points");
  const a = g.run("(()=>{const s=G.S.OH;return [brSh(s,{above:50000,below:100000}),brSh(s,{above:50000}),brSh(s,{below:100000})]})()");
  assert.ok(a[0] > 0 && a[0] < a[1] && a[0] < a[2]);
});
test("regression: multiple eligibility groups are a union", () => {
  const g = fresh(), p = parse(g, "Pay $500 a year to seniors, veterans and children").P;
  assert.equal(p.length, 1); assert.equal(p[0].g, "seniors+veterans+children");
  const one = g.run("elig(G.S.OH,{g:'seniors'})"), all = g.run("elig(G.S.OH,{g:'seniors+veterans+children'})");
  assert.ok(all > one && all < .17 + .06 + .22);
  assert.equal(parse(g, "Exempt seniors and veterans from the property tax").P[0].g, "seniors+veterans");
  rejected(g, "Pay $500 a year to seniors and farmers");
  assert.equal(parse(g, "Pay $500 a year to seniors or students").P[0].g, "seniors+students");
});
test("regression: zero-unit construction rejected", () => {
  const g = fresh(); rejected(g, "Build 0 homes"); rejected(g, "Build 0.3 homes");
  assert.equal(parse(g, "Build 100 homes").P.length, 1);
});
test("regression: expiring temporary changes never overwrite later permanent rates", () => {
  const g = fresh(), sal = g.run("G.S.OH.tx.sal");
  enact(g, "Raise sales tax by 1 point for 2 years", "Temp");
  g.run("for(let i=0;i<2;i++)tick(1)");
  enact(g, "Set sales tax to 8 percent", "Perm");
  assert.equal(g.run("G.S.OH.tx.sal"), 8);
  g.run("for(let i=0;i<8;i++)tick(1)");
  assert.equal(g.run("G.S.OH.tx.sal"), 8); assert.equal(g.run("G.S.OH.laws[0].st"), "expired");
  // additive permanent change still coexists with expiry
  const h = fresh(), s0 = h.run("G.S.OH.tx.prop");
  enact(h, "Raise property tax by 0.4 points for 1 year", "T2"); enact(h, "Raise property tax by 0.2 points", "P2");
  h.run("for(let i=0;i<5;i++)tick(1)"); assert.equal(+h.run("G.S.OH.tx.prop").toFixed(2), +(s0 + .2).toFixed(2));
  // minimum wage level likewise
  const m = fresh(); enact(m, "Raise minimum wage by $1 for 1 year", "T3"); enact(m, "Set the minimum wage to $16", "P3");
  m.run("for(let i=0;i<5;i++)tick(1)"); assert.equal(m.run("G.S.OH.mw"), 16);
});
