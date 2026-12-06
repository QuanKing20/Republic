// Milestone 17: immigration is a real federal lever; House floor paths; completion-review regressions.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness");
const fresh = (seed = 41, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}"); return g; };
const tickN = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1)"); };
const lawFed = (g, txt, title = "Test Act") => g.run(`(()=>{const r=parse(${JSON.stringify(txt)},G.S.OH,true);if(r.bad.length)throw new Error(JSON.stringify(r.bad));const fid=G.lid;for(const id in G.S)enact(G.S[id],{p:r.P,t:${JSON.stringify(title)}},"[Federal] "+${JSON.stringify(title)},G.n.q,fid)})()`);

test("M17 immigration text parses into a federal provision with a size, and refuses to guess without one", () => {
  const g = fresh();
  assert.deepEqual(JSON.parse(g.run(`JSON.stringify(parse("Raise legal immigration by 20 percent",G.S.OH,true).P.map(p=>[p.t,p.d]))`)), [["immig", 20]]);
  assert.deepEqual(JSON.parse(g.run(`JSON.stringify(parse("Cut the number of visas by 30 percent",G.S.OH,true).P.map(p=>[p.t,p.d]))`)), [["immig", -30]]);
  assert.ok(g.run(`parse("Expand immigration",G.S.OH,true).bad.some(b=>/no size given/.test(b.why))`), "a bill with no size is reported, not dropped");
  assert.match(g.run("PROV.immig.val({d:150},{})"), /may not change by more than 100 percent/); assert.equal(g.run("PROV.immig.val({d:40},{})"), null);
});
test("M17 a state legislature cannot set immigration levels and the bill desk says so", () => {
  const g = fresh(42); g.run("G.off=0;syncSeat();TXT='Raise legal immigration by 20 percent. Spend $50 per person on education';ICH='SH';an()");
  assert.ok(g.run("DR.bad.some(b=>/only Congress can set immigration levels/.test(b.why))")); assert.equal(g.run("DR.P.some(p=>p.t=='immig')"), false);
});
test("M17 raising legal immigration changes migration, population and housing on identical seeds; cutting does the opposite", () => {
  const A = fresh(43), U = fresh(43), D = fresh(43);
  lawFed(U, "Raise legal immigration by 80 percent", "Immigration Act"); lawFed(D, "Cut legal immigration by 80 percent", "Restriction Act");
  for (const g of [A, U, D]) tickN(g, 24);
  assert.ok(U.run("G.F.imm") === 80 && D.run("G.F.imm") === -80, "the federal level is recorded: " + U.run("G.F.imm"));
  assert.ok(U.run("G.n.im") > 60 && D.run("G.n.im") < -60, "the national level settles near the law");
  const pop = g => g.run("G.S.OH.pop"), h = g => g.run("G.S.OH.h"), mg = g => g.run("G.S.OH.mig");
  assert.ok(pop(U) > pop(A) && pop(A) > pop(D), `population orders with immigration: ${pop(U)} ${pop(A)} ${pop(D)}`);
  assert.ok(mg(U) > mg(A) && mg(A) > mg(D), "net migration orders with immigration");
  assert.ok(h(U) > h(D), "housing costs respond to demand from newcomers");
});
test("M17 repealing the immigration law restores the baseline level", () => {
  const g = fresh(44); lawFed(g, "Raise legal immigration by 50 percent", "Immigration Act"); tickN(g, 2);
  assert.equal(g.run("G.F.imm"), 50);
  g.run("for(const id in G.S){const L=(G.S[id].laws||[]).find(x=>/Immigration Act/.test(x.title));if(L)repealLaw(G.S[id],L.id)}");
  assert.equal(g.run("G.F.imm"), 0, "the level returns to zero when the law ends");
});
test("M17 legislators' immigration beliefs shape their votes on an immigration bill", () => {
  const g = fresh(45);
  assert.ok(g.run("pvOf([{t:'immig',d:20}])[POLX.immig]") < 0, "raising intake pushes toward the open pole");
  assert.ok(g.run("pvOf([{t:'immig',d:-20}])[POLX.immig]") > 0, "cutting intake pushes toward the restrictive pole");
});

test("M17 defense spending is a federal law; it moves the index and, over years, readiness", () => {
  const g = fresh(46), h = fresh(46);
  assert.deepEqual(JSON.parse(g.run(`JSON.stringify(parse("Raise defense spending by 10 percent",G.S.OH,true).P.map(p=>[p.t,p.d]))`)), [["defense", 10]]);
  assert.ok(g.run(`parse("Raise defense spending",G.S.OH,true).bad.some(b=>/no size given/.test(b.why))`));
  g.run("G.off=0;syncSeat();TXT='Raise defense spending by 10 percent. Spend $50 per person on education';ICH='SH';an()");
  assert.ok(g.run("DR.bad.some(b=>/only Congress and the President set defense spending/.test(b.why))"));
  lawFed(g, "Raise defense spending by 40 percent", "Defense Act"); tickN(g, 1);
  assert.ok(g.run("G.F.dfx") > h.run("G.F.dfx") * 1.3, "the index rises with the law");
  tickN(g, 24); tickN(h, 24);
  assert.ok(g.run("G.fr.rd") > h.run("G.fr.rd") + 3, `readiness follows spending: ${g.run("G.fr.rd")} vs ${h.run("G.fr.rd")}`);
});
test("M17 a foreign crisis is a story whose responses change the real model; waiting is not free", () => {
  const mk = () => { const g = fresh(47); g.run("G.off=2;G.prs=G.me;G.me.P=1;G.n.q=12;frInit();G.fr.tn=60;G.fr.rd=50;G.fr.al=60;G.cap=4"); return g; };
  const d0 = mk(); const debt0 = d0.run("G.F.debt");
  const s = id => `(()=>{const s=STY.frc.mk();globalThis.__s=s;return s.id})()`;
  const dep = mk(); dep.run(s()); const sv = dep.run("__s.d.sev"); const tn1 = dep.run("G.fr.tn");
  dep.run("sxAsk(__s,false)"); assert.equal(dep.run("sxStatus(__s).k"), "decide", "the President has a real decision");
  const out = dep.run("STY.frc.act(__s,'deploy')"); assert.match(out, /Forces deploy/);
  assert.ok(dep.run("G.F.bp") > 2 && dep.run("G.fr.tn") < tn1 && dep.run("G.fr.rd") < 50, "deployment costs money (booked as a one-off federal outlay) and readiness and lowers tension");
  dep.run("fedStep()"); assert.ok(dep.run("G.F.debt") > debt0 + 0.5, "the booked cost reaches the federal debt at the next ledger step");
  const sa = mk(); sa.run(s()); const sk0 = sa.run("G.n.sk"); sa.run("STY.frc.act(__s,'sanction')"); assert.ok(sa.run("G.n.sk") > sk0, "sanctions raise the supply shock at home");
  const wt = mk(); wt.run(s()); const t0 = wt.run("G.fr.tn"); wt.run("STY.frc.act(__s,'wait')"); assert.ok(wt.run("G.fr.tn") > t0, "waiting lets tension grow");
  const tk = mk(); tk.run(s()); tk.run("G.cap=0"); assert.equal(tk.run("sxLock(G.cap>=1,'x')"), "x"); assert.equal(tk.run("STY.frc.act(__s,'talks')"), false, "talks need a schedule slot");
  // not the President: a briefing, never a fake decision
  const st = mk(); st.run("G.off=0;G.prs=G.gov;G.prs.id=G.prs.id"); st.run(s()); assert.equal(st.run("STY.frc.ask(__s)"), null);
  assert.equal(st.run("sxStatus(__s).k"), "read");
});
test("M17 a world crisis does not exist for a player with no office, and tension stays bounded over 30 idle years", () => {
  const g = fresh(48); g.run("G.off=-1;frInit();G.fr.tn=90;G.n.q=20"); assert.deepEqual(JSON.parse(g.run("JSON.stringify(STY.frc.scan())")), []);
  const h = fresh(49); for (let i = 0; i < 120; i++) h.run("frTick();G.n.q++");
  assert.ok(h.run("G.fr.tn>=5&&G.fr.tn<=95&&G.fr.rd>=5&&G.fr.rd<=100&&G.fr.al>=0&&G.fr.al<=100"));
});

test("M17 foreign affairs never consume the random streams, and viewing the Economy tab never creates state", () => {
  const a = fresh(50), b = fresh(50);
  a.run("render0=render0;tab='Economy';render0()"); assert.equal(a.run("G.fr===undefined"), true, "rendering creates nothing");
  for (let i = 0; i < 12; i++) { a.run("tick(1)"); b.run("tick(1)"); }
  assert.equal(a.run("R"), b.run("R"), "the main stream is identical whether or not the tab was viewed");
  const before = a.run("R"), sx = a.run("G.sx.r"); for (let i = 0; i < 20; i++) a.run("frTick();G.n.q++");
  assert.equal(a.run("R"), before); assert.equal(a.run("G.sx.r"), sx, "frTick leaves the story stream alone");
});

test("M17 fiscal: fifty idle years stay bounded on the seeds that used to spiral (taxes may rise further and a crisis reforms entitlements)", () => {
  for (const seed of [57, 58]) {
    const g = fresh(seed, "NY"); for (let i = 0; i < 200; i++) g.run("tick(1)");
    const o = g.run("({dpt:G.F.dpt,def:G.F.def})"); assert.ok(o.dpt < 260 && o.def < 16, `seed ${seed}: ${JSON.stringify(o)}`);
  }
});

test("M17 editorial: quarter labels before the game starts are real quarters; the budget office never prints a negative dollar sign", () => {
  const g = fresh(51);
  assert.deepEqual(JSON.parse(g.run("JSON.stringify([qlab(-1),qlab(-4),qlab(-50),qlab(0),qlab(5)])")), ["Q4 2026", "Q1 2026", "Q3 2014", "Q1 2027", "Q2 2028"]);
  const say = g.run("(()=>{const V0=parse('Cut the sales tax by 1 points',h0()).P;const b={id:99999,t:'Test',p:V0,sp:G.me,ch:'SH'};return JSON.stringify(witCands(b,V0).map(w=>w.say||''))})()");
  assert.match(say, /Scores the bill at a net (cost|gain) of \$\d+ per person a year/, "the budget office witness speaks: " + say.slice(0, 200));
  assert.ok(!/\$-\d/.test(say), "no $-6 style amounts");
});

test("M17 editorial: amending a bill that sets a level never pushes the minimum wage or a tax below its legal floor; committee chair race text uses a real plural", () => {
  const g = fresh(52);
  const r = JSON.parse(g.run(`JSON.stringify([scaleP([{t:"mw",d:-9.5,lvl:8.75}],2),scaleP([{t:"tax",k:"inc",d:-4,lvl:1}],3)])`));
  assert.equal(r[0][0].lvl, 7.25); assert.equal(r[0][0].d, -11);
  assert.equal(r[1][0].lvl, 0); assert.equal(r[1][0].d, -5);
  assert.ok(!/quarter\(s\)/.test(require("fs").readFileSync(require("path").join(__dirname, "../src/stories.js"), "utf8")), "no quarter(s) shorthand");
});

test("M17 elections: a candidate who already holds another seat in the chamber cannot also win the player's contest (no one sits twice)", () => {
  const g = fresh(55, "MI");
  const r = JSON.parse(g.run(`(()=>{G.n.q=7;const C=buildContest('seat',2029),M=members(C.ch),w=M.find(m=>!m.P&&m!==C.seat&&m.p!=C.seat.p),at=M.indexOf(w);C.res={winner:w};C.player=false;applyContest(C,[]);
    const ids=M.map(m=>m.id);return JSON.stringify({uniq:ids.length==new Set(ids).size,still:M.indexOf(w)==at,old:M.includes(C.seat),party:M.filter(m=>m.dist===C.seat.dist).length})})()`));
  assert.ok(r.uniq, "every member id appears once"); assert.ok(r.still, "the winner keeps the seat already held"); assert.ok(!r.old, "the defeated incumbent no longer sits");
});

test("M17 editorial: counts use the right plural and a deficit is never printed as a negative dollar amount", () => {
  const g = fresh(53);
  assert.deepEqual(JSON.parse(g.run(`JSON.stringify([cnt(1,"promise"),cnt(2,"promise"),cnt(0,"quarter"),cnt(1,"quarter")])`)), ["1 promise", "2 promises", "0 quarters", "1 quarter"]);
  g.run("G.S[G.home].res=-6;tab='State';render0()");
  const h = g.el("app").innerHTML; assert.ok(!/\$-\d/.test(h), "no $-6"); assert.match(h, /\$6 in debt each/);
});

test("M17 editorial: an enacted minimum-wage law reports the wage it set, not the wage plus the change again", () => {
  const g = fresh(42, "VT", "D");
  const r = JSON.parse(g.run(`(()=>{const s=G.S[G.home],m0=s.mw,L=enact(s,{t:"Wage Test",p:[{t:"mw",d:-3}]},"Wage Test",G.n.q);sched(s,G.n.q);return JSON.stringify([m0,s.mw,D(L.items[0].p,s),D({t:"mw",d:-30},{mw:8})])})()`));
  assert.equal(r[1], r[0] - 3); assert.equal(r[2], `cut minimum wage by $3.00 (to $${(r[0] - 3).toFixed(2)})`);
  assert.ok(!/\$-/.test(r[3]), "a preview never prints a negative wage: " + r[3]);
});
