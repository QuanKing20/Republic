// The constituent story names the department, not the title of the person who runs it.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
test("constituent case title names a department", () => {
  const g = previewLoader()(); g.run(`newGame({st:"OH",pt:"D",sd:601,nm:"QA",start:"office",age:45});G.intro=0;MN.on=0;render=function(){}`);
  const t = g.run(`(()=>{const a=G.ex.ag.S.find(x=>x.id=="inf");const t=STY.con.mk("S",a);return STY.con.title(t)})()`);
  assert.match(t, /is stuck in the Transportation department$/); assert.ok(!/Director|Commissioner|Secretary/.test(t));
});
