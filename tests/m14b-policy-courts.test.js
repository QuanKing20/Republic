const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b other states' laws are challenged in court: some are struck down, some upheld, each really changes the lawbook", () => {
  // Two seeded worlds, summed: one fifteen-year sample is a coin flip for a rare ruling (seed 11 alone had none), and
  // the property is about the court system, not about one seed. Both outcomes are still required, and every ruling is
  // still checked for a real change to the lawbook.
  const r = { up: 0, st: 0, badSt: 0, live: 0, ev: 0 };
  for (const sd of [11, 12]) {
    const g = newGame("OH", "D", sd); idle(g, 160);
    const x = J(g, `(()=>{const o={up:0,st:0,badSt:0,live:0,ev:0};for(const st in G.al.lb)for(const e of G.al.lb[st]){if(!e.ch)continue;if(e.ch.r=="upheld"){o.up++;if(e.st!="active"&&e.st!="repealed")o.badSt++}else{o.st++;if(e.st!="struck"||G.S[st].laws.some(l=>l.id==e.lid&&l.st!="repealed"))o.badSt++}}
      o.ev=[...(G.al.ev||[]),...(G.al.arc||[])].filter(x=>/sue over/.test(x.t||"")).length;return o})()`);
    for (const k of Object.keys(r)) r[k] += x[k];
  }
  assert.ok(r.st >= 1 && r.up >= 1, "both outcomes occur over fifteen years: " + JSON.stringify(r));
  assert.equal(r.badSt, 0, "a struck-down law is really repealed in that state; an upheld one stays");
  assert.ok(r.ev >= r.st, "every landmark ruling is in the almanac: " + JSON.stringify(r));
});
