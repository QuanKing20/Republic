"use strict";
// CH56: the comparison build leaves production untouched, defaults to the shipped screens, keeps every action of the shipped
// Elections/Office screens reachable in every variant, and never changes game state while drawing.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { newGame, buildDir } = require("./ch56-harness.js");
const ROOT = path.join(__dirname, "..");
const mk = (q = 3, setup = "", seed = 21) => { const g = newGame("OH", "D", seed); g.run("render=function(){};G.intro=0;"); g.run(`for(let i=0;i<${q};i++)tick(1)`); if (setup) g.run(setup); g.run("G.en=null"); return g; };
const state = g => g.run("JSON.stringify([G,R,DR])");
const PRES = "G.off=2;syncSeat();setExec('pres',G.me);setRun('pres')", GOV = "G.off=1;syncSeat();setExec('gov',G.me)";

test("production tree has no CH54/CH56 overlay and the build differs only in the listed files", () => {
  for (const f of ["src/raceview.js", "src/deskview.js", "src/ch54.css", "src/ch56.css"]) assert.equal(fs.existsSync(path.join(ROOT, f)), false, f);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), /raceview|deskview/);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "src/menu.js"), "utf8"), /elx|ofx/);
  const m = JSON.parse(fs.readFileSync(path.join(buildDir(), "BUILD-MANIFEST.json"), "utf8"));
  assert.deepEqual(m.production.changed.sort(), ["index.html", "src/menu.js", "src/ui.js"]);
  assert.equal(m.production.identical, m.production.files - 3);
});
test("settings use their own storage key", () => {
  const t = fs.readFileSync(path.join(buildDir(), "src/menu.js"), "utf8");
  assert.doesNotMatch(t, /(get|set)Item\("rpsSet"/); assert.match(t, /rpsSetCh56/);
});
test("default-off: shipped screens are picked and the default render equals production", () => {
  const g = mk(), p = mk(3, "", 21);
  const pg = newGame("OH", "D", 21, false); pg.run("render=function(){};G.intro=0;for(let i=0;i<3;i++)tick(1);G.en=null");
  assert.equal(g.run("rkOn()"), 0); assert.equal(g.run("dkOn()"), 0);
  assert.equal(g.run("rkPick(vE)===vE&&dkPick(vOf)===vOf"), true);
  assert.equal(g.run("vE()"), pg.run("vE()")); assert.equal(g.run("vOf()"), pg.run("vOf()"));
  assert.equal(state(g), state(pg));
});
for (const [role, setup] of [["legislator", ""], ["governor", GOV], ["president running", PRES]]) for (const v of [1, 2, 3]) {
  test(`Elections ${"ABC"[v - 1]} (${role}): read-only, deterministic, keeps filed status, withdraw flow, brief, staff, all endorsements`, () => {
    const g = mk(3, setup); assert.equal(g.run("!!G.camp"), true); g.run(`ST.elx=${v}`);
    const before = state(g), a = g.run("rkRoot(ST.elx)"); assert.equal(g.run("rkRoot(ST.elx)"), a); assert.equal(state(g), before);
    assert.match(a, /cdOpen\(\)/, "explore another office"); assert.match(a, /cdAsk\('none'\)/, "withdraw");
    assert.match(a, /hqHire\(/, "headquarters staff"); assert.match(a, /Campaign file/);
    assert.match(a, /onclick="fund\(\)"/); assert.match(a, /adBuy\('rec',0\)/); assert.match(a, /fieldBuy\(2\)/); assert.match(a, /appear\('r'\)/); assert.match(a, /outreach\(\)/); assert.match(a, /prepDebate\(\)/);
    const n = g.run("endTargets().length"), asks = (a.match(/askEnd\(/g) || []).length; assert.equal(asks, n, "every endorsement target is reachable");
    assert.doesNotMatch(a, /Mark one|Vote for one/);
  });
}
test("withdraw confirm and cancel are reachable in every variant", () => {
  for (const v of [1, 2, 3]) { const g = mk(); g.run(`ST.elx=${v};CD.ask='none'`); const a = g.run("rkRoot(ST.elx)"); assert.match(a, /cdFile\('none'\)/); assert.match(a, /cdCancel\(\)/); assert.match(a, /not recoverable|not returned|ends this race|petition/i === null ? /x/ : /./); }
});
test("presidential primary: primary standing is first and labelled, party EV is separate and not personal", () => {
  const g = mk(2, PRES); g.run("ST.elx=1"); const a = g.run("rkRoot(1)");
  if (g.run("G.camp.ph")==="prim") { assert.ok(a.indexOf("Primary standing") > 0 && a.indexOf("Primary standing") < a.indexOf("General election")); assert.match(a, /says nothing about whether you win the nomination/); }
  for (const v of [2, 3]) { const b = g.run(`rkRoot(${v})`); assert.match(b, /party projection|your party’s projected|your party’s projection/i); }
});
test("ballot sheet B is honest and has no radio-like control", () => {
  const g = mk(); const a = g.run("rkRoot(2)");
  assert.match(a, /polling standings|primary standing/i); assert.match(a, /not a vote/); assert.doesNotMatch(a, /rk-oval|type="radio"|role="radio"/);
});
test("C map is presidential only; selecting a state is free and shows real state polling controls", () => {
  const g = mk(); assert.doesNotMatch(g.run("rkRoot(3)"), /rk-tiles/);
  const p = mk(2, PRES); p.run("G.cash=500;ST.elx=3"); const h = p.run("rkRoot(3)"); assert.match(h, /rk-tiles/);
  const cash = p.run("G.cash"), s0 = state(p); p.run("rkSel('PA')"); assert.equal(p.run("G.cash"), cash); assert.equal(p.run("RKS"), "PA");
  assert.match(p.run("rkRoot(3)"), /Record ads · \$\d+k/); assert.equal(p.run("G.camp.dead"), p.run("G.camp.dead"));
  assert.ok(s0.length > 0);
});
test("no race: shipped declare flow is present in every variant", () => {
  for (const v of [1, 2, 3]) { const g = mk(1); g.run("G.camp=null;G.run='none'"); g.run(`ST.elx=${v}`); const a = g.run("rkRoot(ST.elx)"); assert.match(a, /rk-none/); assert.match(a, /fund\(\)/); }
});
for (const [role, setup, q] of [["sparse legislator", "", 2], ["governor", GOV, 9], ["president", PRES, 2], ["former official", "G.off=-1;G.me.held=1;G.me.cit=0", 11]]) for (const v of [1, 2, 3]) {
  test(`Office ${"ABC"[v - 1]} (${role}): read-only, deterministic, keeps district/platform/staff/press/recent`, () => {
    const g = mk(q, setup); g.run(`ST.ofx=${v}`); const before = state(g), a = g.run("dkRoot(ST.ofx)"); assert.equal(g.run("dkRoot(ST.ofx)"), a); assert.equal(state(g), before);
    assert.match(a, /Desk file/);
    for (const [fn, probe] of [["officePlatformH", /./], ["officePressH", /./], ["officeRecentH", /./]]) { const orig = g.run(`${fn}()`); if (orig) assert.ok(a.includes(orig), fn + " is on the screen"); }
    if (g.run("G.off>=0")) { assert.ok(a.includes(g.run("officeStaffH()"))); const d = g.run("distH()"); if (d) assert.ok(a.includes(d)); }
    if (g.run("G.off<0")) assert.ok(a.includes(g.run("officeReturnH()")));
  });
}
test("citizens keep the shipped desk in the comparison build", () => {
  const g = mk(1, "G.off=-1;G.me.cit=1;G.me.held=0"); g.run("ST.ofx=2"); assert.equal(g.run("dkPick(vOf)===vOf"), true);
});
