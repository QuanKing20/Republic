"use strict";
// Budget reconciliation (Congressional Budget Act of 1974, s.310; Byrd rule, s.313) needs a budget vehicle. A bill filed with no budget provision does not become one because
// a sweetener (a grant) was added to win cloture; otherwise the Byrd rule would strike the bill's substance and leave the grant as "the" law (cloture-negotiation.test.js found it).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
// run one Senate floor vote on a bill with stubbed tallies: 55 Yeas on passage (short of the 60 cloture needs), 51 on the reconciliation vote
const setup = (filed, ver) => {
  const g = newGame("OH", "D", 43); g.run("render=function(){}");
  return g.run(`(()=>{const ld=G.ld.USS,sp=members("USS").find(m=>!m.P&&m.p==ld.maj&&m.id!=ld.lead);
    const b=fileBill(mkB("Vehicle Test Act",${JSON.stringify(filed)},sp,h0(),G.bid++),"USS");b.st="calendar";b.ver={USS:${JSON.stringify(ver)}};
    const o=chamberVote;chamberVote=function(bb,ch,P,kind,need){const r=o.apply(this,arguments);if(bb===b){const y=kind=="reconciliation"?51:55;r.y=y;r.n=100-y-r.nv-(r.p||0)}return r};
    try{floor(b)}finally{chamberVote=o}
    return {st:b.st,route:b.hist.map(h=>h.ev),cf:b.cf||0,id:b.id}})()`);
};
test("a bill with no budget provision filed does not reconcile after a grant was added to it", () => {
  const r = setup([{ t: "defense", d: 5 }], [{ t: "defense", d: 5 }, { t: "grant", k: "inf", d: 20 }]);
  assert.ok(!r.route.includes("reconciliation"), "no reconciliation route: " + r.route.join(","));
  assert.ok(r.route.includes("cloture"), "the failed cloture vote is recorded");
});
test("a bill filed with a budget provision still may use reconciliation", () => {
  const r = setup([{ t: "grant", k: "inf", d: 20 }, { t: "defense", d: 5 }], [{ t: "grant", k: "inf", d: 20 }, { t: "defense", d: 5 }]);
  assert.ok(r.route.includes("reconciliation"), "route: " + r.route.join(","));
});
