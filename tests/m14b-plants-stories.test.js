const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b stories spawn from real conditions over a long game, and every option runs", () => {
  let kinds = {}; for (const sd of [3, 9, 12, 15, 18]) { const g = newGame("OH", "D", sd); asGov(g);
    for (let i = 0; i < 130; i++) { g.run("G.off=1;tick(1);G.off=1;G.cap=4;G.inbox=[]");
      const o = J(g, `(()=>{const o=[];for(const s of G.sx.st){if(!["rate","grid","plant","ind"].includes(s.k)||!s.open||!s.pend)continue;const a=sxAskOf(s);if(a)o.push([s.id,s.k,a.opts.filter(x=>!x.lock).map(x=>x.id)])}return o})()`);
      for (const [id, k, opts] of o) { kinds[k] = (kinds[k] || 0) + 1; g.run(`G.cap=4;sxDo(${id},"${opts[(id + i) % opts.length]}")`); } }
    assert.ok(g.run("JSON.stringify(G.S.OH.en)").indexOf("NaN") < 0 && !/null/.test(g.run("JSON.stringify([G.S.OH.en.p,G.S.OH.en.rm,G.S.OH.en.H])")), "no NaN after playing them"); }
  for (const k of ["rate", "grid", "plant"]) assert.ok(kinds[k] >= 1, k + " stories occur: " + JSON.stringify(kinds));
});
