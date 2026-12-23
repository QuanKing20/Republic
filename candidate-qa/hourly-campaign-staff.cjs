"use strict";
// CH151: campaign staff are hired for one campaign. They must leave (and stop being paid) when the player withdraws,
// loses the primary, switches races or the election is decided, and rehiring must pay the up-front fee again.
const test=require("node:test"),assert=require("node:assert/strict"),{runtime}=require("./long-career-continuity.cjs");
function newGame(st,pt,sd){
 const run=runtime(process.argv[2]||"desktop-preview");
 run("render=()=>{};startFresh();newGame("+JSON.stringify({st,pt,sd,nm:"Staff QA",start:"office",age:36})+");G.intro=0;MN.on=0");
 return {run};
}

function setup() {
  const g = newGame("VT", "D", 41); g.run("render=function(){}");
  g.run(`G.cash=500;G.run="gov";G.camp=buildContest("gov",NEXTY(),{npc:0});CD.sel="gov";hqHire("mgr",true);hqHire("pol",true)`);
  assert.equal(g.run("!!G.hq.mgr&&!!G.hq.pol"), true, "fixture: two staff hired");
  return g;
}
const staff = g => {
 assert.equal(g.run("Object.keys(G.hqStaff||{}).length"),0,"no stale staff records");
 return g.run("JSON.stringify(G.hq)");
};
const none = '{"mgr":0,"pol":0,"fld":0,"com":0}';

test("losing the primary dismisses the staff and charges no salary", () => {
  const g = setup();
  g.run(`(()=>{const C=G.camp;const s=cs(C,G.me);s.nid=0;s.fav=-60;s.ad=0;s.gnd=0;s.end=0;primResolve(C)})()`);
  assert.equal(g.run("inRace(G.camp)"), false);
  const c0 = g.run("G.cash"); g.run("hqPay(G.camp)");
  assert.equal(g.run("G.cash"), c0, "no salary after the loss");
  assert.equal(staff(g), none, "staff released");
});

test("withdrawing from the race releases the staff; resuming the shelved campaign needs a fresh hire", () => {
  const g = setup();
  g.run(`setRun("none")`);
  assert.equal(staff(g), none, "staff released on withdrawal");
  g.run(`setRun("gov")`);
  assert.equal(staff(g), none, "resumed campaign starts with no staff");
  const c0 = g.run("G.cash"); g.run(`hqHire("mgr",true)`);
  assert.ok(g.run("G.cash") < c0, "rehiring pays the hiring fee");
});

test("switching races releases the staff", () => {
  const g = setup();
  g.run(`setRun("seat")`);
  assert.equal(g.run("G.run"), "seat");
  assert.equal(staff(g), none, "gov staff do not carry to the seat race");
});

test("staff do not carry into the next election cycle", () => {
  const g = setup();
  g.run(`G.n.q=(G.camp.yr-2027)*4+3;campElection(G.camp.yr,[],0)`);
  assert.equal(staff(g), none);
});

test("a failed re-select of the same race keeps the staff", () => {
  const g = setup();
  g.run(`setRun("gov")`);
  assert.equal(g.run("!!G.hq.mgr"), true, "re-selecting the live race changes nothing");
});

test("missed filing ends payroll without spending campaign funds",()=>{
 const g=setup(),cash=g.run("G.cash");
 g.run("G.camp.fl=0;balFile=()=>false;balDeadline(G.camp)");
 assert.equal(g.run("G.camp"),null);
 assert.equal(g.run("G.cash"),cash);
 assert.equal(staff(g),none);
});
test("live payroll pays affordable roles and clears departed staff records",()=>{
 const g=setup();
 g.run('G.cash=hqQuote("pol").salary');
 assert.equal(g.run('hqPay(G.camp)===hqQuote("pol").salary&&G.cash===0&&!G.hq.mgr&&!G.hqStaff.mgr&&!!G.hq.pol'),true);
});
test("legacy staff survive loading without a charge and clear on settlement",()=>{
 const g=setup();
 g.run('G.camp.out="primary"');
 assert.equal(g.run("loadText(saveText())"),true);
 const before=g.run("saveText()"),seed=g.run("R"),cash=g.run("G.cash");
 assert.match(g.run("hqRetainedH(G.camp)"),/No further salaries/);
 assert.equal(g.run("hqPayroll()"),0);
 assert.equal(g.run("saveText()"),before);
 assert.equal(g.run("R"),seed);
 assert.equal(g.run("hqPay(G.camp)"),0);
 assert.equal(g.run("G.cash"),cash);
 assert.equal(staff(g),none);
});
