// The game seats winners at the turn of the year; the election-night text must not claim an oath on election night.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
test("a winner is told the oath comes in January, not that they are sworn in on election night", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:24,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  const t = g.run("consq({k:'seat',nom:{},ind:null,yr:2028},{winner:G.me})");
  assert.doesNotMatch(t, /You are sworn in/); assert.match(t, /oath in January/); assert.match(t, /turn of the year/);
});
