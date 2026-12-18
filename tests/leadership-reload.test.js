// Institutional leadership held by the player (committee chair, ranking member, chamber leader) must survive save and load,
// and the reloaded career must play out exactly like the one that never quit, through office changes as well.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

const CH = { 3: "SS", 4: "USH", 5: "USS" };
const lead = (off, seed, how) => {
  const g = newGame("OH", "D", seed);
  g.run("render=function(){};scandal=function(){};G.bills=[];G.inbox=[];pchron('Won the first race');G.me.acc=G.me.acc||[];G.me.acc.push({t:'Law one',iss:['edu'],q:G.n.q});G.off=" + off + ";syncSeat()");
  const c = CH[off];
  if (how == "chair") g.run(`G.cm.${c}[0].chair=0`);
  if (how == "rank") g.run(`G.cm.${c}[0].chair=G.cm.${c}[0].mem.find(i=>i)||1;G.cm.${c}[0].rank=0`);
  if (how == "leader") g.run(`G.ld.${c}.lead=0`);
  if (how == "minority") g.run(`G.ld.${c}.min=0`);
  return g;
};
const inst = g => g.run("JSON.stringify(instLead())");
const state = g => JSON.parse(g.run("saveText()")).G;
const ticks = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1);G.inbox=[];pchron('Quarter '+G.n.q)"); };

for (const off of [3, 4, 5]) for (const [how, pts] of [["chair", 3], ["rank", 1.5], ["leader", 6], ["minority", 6]]) {
  test(`${CH[off]} ${how}: standing is kept by a save and load and is the same 12 quarters later`, () => {
    const g = lead(off, 90 + off, how);
    assert.equal(JSON.parse(inst(g)).pts, pts, "the leadership is counted before saving");
    const text = g.run("saveText()"), before = JSON.parse(text).G, i0 = inst(g);
    ticks(g, 12); const liveI = inst(g), live = state(g);
    assert.ok(g.run(`loadText(${JSON.stringify(text)})`)); assert.equal(inst(g), i0, "standing identical right after loading"); assert.deepStrictEqual(state(g), before);
    ticks(g, 12); assert.equal(inst(g), liveI, "standing identical 12 quarters later"); assert.deepStrictEqual(state(g), live, "stored state identical, field for field");
  });
}

test("the ladder of offices is the same after a reload at every step", () => {
  const g = newGame("OH", "D", 77); g.run("render=function(){};scandal=function(){};G.bills=[];G.inbox=[];pchron('a');G.me.acc=G.me.acc||[];G.me.acc.push({t:'x',iss:['edu'],q:0})");
  for (const [off, x] of [[0, ""], [3, ""], [4, ""], [5, ""], [1, "setExec('gov',G.me)"], [2, "setExec('pres',G.me)"], [4, ""], [-1, ""], [0, ""]]) {
    g.run(`G.off=${off};syncSeat();${x}`);
    const seats = g.run(`["SS","USH","USS"].map(c=>members(c).filter(m=>m.P).length).join("")+"/"+G.leg.filter(m=>m.P).length`);
    const text = g.run("saveText()"), before = JSON.parse(text).G;
    assert.ok(g.run(`loadText(${JSON.stringify(text)})`)); assert.deepStrictEqual(state(g), before, `office ${off}: loading changes nothing`);
    assert.equal(g.run(`["SS","USH","USS"].map(c=>members(c).filter(m=>m.P).length).join("")+"/"+G.leg.filter(m=>m.P).length`), seats, `office ${off}: still exactly the same seats`);
    ticks(g, 6); const live = state(g);
    assert.ok(g.run(`loadText(${JSON.stringify(text)})`)); ticks(g, 6); assert.deepStrictEqual(state(g), live, `office ${off}: 6 quarters after a reload are identical`);
  }
});
