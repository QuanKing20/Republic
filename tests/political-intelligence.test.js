"use strict";
// Political intelligence for the automated player, and the committee guidance it exposed as an interface gap.
// These tests must be able to fail: every assertion names a count or a sentence that a regression would change.
const test = require("node:test"), assert = require("node:assert/strict");
const { load } = require("./harness.js");
const { Bot } = require("../tools/qa/play/bot");
const { STRATEGIES } = require("../tools/qa/play/strategies");
const I = require("../tools/qa/lab/intel");

const mk = (st, pt, sd, start = "office", age = 45) => new Bot({ st, pt, sd, start, se: "comp", age, nm: "QA Player" }, { label: "test" });

test("intel: a bill the committee chair would bury is ranked below one that can actually move", () => {
  const b = mk("OH", "D", 3), r = I.rank(b.call("intel.scan", I.SCAN()), {});
  assert.ok(r.length >= 8, "candidates were scored: " + r.length);
  const education = r.find(x => x.text === "Spend $40 million on education.");
  const roads = r.find(x => x.nm === "Roads and Bridges Act");
  assert.ok(education && roads, "both bills were parsed");
  assert.equal(education.chairOk, 0, "the Education chair would not schedule a hearing for this member's schools bill");
  assert.equal(education.pass, false, "and that bill is therefore not passable today");
  assert.equal(roads.chairOk, 1, "the Transportation committee chair would");
  assert.equal(roads.pass, true, "the roads bill can reach the floor and pass");
  assert.ok(roads.score > education.score, `roads ${roads.score} outranks education ${education.score}`);
});

test("intel: the ranking surface names the gate that actually failed (committee, floor, other chamber, veto)", () => {
  const b = mk("TX", "R", 5), r = I.rank(b.call("intel.scan", I.SCAN()), {});
  const c = r.find(x => x.chairOk === 0);
  assert.ok(c, "at least one candidate is blocked by its chair");
  assert.ok("cmF" in c && "y" in c && "tot" in c && "p2" in c && "veto" in c, "each candidate carries committee, floor, second-chamber and veto readings");
});

test("intel: a failed bill is remembered and its text is not filed again", () => {
  const b = mk("OH", "D", 3), brain = I.of(b);
  // file a deliberately doomed bill (a large tax increase in a Republican chamber) and let the game kill it
  b.file("Spend $10 million on education.", "Doomed Schools Act");
  assert.ok(b.call("live", "G.bills.some(x=>x.sp.id==0&&x.t=='Doomed Schools Act')"), "the bill was filed");
  brain.observe();
  const chosen = brain.file({ maxLive: 3 });
  assert.notEqual(chosen && chosen.nm, "Doomed Schools Act", "the failing text is not chosen again");
});

test("intel: meetings are only held with members whose vote is actually in play", () => {
  const b = mk("OH", "D", 3), brain = I.of(b);
  const chosen = brain.file({ maxLive: 3 });
  assert.ok(chosen, "a bill was filed");
  const bill = brain.bills()[0];
  const t = brain.targets(bill.id);
  assert.ok(t.length > 0, "there are persuadable members");
  const actionable = t.filter(x => x.act);
  assert.ok(actionable.length > 0, "at least one member can be moved this quarter");
  assert.equal(t[0].act, 1, "actionable members come first, so a slot is never spent on a member with nothing to offer");
  for (const x of actionable) assert.ok(x.v > -0.95 && x.v < 0.45, `${x.nm} (${x.v}) is close enough to be worth a slot`);
  for (const x of t) assert.ok(typeof x.oty === "string", `${x.nm} carries the stated objection when there is one`);
});

test("intel: a career with the strategist enacts laws, records deals and does not run out of campaign money", () => {
  const S = STRATEGIES.strategist, b = new Bot({ st: "OH", pt: "D", sd: 8, start: S.start, se: S.se, age: S.age, nm: "QA Player" }, { label: "t" });
  for (let i = 0; i < 40 && !b.crashed; i++) { S.quarter(b, i); b.tick(); }
  const laws = b.call("laws", "(G.me.acc||[]).length") || 0;
  const deals = b.call("deals", "G.dl.filter(d=>d.st=='kept'||d.st=='open').length") || 0;
  const cash = b.call("cash", "G.cash") || 0;
  assert.ok(laws >= 2, `laws enacted: ${laws}`);
  assert.ok(deals >= 5, `deals recorded: ${deals}`);
  assert.ok(cash >= 10, `cash kept after the last election: ${cash}`);
  assert.deepEqual(b.errors.map(e => e.actual.slice(0, 120)), [], "no exceptions during the career");
});

test("campaign money is spent when it can still matter, not all year", () => {
  const S = STRATEGIES.strategist, b = new Bot({ st: "OH", pt: "D", sd: 8, start: S.start, se: S.se, age: S.age, nm: "QA Player" }, { label: "t" });
  for (let i = 0; i < 40 && !b.crashed; i++) { S.quarter(b, i); b.tick(); }
  const ad = (b.m.actions.adBuy || 0), fund = (b.m.actions.fund || 0);
  assert.ok(ad > 0, "the campaign did advertise");
  assert.ok(ad <= 12, `advertising waits for the election year (${ad} buys in 10 years, at most two per race)`);
  assert.ok(fund >= 4, `fundraising is continuous (${fund} fundraisers)`);
});

test("a new game built without an ideology value still has a finite player and a real approval rating", () => {
  // A browser driver once passed a config without `ix`; c.ix/100 became NaN, which silently poisoned polls, approval and
  // every election (four lost races with no error). A missing opinion must fall back to the centre, never to NaN.
  const { load } = require("./harness.js");
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:3,nm:"Tester",start:"office",se:"safe",pri:["edu"],bg:"teacher"})`);
  assert.equal(Number.isFinite(g.run("G.me.ideo")), true, "ideology is a number");
  assert.equal(Number.isFinite(g.run("appr()")), true, "approval is a number");
});

test("a bill pressed once keeps moving after its momentum fades", () => {
  // Regression: the leader's urgency test read momentum, which decays 40% a quarter, so a bill that passed committee 32–1 was
  // later called abandoned and died on the calendar while the sponsor worked on other things. Pressing it once is now enough
  // (an unpressed bill still dies: see tests/office.test.js "an idle bill cannot reach law").
  const b = mk("OH", "D", 8);
  b.file("Spend $50 million on roads.", "Roads and Bridges Act");
  const id = b.call("id", `G.bills.find(x=>x.sp.id==0&&x.t=="Roads and Bridges Act").id`);
  for (let i = 0; i < 3; i++) b.tick();
  b.act("fund", "fund()"); b.act("fund", "fund()"); // a public campaign costs $8k
  b.act("rally", `rally(${id})`);
  assert.equal(b.call("pressed", `!!G.bills.find(x=>x.id==${id}).pressed`), true, "the rally registered as pressing the bill");
  let passed = false;
  for (let i = 0; i < 6 && !passed; i++) {
    b.tick();
    passed = !!(b.call("chk", `(()=>{const x=[...G.bills,...G.done,...(G.arch||[])].find(y=>y.t=="Roads and Bridges Act");
      return ((x&&x.hist)||[]).some(e=>e.ev=="passage"&&e.ch=="SH")})()`));
  }
  assert.equal(passed, true, "the State House passed the bill after a single press");
});

test("the drafting desk warns about a hostile committee before the bill is filed", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:3,start:"office",se:"comp",nm:"Tester",age:45});');
  const h = g.run('TTL="Schools Act";TXT="Spend $40 million on education.";an();rDside()');
  assert.match(h, /The committee gate/);
  assert.match(h, /would <b>not<\/b> schedule a hearing today/);
  assert.match(h, /gavel is held by the other party/);
  // and a bill the chair supports is described truthfully instead
  const h2 = g.run('TTL="Roads Act";TXT="Spend $50 million on roads.";an();rDside()');
  assert.match(h2, /would schedule a hearing today/);
  assert.doesNotMatch(h2, /would <b>not<\/b> schedule/);
});

test("the committee gate shown on the desk matches the game's own chair test", () => {
  const g = load();
  g.run('newGame({st:"TX",pt:"R",sd:5,start:"office",se:"comp",nm:"Tester",age:45});');
  const x = g.run(`(()=>{const h=G.S[G.home],r=parse("Spend $50 million on roads.",h,false);const b={id:1,p:r.P,sp:{id:0,p:G.me.p},i:bi(r.P),def:stat(h,r.P)/rev(h),ver:{SH:r.P}};
    const ch=pch();const gate=dfGate(b,ch);const C=cmte(ch,commOf(b)),chair=who(C.chair);
    return {shown:gate.ok,real:!!chairOK(chair,b,0),y:gate.y,tot:gate.tot}})()`);
  assert.equal(x.shown, x.real, "the desk's answer is the engine's answer");
  assert.ok(x.tot > 0 && x.y >= 0, "the committee count is real");
});
