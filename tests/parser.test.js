const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const g = newGame("OH", "D", 3);
const parse = t => g.run(`parse(${JSON.stringify(t)},G.S.OH)`);
const strip = P => P.map(({ dl, sup, note, lvl, ...p }) => p);
const OHPOP = g.run("G.S.OH.pop");

test("numbers: decimals, commas, units, words", () => {
  assert.deepEqual(strip(parse("Raise the minimum wage by $2.50.").P), [{ t: "mw", d: 2.5 }]);
  assert.deepEqual(strip(parse("Raise minimum wage to $15").P), [{ t: "mw", d: +(15 - g.run("G.S.OH.mw")).toFixed(2) }]);
  assert.equal(parse("Spend $1.5 billion on healthcare").P[0].d, +(1500 / OHPOP).toFixed(2));
  assert.equal(parse("Spend $1,500 million on healthcare").P[0].d, +(1500 / OHPOP).toFixed(2));
  assert.equal(parse("Spend $50 per person on roads").P[0].d, 50);
  assert.equal(parse("Raise income tax by two points").P[0].d, 2);
});
test("multiple independent provisions in one bill", () => {
  const r = parse("Cut income tax by 1 point; raise sales tax by 0.5 points. Spend $100 million on schools. Raise minimum wage by $1");
  assert.deepEqual(r.P.map(p => p.t + (p.k || "")), ["taxinc", "taxsal", "spedu", "mw"]);
  assert.deepEqual(r.bad, []);
});
test("former tax bug: several taxes in one sentence", () => {
  assert.deepEqual(strip(parse("Cut income and sales tax by 1 point").P).map(p => [p.k, p.d]), [["inc", -1], ["sal", -1]]);
  const r = parse("Raise income tax by 1 point and corporate tax by 2 points");
  assert.deepEqual(r.P.map(p => [p.k, p.d]), [["inc", 1], ["corp", 2]]);
  assert.deepEqual(parse("Cut income tax by 1 and raise sales tax by 0.5").P.map(p => p.d), [-1, 0.5]);
});
test("tax 'to' levels, percent-relative changes, repeal", () => {
  const cur = g.run("G.S.OH.tx.inc");
  assert.equal(parse("Set income tax to 3 percent").P[0].d, +(3 - cur).toFixed(2));
  assert.equal(parse("Cut income tax by 10 percent").P[0].d, +(-cur * .1).toFixed(2));
  assert.equal(parse("Repeal the sales tax").P[0].d, -g.run("G.S.OH.tx.sal"));
  assert.equal(parse("Repeal the corporate tax").P.length, 0, "Ohio has no corporate income tax to repeal (baseline law)");
});
test("effective dates", () => {
  assert.equal(parse("Raise minimum wage by $2 in 2 years").P[0].dl, 8);
  assert.equal(parse("Raise minimum wage by $2 after 6 months").P[0].dl, 2);
  assert.equal(parse("Raise minimum wage by $1. In 3 years.").P[0].dl, 12);
  assert.equal(parse("Raise minimum wage by $1 starting 2029").P[0].dl, 8);
  assert.equal(parse("Raise minimum wage by $1 effective Q3 2028").P[0].dl, 6);
  assert.equal(parse("Raise minimum wage by $1 next year").P[0].dl, 4);
  const r = parse("Raise minimum wage by $1 in 1 year. Cut sales tax by 1 point immediately");
  assert.deepEqual(r.P.map(p => p.dl), [4, 0]);
  assert.equal(parse("Raise minimum wage by $1 starting 2020").bad.length, 1);
  assert.equal(parse("Raise minimum wage by $1 in 30 years").bad.length, 1);
});
test("funding mechanisms", () => {
  const r = parse("Spend $400 million on education, funded by a 0.5 point income tax increase.");
  assert.equal(r.P.length, 2); assert.equal(r.P.filter(p => p.f).length, 1);
  assert.ok(r.fund.net < 0 || r.warn.length == 0);
  assert.ok(parse("Spend $2 billion on welfare").warn.some(w => /No funding source/.test(w)));
  const res = parse("Spend $2 billion on welfare from the reserve");
  assert.equal(res.fund.reserve, true); assert.ok(!res.warn.some(w => /No funding/.test(w)));
  assert.ok(parse("Spend $2 billion on welfare funded by a 0.1 point sales tax increase").warn.some(w => /shortfall/.test(w)));
});
test("eligibility requirements are genuinely implemented", () => {
  const a = parse("Spend $300 million on welfare for low-income families").P[0];
  assert.equal(a.t, "program"); assert.equal(a.cap, 35000);
  const b = parse("Spend $300 million on welfare for households earning under $30,000");
  assert.equal(b.P[0].cap, 30000);
  const c = parse("Spend $300 million on healthcare for seniors").P[0];
  assert.equal(c.g, "seniors"); assert.equal(c.t, "program");
  const d = parse("Spend $100 million on education for farmers");
  assert.equal(d.P.length, 0); assert.match(d.bad[0].why, /farmers/);
});
test("unrealistic values are rejected, not clamped", () => {
  for (const t of ["Raise income tax by 30 points", "Set sales tax to 50 percent", "Raise minimum wage to $200", "Raise minimum wage to $5",
    "Cut education by $99 billion", "Spend $900 billion on roads", "Raise minimum wage by -3", "Loosen regulation by 9 points"]) {
    const r = parse(t); assert.equal(r.P.length, 0, t); assert.equal(r.bad.length, 1, t); assert.ok(r.bad[0].why.length > 5);
  }
  // cumulative: two individually-fine cuts that together go below zero
  assert.equal(parse("Cut sales tax by 3 points. Cut sales tax by 3 points").P.length, 1);
  assert.equal(parse("x".repeat(3000)).bad.length, 1);
  assert.equal(parse(Array(20).fill("Cut sales tax by 0.01 points").join(". ")).P.length <= 12, true);
});
test("unsupported provisions are listed explicitly", () => {
  for (const t of ["Legalize marijuana", "Raise capital gains tax by 2 points", "Tax millionaires 5 percent", "Add a tax credit for solar", "Index the minimum wage to inflation", "Spend $5 million on parents", "Raise income tax"]) {
    const r = parse(t); assert.equal(r.P.length, 0, t); assert.equal(r.bad.length, 1, t);
  }
  const mixed = parse("Cut sales tax by 1 point. Ban plastic bags.");
  assert.equal(mixed.P.length, 1); assert.equal(mixed.bad.length, 1);
});
test("no word-fragment false positives", () => {
  assert.equal(parse("The current broadband parent weekend").P.length, 0);
  assert.equal(parse("Spend $10 million on the current plan").P.length, 0);
});
test("delayed provisions take effect only at their date", () => {
  const h = newGame("OH", "D", 3); h.run("lbills=function(){};G.bills=[]");
  h.run("(()=>{const r=parse('Raise minimum wage by $1 in 2 quarters',G.S.OH);enact(G.S.OH,{p:r.P,dl:r.dl,t:'X'},'X',G.n.q)})()");
  const it = () => h.run("G.S.OH.laws.flatMap(l=>l.items).filter(i=>i.p.t=='mw'&&i.p.d==1).map(i=>i.st)");
  assert.deepEqual(it(), ["pending"]);
  h.run("tick(1)"); assert.deepEqual(it(), ["pending"]);
  h.run("tick(1)"); assert.deepEqual(it(), ["active"]);
});
test("projection applies per-provision timing", () => {
  const h = newGame("OH", "D", 3);
  const now = h.run("(()=>{const s=G.S.OH,r=parse('Raise minimum wage by $3',s);return proj(s,r.P,r.dl).B.mw})()");
  const later = h.run("(()=>{const s=G.S.OH,r=parse('Raise minimum wage by $3 in 10 years',s);return proj(s,r.P,r.dl).B.mw})()");
  assert.ok(now > later);
});
test("old (v1) saves load; damaged and newer saves are refused safely", () => {
  const h = newGame(); h.run("tick(1);tick(1)");
  const q = h.run("G.n.q"), g1 = h.run("JSON.stringify({v:1,G,R})"); // explicitly versioned legacy migration fixture
  h.store.rps1 = g1; h.run("tick(1);ld('1')"); assert.equal(h.run("G.n.q"), q);
  h.run("sv('2',1)"); assert.equal(JSON.parse(h.store.rps2).v, h.run("SAVE_VER"));
  const before=h.run("saveText()"); h.store.rps3=h.run("JSON.stringify({G,R})");h.run("ld('3')");assert.equal(h.run("saveText()"),before,"unversioned modern save must not silently migrate");
  h.store.rps3 = JSON.stringify({ v: 99, G: {}, R: 1 }); h.run("ld('3')"); assert.equal(h.run("G.n.q"), q);
  h.store.rps3 = "{not json"; h.run("ld('3')"); assert.equal(h.run("G.n.q"), q);
  h.store.rps3 = JSON.stringify({ v: 2, G: { S: {} }, R: 1 }); h.run("ld('3')"); assert.equal(h.run("G.n.q"), q);
});
