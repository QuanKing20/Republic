// Standing guidance folds under "How this works" after a player's first two quarters in office.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
test("guidance is open at first and folded later", () => {
  const g = previewLoader()(); g.run(`newGame({st:"OH",pt:"D",sd:601,nm:"QA",start:"office",age:45});G.intro=0;MN.on=0;render=function(){}`);
  g.run("G.yrs=0"); const a = g.run("howH('Trust is built.')"); assert.ok(!a.includes("<details")); assert.ok(a.includes("Trust is built."));
  g.run("G.yrs=1"); const b = g.run("howH('Trust is built.')"); assert.ok(b.includes("<details") && b.includes("How this works") && b.includes("Trust is built."));
});
