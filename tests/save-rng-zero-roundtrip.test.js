"use strict";
// CH151 #637: a save whose RNG state R is 0 loaded back as R=1 because migrate() used `+x.R||1`.
// The packaged preview must keep R=0 through loadText, and still default a missing R to 1.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = () => {
  const g = load();
  g.run(`newGame(${JSON.stringify({ st: "OH", pt: "D", sd: 42, nm: "QA", start: "office", age: 50 })});G.intro=0;MN.on=0;render=function(){};`);
  return g;
};
test("RNG state 0 survives a save/load round trip", () => {
  const g = mk();
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    R=(-0x6D2B79F5)|0;rnd();
    const text=saveText(),savedR=JSON.parse(text).R;
    const ok=loadText(text);
    return {savedR,ok,after:R};
  })())`));
  assert.equal(r.savedR, 0, "the constructed save has R=0");
  assert.equal(r.ok, true, "the save loads");
  assert.equal(r.after, 0, "R=0 must survive the round trip, not become 1");
});
test("a save with no RNG state still defaults to 1", () => {
  const g = mk();
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const x=JSON.parse(saveText());delete x.R;
    const ok=loadText(JSON.stringify(x));
    return {ok,after:R};
  })())`));
  assert.equal(r.ok, true, "a legacy save without R still loads");
  assert.equal(r.after, 1, "missing R keeps the old default");
});
