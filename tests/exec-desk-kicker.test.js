// The executive desk card above the inbox desk must not carry the same "Your desk" kicker, or the page reads as two desks.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
test("a vacancy card is labelled as the executive desk, not 'Your desk'", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:21,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;G.off=1;setExec("gov",G.me);ags(exLv())[0].head=0;`);
  const h = g.run("officeExecDeskH()");
  assert.match(h, /has no confirmed head/);
  assert.match(h, /command-kicker">Executive desk</);
  assert.doesNotMatch(h, /command-kicker">Your desk</);
});
