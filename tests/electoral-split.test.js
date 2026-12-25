"use strict";
// Maine and Nebraska split their electoral votes by congressional district; every other state is winner-take-all; the total stays 538.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function game(sd) {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:${sd},nm:"QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}`);
  return g;
}
test("with the 2024 leans, the district rule gives Maine 3 to 1 and Nebraska 4 to 1 for the Republican, as in 2024", () => {
  const g = game(3);
  const r = JSON.parse(g.run(`JSON.stringify({me:stEV("ME",G.S.ME.lean,"D",dl=>dl>0?"D":"R"),ne:stEV("NE",G.S.NE.lean,"R",dl=>dl>0?"D":"R")})`));
  assert.deepEqual(r.me, { D: 3, R: 1, I: 0 }, "Harris carried Maine statewide and ME-1, Trump ME-2");
  assert.deepEqual(r.ne, { D: 1, R: 4, I: 0 }, "Trump carried Nebraska statewide, NE-1 and NE-3; Harris NE-2");
});
test("a whole election counts 538 electoral votes, and a sweep of every state still gives the two split states their district splits", () => {
  const g = game(4);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const C=buildContest("pres",2028,{npc:1});primStage(C);
    stRes=function(C,id,dl){return {V:{D:dl>0?60:40,R:dl>0?40:60,I:0},sh:dl>0?60:40,w:dl>0?"D":"R",P:null}};
    const res=resolve(C);return {tot:res.ev.D+res.ev.R+res.ev.I,me:res.st.ME.ev,ne:res.st.NE.ev,oh:res.st.OH.ev||null,w:res.ev}})())`));
  assert.equal(r.tot, 538);
  assert.deepEqual(r.me, { D: 3, R: 1, I: 0 });
  assert.deepEqual(r.ne, { D: 1, R: 4, I: 0 });
  assert.equal(r.oh, null, "Ohio is winner-take-all");
});
