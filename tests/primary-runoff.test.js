"use strict";
// A multi-candidate primary in a runoff state goes to a second ballot between the top two when nobody clears the threshold; other states never do.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function probe(st, sd) {
  const g = load();
  g.run(`newGame({st:"${st}",pt:"D",sd:${sd},nm:"QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}`);
  return JSON.parse(g.run(`JSON.stringify((()=>{const C=buildContest("gov",2030,{npc:1});if(C.hop.D.length<3||C.hop.R.length<3)return {skip:1};primStage(C);return ["D","R"].flatMap(p=>C.prim[p].rounds.map(r=>({p,n:r.n,k:r.res.length,top:r.res[0].sh})))})())`));
}
test("a three-way primary in Texas without a majority goes to a runoff of two; in Ohio it is decided on the first ballot", () => {
  let runoffs = 0, seen = 0;
  for (let sd = 1; sd <= 14; sd++) {
    const r = probe("TX", sd); if (r.skip) continue; seen++;
    for (const p of ["D", "R"]) {
      const rs = r.filter(x => x.p == p);
      if (rs.length == 2) { runoffs++; assert.equal(rs[1].n, "Runoff"); assert.equal(rs[1].k, 2); assert.ok(rs[0].top < 50); }
      else assert.ok(rs[0].top >= 50, "no runoff only when someone has a majority: " + JSON.stringify(rs));
    }
  }
  assert.ok(seen >= 8, "enough three-way fields: " + seen);
  assert.ok(runoffs >= 1, "a runoff occurs among " + seen * 2 + " Texas primaries");
  for (let sd = 1; sd <= 6; sd++) { const r = probe("OH", sd); if (!r.skip) assert.ok(r.every(x => x.n == "Primary"), "Ohio has no runoff"); }
});
