const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = () => { const g = newGame("OH", "D", 11); g.run("lbills=function(){G.floor=[]};G.floor=[]"); return g; };
const parse = (g, t) => g.run(`parse(${JSON.stringify(t)},G.S.OH)`);
const enact = (g, t, title = "Test Act") => g.run(`(()=>{const r=parse(${JSON.stringify(t)},G.S.OH);if(r.bad.length)throw new Error(JSON.stringify(r.bad));return enact(G.S.OH,{p:r.P,dl:r.dl,t:${JSON.stringify(title)}},${JSON.stringify(title)},G.n.q).id})()`);
const ticks = (g, n) => g.run(`for(let i=0;i<${n};i++)tick(1)`);
const S = (g, e) => g.run(`G.S.OH.${e}`);

// ---- regression tests for the independently reported bugs
test("regression: 'ban rent increases above 3%' is a rent cap, never housing spending", () => {
  const r = parse(fresh(), "Ban rent increases above 3%");
  assert.deepEqual(r.P.map(p => [p.t, p.cap]), [["rentcap", 3]]); assert.equal(r.bad.length, 0);
  assert.equal(parse(fresh(), "Freeze rents").P[0].cap, 0);
  assert.equal(parse(fresh(), "Cap rent increases").bad.length, 1);
});
test("regression: sequential 'to' levels use the running value", () => {
  const g = fresh(), cur = S(g, "tx.inc");
  const r = parse(g, "Set income tax to 6 percent. Set income tax to 7 percent");
  assert.equal(r.P.length, 2); assert.equal(+(cur + r.P[0].d + r.P[1].d).toFixed(2), 7);
});
test("regression: per-bill tax limit is cumulative", () => {
  const r = parse(fresh(), "Raise income tax by 6 points. Raise income tax by 6 points");
  assert.equal(r.P.length, 1); assert.equal(r.bad.length, 1);
  assert.equal(parse(fresh(), "Raise the minimum wage by $9. Raise the minimum wage by $9").P.length, 1);
  assert.equal(parse(fresh(), "Raise sales tax by 0.6 points. ".repeat(20)).P.length <= 12, true);
});
test("regression: income-specific taxes are brackets, never universal", () => {
  const g = fresh();
  const a = parse(g, "Raise income tax by 2 points on incomes over $200,000").P[0];
  assert.equal(a.t, "bracket"); assert.equal(a.above, 200000);
  const b = parse(g, "Cut income tax by 1 point for households earning under $40,000").P[0];
  assert.equal(b.t, "bracket"); assert.equal(b.below, 40000);
  assert.equal(parse(g, "Raise sales tax by 1 point on incomes over $50,000").P.length, 0);
  assert.equal(parse(g, "Cut income tax for seniors by 1 point").P.length, 0);
  assert.equal(parse(g, "Raise corporate tax above $5 million by 2 points").P.length, 0);
  assert.equal(parse(g, "Raise income tax on incomes over $1").P.length, 0);
});
test("regression: whip count uses the same bill id as the actual vote", () => {
  const g = fresh();
  g.run("TXT='Cut sales tax by 0.2 points; spend $50 million on roads';an()");
  const before = g.run("(()=>{const b={id:DR.bid,p:DR.P,sp:{id:0,p:G.leg[0].p},i:bi(DR.P),def:stat(G.S.OH,DR.P)/rev(G.S.OH)};return whip(b).yy})()");
  g.run("intro()");
  const after = g.run("G.leg.filter(m=>!m.P&&m.v==1).length+1");
  assert.equal(before, after);
});

// ---- mechanisms
test("support classification is explicit", () => {
  const r = parse(fresh(), "Cut sales tax by 1 point. Create a $1,000 child tax credit. Legalize marijuana.");
  assert.deepEqual(r.sup, { full: 1, partial: 1, unsupported: 1 });
});
test("rent cap suppresses rents, builds pressure, and repeal releases it", () => {
  const base = fresh(), g = fresh();
  const id = enact(g, "Cap rent increases at 0%", "Rent Cap Act"); assert.ok(id);
  for (const x of [base, g]) x.run("for(let i=0;i<6;i++){G.n.inf=8;tick(1)}");
  assert.ok(S(g, "h") < S(base, "h")); assert.ok(S(g, "rcp") > 0);
  const hBefore = S(g, "h");
  g.run("TXT='Repeal the Rent Cap Act';an();enact(G.S.OH,{p:DR.P,dl:0},'Repeal',G.n.q)");
  assert.equal(g.run("G.S.OH.laws[0].st"), "repealed"); assert.ok(S(g, "h") > hBefore); assert.equal(S(g, "rcp"), 0);
});
test("housing construction completes homes after a lag, lowering housing costs, and costs money", () => {
  const base = fresh(), g = fresh();
  enact(g, "Build 40,000 affordable homes over 2 years at $150,000 each", "Homes Act");
  for (const x of [base, g]) x.run("G.S.OH.res=1e5");
  ticks(base, 7); ticks(g, 7);
  const out = g.run("G.S.OH.laws[0].items[0].out");
  assert.ok(out.homesCompleted > 0 && out.homesCompleted < out.started + 1); assert.ok(out.spent > 1e8);
  assert.ok(S(g, "h") < S(base, "h"));
  assert.ok(S(g, "tot") > S(base, "tot"));
  assert.equal(parse(g, "Build 5,000,000 homes over 1 year").bad.length, 1);
});
test("construction is costlier and slower under strict regulation", () => {
  const a = fresh(), b = fresh(); b.run("G.S.OH.reg=9"); a.run("G.S.OH.reg=1");
  for (const g of [a, b]) { enact(g, "Build 60,000 homes over 3 years at $200,000 each"); ticks(g, 6) }
  const o = g => g.run("G.S.OH.laws[0].items[0].out");
  assert.ok(o(b).started < o(a).started); assert.ok(o(b).unitCost > o(a).unitCost);
});
test("tax brackets, credits and exemptions change revenue through the mechanism", () => {
  const base = fresh(), a = fresh(), b = fresh(), c = fresh();
  enact(a, "Raise income tax by 2 points on incomes over $150,000");
  enact(b, "Create a $1,000 child tax credit");
  enact(c, "Exempt groceries from the sales tax");
  for (const g of [base, a, b, c]) ticks(g, 3);
  assert.ok(S(a, "rv") > S(base, "rv")); assert.ok(S(b, "rv") < S(base, "rv")); assert.ok(S(c, "rv") < S(base, "rv"));
  assert.ok(a.run("G.S.OH.laws[0].items[0].out.revenue") > 0); assert.ok(b.run("G.S.OH.laws[0].items[0].out.forgoneRevenue") > 0);
  assert.ok(S(a, "inv") < S(base, "inv"));
});
test("targeted benefits: group size drives cost; low-income targeting beats universal on poverty", () => {
  const cost = t => { const g = fresh(); enact(g, t); ticks(g, 6); return g.run("G.S.OH.laws[0].items[0].out.spent") };
  const sen = cost("Pay $1,000 a year to every senior"), vet = cost("Pay $1,000 a year to every veteran");
  assert.ok(sen > vet * 2);
  const base = fresh(), targeted = fresh(), broad = fresh();
  enact(targeted, "Pay $2,000 a year to households earning under $30,000"); enact(broad, "Pay $2,000 a year to every senior");
  for (const g of [base, targeted, broad]) ticks(g, 6);
  assert.ok(S(targeted, "pov") < S(base, "pov")); assert.ok(S(targeted, "pov") < S(broad, "pov"));
  const o = targeted.run("G.S.OH.laws[0].items[0].out"); assert.ok(o.admin > 0 && o.enrolled > 0 && o.enrolled <= o.eligible);
});
test("administration costs raise total spending; programs ramp up", () => {
  const g = fresh(); enact(g, "Pay $500 a year to every child"); ticks(g, 1);
  const e1 = g.run("G.S.OH.laws[0].items[0].out.enrolled"); ticks(g, 3);
  assert.ok(g.run("G.S.OH.laws[0].items[0].out.enrolled") > e1);
  assert.ok(g.run("G.S.OH.px.adm") > 0);
});
test("grants spend for their term, then leave a decaying asset", () => {
  const g = fresh(); enact(g, "Grant $300 million to schools over 1 year"); ticks(g, 5);
  assert.equal(g.run("G.S.OH.laws[0].items[0].st"), "ended"); assert.ok(g.run("G.S.OH.ast.edu") > 0);
  const a = g.run("G.S.OH.ast.edu"); ticks(g, 2); assert.ok(g.run("G.S.OH.ast.edu") < a);
});
test("expiration: temporary provisions revert automatically", () => {
  const g = fresh(), sal = S(g, "tx.sal");
  enact(g, "Raise sales tax by 1 point for 2 years");
  assert.equal(S(g, "tx.sal"), sal + 1); ticks(g, 7); assert.equal(S(g, "tx.sal"), sal + 1);
  ticks(g, 1); assert.equal(S(g, "tx.sal"), sal); assert.equal(g.run("G.S.OH.laws[0].st"), "expired");
  const h = fresh(); enact(h, "Raise sales tax by 1 point until 2029"); ticks(h, 7); assert.equal(S(h, "tx.sal"), sal + 1); ticks(h, 1); assert.equal(S(h, "tx.sal"), sal);
  assert.equal(parse(h, "Raise sales tax by 1 point in 2 years expires in 1 year").bad.length, 1);
});
test("repeal and amend enacted laws", () => {
  const g = fresh(), sal = S(g, "tx.sal");
  enact(g, "Raise sales tax by 1 point", "Sales Surcharge Act");
  const r = parse(g, "Repeal the Sales Surcharge Act"); assert.equal(r.P[0].t, "repeal");
  const am = parse(g, "Amend the Sales Surcharge Act to raise sales tax by 0.5 points");
  assert.deepEqual(am.P.map(p => p.t), ["repeal", "tax"]);
  g.run(`enact(G.S.OH,{p:${JSON.stringify(am.P)},dl:0},"Amendment",G.n.q)`);
  assert.equal(S(g, "tx.sal"), sal + .5); assert.equal(g.run("G.S.OH.laws[0].st"), "repealed");
  assert.equal(parse(g, "Repeal the Nonexistent Act").bad.length, 1);
  assert.equal(parse(g, "Repeal the sales tax").P[0].t, "tax");
  // delayed repeal
  enact(g, "Raise property tax by 0.2 points", "Property Act"); const p0 = S(g, "tx.prop");
  g.run(`enact(G.S.OH,{p:${JSON.stringify(parse(g, "Repeal the Property Act in 2 quarters").P)},dl:0},"R",G.n.q)`);
  assert.equal(S(g, "tx.prop"), p0); ticks(g, 2); assert.equal(+S(g, "tx.prop").toFixed(2), +(p0 - .2).toFixed(2));
});
test("custom bill titles", () => {
  assert.equal(parse(fresh(), "Title: The Road Act\nSpend $100 million on roads").title, "The Road Act");
});
test("laws persist through save, export and import", () => {
  const g = fresh(); enact(g, "Cap rent increases at 2%\n", "Rent Cap Act"); enact(g, "Pay $500 a year to every senior", "Senior Act"); ticks(g, 3);
  const txt = g.run("saveText()"), parsed = JSON.parse(txt);
  assert.equal(parsed.v, g.run("SAVE_VER")); assert.equal(parsed.app, "republic");
  const h = fresh(); assert.equal(h.run(`loadText(${JSON.stringify(txt)})`), true);
  assert.equal(h.run("G.S.OH.laws.length"), 2); assert.equal(h.run("G.S.OH.laws[1].items[0].out.spent") > 0, true);
  ticks(h, 4); ticks(g, 4); assert.equal(S(h, "h"), S(g, "h"));
  assert.equal(h.run('loadText("garbage")'), false); assert.equal(h.run("G.S.OH.laws.length"), 2);
});
test("v2 saves with pending provisions migrate into laws", () => {
  const g = fresh(), s = JSON.parse(g.run("saveText()")); s.v = 2; delete s.G.lid;
  for (const id in s.G.S) delete s.G.S[id].laws;
  s.G.S.OH.pend = [{ due: 4, p: { t: "mw", d: 1 } }];
  assert.equal(g.run(`loadText(${JSON.stringify(JSON.stringify(s))})`), true);
  assert.equal(S(g, "laws[0].items[0].st"), "pending"); assert.equal(S(g, "pend.length"), 0);
  ticks(g, 4); assert.equal(S(g, "laws[0].items[0].st"), "active");
});
test("laws tab and draft analysis render with all mechanisms", () => {
  const g = fresh(); enact(g, "Cap rent increases at 3%. Build 20,000 homes over 4 years. Create a $500 child tax credit. Pay $300 a year to every veteran. Raise income tax by 1 point on incomes over $300,000. Exempt groceries from the sales tax. Grant $100 million to roads over 2 years", "Everything Act");
  ticks(g, 3);
  g.run("tab='Laws';render()"); assert.ok(g.el("app").innerHTML.includes("Everything Act"));
  g.run("TXT='Cap rent increases at 3%. Build 20000 homes over 4 years. Legalize marijuana';tab='Draft';an()");
  const html = g.el("app").innerHTML; assert.ok(html.includes("Rejected")); assert.ok(html.includes("partially supported"));
});
test("40-year simulation with laws stays finite and balanced", () => {
  const g = fresh(); g.run("lbills=function(){G.floor=[]}");
  enact(g, "Cap rent increases at 3%. Build 40,000 homes over 4 years. Create a $500 child tax credit. Pay $300 a year to every veteran. Raise income tax by 1 point on incomes over $300,000. Exempt groceries from the sales tax. Grant $100 million to roads over 2 years");
  ticks(g, 160);
  assert.equal(g.run("Object.values(G.S).every(s=>['u','w','pop','pov','h','res','inv'].every(k=>isFinite(s[k])))"), true);
});
