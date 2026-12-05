// Governors' term limits are state law (Ballotpedia, "States with gubernatorial term limits"; docs/research/candidacy.md) and bind players and NPCs the same way.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");
const game = (st = "OH", sd = 5) => { const g = newGame(st, "D", sd); g.run("render=function(){}"); return g; };
test("the rule table: 13 states have no limit, nine have a lifetime limit, Virginia bars succeeding oneself, the rest allow two in a row", () => {
  const g = game(); const r = JSON.parse(g.run(`JSON.stringify({none:Object.keys(G.S).filter(s=>govCap(s)>=99).sort(),life:Object.keys(G.S).filter(s=>govLife(s)).sort(),va:govCap('VA'),oh:govCap('OH'),ca:[govCap('CA'),govLife('CA')],tx:govCap('TX')})`));
  assert.equal(r.none.length, 13); assert.deepEqual(r.none, ["CT", "IA", "ID", "IL", "MA", "MN", "NH", "NY", "TX", "UT", "VT", "WA", "WI"]);
  assert.deepEqual(r.life, ["AR", "CA", "DE", "MI", "MO", "MS", "ND", "NV", "OK"]); assert.equal(r.va, 1); assert.equal(r.oh, 2); assert.deepEqual(r.ca, [2, true]); assert.equal(r.tx, 99);
});
test("a sitting governor is barred at the state's consecutive cap, in Virginia after one term, and never in a state with no limit", () => {
  const out = {};
  for (const [st, tm] of [["VA", 1], ["OH", 1], ["OH", 2], ["IL", 5]]) { const g = game(st, 6); out[st + tm] = JSON.parse(g.run(`JSON.stringify((()=>{const m=G.gov;m.tm=${tm};m.amb=1;return{el:eligible(m,'gov'),hope:hopefuls('gov',m.p,60,false).includes(m)}})())`)); }
  assert.equal(out.VA1.el, false); assert.equal(out.OH1.el, true); assert.equal(out.OH2.el, false); assert.equal(out.IL5.el, true, "Illinois has no limit");
  assert.equal(out.VA1.hope, false); assert.equal(out.IL5.hope, true);
});
test("in a lifetime-limit state a former governor with two wins can never run again; in a consecutive-limit state they can after sitting out", () => {
  const res = {};
  for (const st of ["CA", "OH"]) { const g = game(st, 7); res[st] = JSON.parse(g.run(`JSON.stringify((()=>{const m=Object.values(pool())[0]||G.USS.find(x=>!x.P);m.gn=2;m.amb=1;m.yrs=10;return{el:eligible(m,'gov'),age:ageOf(m)}})())`)); assert.ok(res[st].age >= 30, "the test person is old enough: " + res[st].age); }
  assert.equal(res.CA.el, false); assert.equal(res.OH.el, true);
});
test("the player faces the same rule and is told why", () => {
  const ca = game("CA", 8); const a = ca.run("G.off=1;G.me.tm=1;G.me.gn=2;eligP('gov')"), va = game("VA", 8), b = va.run("G.off=1;G.me.tm=1;G.me.gn=1;eligP('gov')"), il = game("IL", 8), c = il.run("G.off=1;G.me.tm=7;G.me.gn=7;eligP('gov')");
  assert.match(a, /lifetime|two terms/); assert.match(b, /Virginia|succeed/); assert.equal(c, "", "no limit in Illinois");
});
test("NPC governors in other states never exceed their state's consecutive limit over thirty years", () => {
  const g = game("OH", 9); for (let i = 0; i < 120; i++) g.run("tick(1);G.inbox=[]");
  const r = JSON.parse(g.run(`JSON.stringify(Object.keys(G.sx.gv).map(st=>{const m=who(G.sx.gv[st]);return{st,n:(m.tr||0)+1,cap:govCap(st)}}))`));
  assert.equal(r.length >= 45, true); const bad = r.filter(x => x.n > x.cap); assert.deepEqual(bad, []);
  assert.ok(r.some(x => x.cap < 99), "limited states exist");
});
