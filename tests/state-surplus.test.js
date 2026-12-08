"use strict";
// Other states piled up reserves of 0.7-1.4 years of spending in idle worlds (NASBO median about 0.13): tax relief was one law per state for ever and nothing spent a surplus.
// A legislature sitting on more than half a year of revenue now returns it (dated relief laws) or restores programs, as real laws in the lawbook.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const run = (rich) => {
  const g = newGame("OH", "D", 41); g.run("render=function(){}");
  const st = g.run("Object.keys(G.S).find(k=>k!=G.home&&k!='NH'&&k!='VT')");
  if (rich) g.run(`(()=>{const s=G.S.${st};s.res=2.2*rev(s)})()`);
  for (let q = 0; q < 48; q++) { g.run("tick(1);G.inbox=[]"); if (rich && q % 4 === 0) g.run(`(()=>{const s=G.S.${st};if(s.res<1.5*rev(s))s.res=1.5*rev(s)})()`); }
  return { st, laws: JSON.parse(g.run(`JSON.stringify((G.al.lb['${st}']||[]).filter(e=>e.r=="signed"||e.r=="override").map(e=>e.t))`)) };
};
test("a state with a standing surplus passes repeated dated relief or restoration laws", () => {
  const r = run(true);
  const dated = r.laws.filter(t => /(Taxpayer Relief Act|Budget Restoration Act) of 20\d\d$/.test(t));
  assert.ok(dated.length >= 2, `dated surplus laws in ${r.st} over 12 years: ${JSON.stringify(r.laws)}`);
  assert.equal(new Set(dated).size, dated.length, "each carries its own year");
});
test("a state without a surplus passes none", () => {
  const r = run(false);
  assert.deepEqual(r.laws.filter(t => /Relief Act of|Restoration Act of/.test(t)), []);
});
