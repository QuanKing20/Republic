// Long-career save fixtures for the browser benchmarks (tools/pack-bench-browser.js, tools/save-ui-check.js).
// Generated once into the temp directory by playing an idle Ohio career, then reused, so a reviewer can run the
// benchmarks without any hidden setup. Node harness speed, not browser speed: q400 takes about two minutes.
const fs = require("fs"), path = require("path"), os = require("os");
const DIR = path.join(os.tmpdir(), "rpbench");
function play(quarters) {
  const { newGame } = require("../tests/harness");
  const g = newGame("OH", "D", 42);
  g.run("render=function(){}");
  for (let q = 1; q <= quarters; q++) {
    try { g.run("G.inbox.filter(i=>i.st=='open').slice(0,3).forEach(i=>{try{inboxAct(i.id,i.opts[0].id)}catch(e){}})"); } catch (e) { }
    g.run("tick();if(G.en)G.en.seen=1");
  }
  return g.run("saveText()");
}
function career(quarters) {
  const p = path.join(DIR, "save" + quarters + ".json");
  if (fs.existsSync(p)) return fs.readFileSync(p, "utf8");
  fs.mkdirSync(DIR, { recursive: true });
  console.log(`generating a ${quarters}-quarter career fixture (Node harness)…`);
  const text = play(quarters);
  fs.writeFileSync(p, text);
  return text;
}
module.exports = { career };
