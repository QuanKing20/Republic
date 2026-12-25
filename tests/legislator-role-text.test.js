// The Executive tab's "Your role" line must describe what the player's own chamber really does.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
test("role text follows the office held", () => {
  const g = previewLoader()(); g.run(`newGame({st:"OH",pt:"D",sd:601,nm:"QA",start:"office",age:45});G.intro=0;MN.on=0;render=function(){}`);
  const t = o => g.run(`(()=>{G.off=${o};return xgRole()})()`);
  assert.ok(/House/.test(t(4)) && /Senate confirms/.test(t(4)) && !/you confirm nominees/.test(t(4)));
  assert.ok(/senator you confirm nominees/.test(t(5)));
  assert.ok(/pass budgets/.test(t(0)) && !/you confirm nominees/.test(t(0)));
});
