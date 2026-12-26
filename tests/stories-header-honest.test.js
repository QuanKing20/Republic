// The Stories tab must not say nothing is waiting on the player while the Office desk holds decisions.
const test = require("node:test"), assert = require("node:assert");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
test("the Stories header counts only story files and points to the desk when decisions wait there", () => {
  // Find a seed where a story file is open and none needs a decision, so the test does not depend on one lucky seed.
  let run = null;
  for (let sd = 5; sd < 60 && !run; sd++) {
    const r = runtime(ROOT);
    r(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:${sd},nm:"T",start:"office",age:40});MN.on=0;G.intro=0`);
    r("for(let i=0;i<5;i++)tick(1);G.en=null");
    if (+r("sxOpen().filter(s=>s.sc==G.home&&sxStatus(s).k!='decide').length") > 0 && +r("sxOpen().filter(s=>sxStatus(s).k=='decide').length") == 0 && +r("openI().length") > 0) run = r;
  }
  assert.ok(run, "fixture: a seed with an open story file, none needing a decision, and desk items exists");
  const had = +run("openI().length"); assert.ok(had > 0, "the desk has decisions after a few quarters");
  const some = run("cpStoriesH()");
  assert.match(some, /No file needs a decision/); assert.match(some, /decisions on your desk are listed under Office/);
  run("G.inbox.length=0");
  const none = run("cpStoriesH()");
  assert.match(none, /No file needs a decision/); assert.doesNotMatch(none, /Nothing is waiting on you|listed under Office/);
});
