"use strict";
// Issue #169: a governor elected President (or otherwise promoted) used to stay listed as that state's governor until the
// state's next election date, years later. The lieutenant governor now succeeds within a quarter and the election date holds.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const BAD = "Object.entries(G.sx.gv).filter(([st,id])=>{const m=who(id);return !m||!/^Governor of/.test(m.now||'')||(G.prs&&G.prs.id==id)}).map(x=>x[0])";

test("no President or higher-office holder stays listed as another state's governor for more than a quarter", () => {
  let handovers = 0, quarters = 0;
  for (const sd of [1, 2, 3, 4, 5, 6]) {
    const g = newGame("OH", "D", sd); g.run("render=function(){}"); let run = 0;
    for (let i = 0; i < 100; i++) {
      g.run("tick(1)"); const bad = g.run(BAD);
      run = bad.length ? run + 1 : 0; assert.ok(run <= 1, `seed ${sd} quarter ${i}: ${bad.join(",")} still listed after a full quarter`);
    }
    handovers += g.run("G.al.ev.filter(e=>/after .* left for higher office/.test(e.t)).length");
    quarters += 100;
  }
  assert.ok(handovers >= 3, "the scenario must actually promote governors (" + handovers + ")");
});

test("the successor keeps the state's scheduled election quarter and the promoted governor keeps the higher office", () => {
  let checked = 0;
  for (const sd of [1, 2, 3, 4, 5, 6]) {
    const g = newGame("OH", "D", sd); g.run("render=function(){}");
    for (let i = 0; i < 100; i++) {
      const before = JSON.parse(g.run("JSON.stringify(Object.entries(G.sx.gv).map(([st,id])=>[st,id,who(id).gq]))"));
      g.run("tick(1)");
      for (const [st, id, gq] of before) {
        const nid = g.run(`G.sx.gv.${st}`); if (nid === id) continue;
        const old = g.run(`(m=>[m.now||'',m.out?1:0])(who(${id}))`);
        if (old[1] || !old[0] || /^Governor of/.test(old[0])) continue;      // an ordinary change of governor, not a promotion
        const n = g.run(`(m=>[m.gq,m.now])(who(${nid}))`);
                assert.ok(n[0] >= gq, `seed ${sd}: the election date does not move (${n[0]} vs ${gq})`);
        assert.equal(n[1], "Governor of " + st); checked++;
      }
    }
  }
  assert.ok(checked >= 3, "promotions were checked: " + checked);
});
