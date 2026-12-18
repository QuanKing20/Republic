"use strict";
// QA-9720bf: the player's two "Classroom Funding Act" bills differed by $61.93M and $61.96M, so exact-signature matching treated them as different measures and both were enacted in one quarter.
// provNear treats provisions as the same measure when everything but a dollar amount or rate matches and the amounts differ by at most 1%. Claude 2's suggestion (round to two significant
// digits) would put $61.5M and $62.4M in one bucket but $62.4M and $62.6M in two; a relative band has no boundary and cannot merge a 2% amendment.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame, load } = require("./harness.js");
const g = load(); const near = (a, b) => g.run(`provNear(${JSON.stringify(a)},${JSON.stringify(b)})`);
const gr = d => [{ t: "grant", k: "edu", d }];
test("provNear: the QA-9720bf amounts are one measure", () => { assert.equal(near(gr(61.93), gr(61.96)), true); assert.equal(near(gr(61.54), gr(61.58)), true); assert.equal(near(gr(77.36), gr(77.51)), true); });
test("provNear boundaries: 1% merges, 1.1% and 2% do not, and the band is relative to the larger amount", () => {
  assert.equal(near(gr(100), gr(100.99)), true, "just under 1%");
  assert.equal(near(gr(100), gr(101.2)), false, "a 1.2% difference is a different bill");
  assert.equal(near(gr(100), gr(102)), false, "a 2% amendment is a different bill");
  assert.equal(near(gr(1000), gr(1009)), true); assert.equal(near(gr(1000), gr(1050)), false, "5% is not merged however many digits agree");
  assert.equal(near(gr(62.4), gr(62.6)), true, "no rounding boundary falls between 62.4 and 62.6");
  assert.equal(near(gr(61.5), gr(62.4)), false, "1.5% apart is two bills (a two-digit bucket would merge them)");
});
test("provNear never merges different policies", () => {
  assert.equal(near(gr(50), [{ t: "grant", k: "inf", d: 50 }]), false, "different area");
  assert.equal(near(gr(50), [{ t: "sp", k: "edu", d: 50 }]), false, "different provision type");
  assert.equal(near(gr(50), gr(50).concat(gr(5))), false, "an extra provision");
  assert.equal(near(gr(50), gr(-50)), false, "opposite sign");
  assert.equal(near(gr(0), gr(0.001)), false, "zero against a nonzero amount");
  assert.equal(near([{ t: "tax", k: "inc", d: 0.5, g: "rich" }], [{ t: "tax", k: "inc", d: 0.5, g: "poor" }]), false, "a different group");
  assert.equal(near(gr(50), gr(50)), true, "identical");
  assert.equal(near([{ t: "sp", k: "edu", d: 50 }, { t: "sp", k: "hlt", d: 30 }], [{ t: "sp", k: "hlt", d: 30.1 }, { t: "sp", k: "edu", d: 50.2 }]), true, "order does not matter");
  assert.equal(near([{ t: "sp", k: "edu", d: 50 }, { t: "sp", k: "hlt", d: 30 }], [{ t: "sp", k: "hlt", d: 30.1 }, { t: "sp", k: "edu", d: 60 }]), false, "one provision materially different");
});
test("a near-identical second bill is not filed and a materially different one is", () => {
  const w = newGame("OH", "D", 3); w.run("render=function(){}");
  const file = d => w.run(`(()=>{const P=[{t:"sp",k:"edu",d:${d}}];const t=liveTwin("SH",P);if(t)return "twin:"+t.id;const b=fileBill(mkB("Classroom Funding Act",P,{id:0,p:G.me.p},h0(),G.bid++),"SH");return "filed:"+b.id})()`);
  assert.match(file(61.93), /^filed:/);
  assert.match(file(61.96), /^twin:/, "$61.96M against the live $61.93M bill");
  assert.match(file(64), /^filed:/, "a 3% larger appropriation is a different bill");
});
test("two live near-identical bills are consolidated: the chamber takes up one and sets the other aside", () => {
  const w = newGame("OH", "D", 4); w.run("render=function(){}");
  const r = JSON.parse(w.run(`(()=>{const me={id:0,p:G.me.p},a=fileBill(mkB("Classroom Funding Act",[{t:"sp",k:"edu",d:61.93}],me,h0(),G.bid++),"SH"),b=fileBill(mkB("School Funding Act",[{t:"sp",k:"edu",d:61.96}],me,h0(),G.bid++),"SH");mergeTwins();return JSON.stringify({a:a.st,b:b.st,why:b.why})})()`));
  assert.deepEqual([r.a, r.b], ["committee", "dead"]); assert.match(r.why, /nearly identical/);
});
