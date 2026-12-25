"use strict";
// Signing and vetoing are moments: the card says what the executive did, what the bill does, how it passed, and whether a veto
// held. Real engine, a player who really won the governorship (campaign fixture), and a real bill awaiting the decision.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function pending() {
  // A real sitting Governor: the fixture wins Vermont's governor race through the campaign engine, then the game runs to a bill
  // awaiting the Governor's decision. Nothing is forced.
  const { discover } = require("../tools/qa/comparison-v4/election-night-fixtures.js");
  const r = discover().govWin; assert.ok(r, "a governor-win fixture exists");
  const run = runtime(ROOT); run("render=()=>{};startFresh();MN.on=0"); run(`loadText(${JSON.stringify(r.g.run("saveText()"))})`);
  assert.equal(run("G.off"), 1, "the player really holds the governorship");
  let id = null;
  for (let i = 0; i < 20 && id == null; i++) { run("tick(1);if(G.en)enClose()"); id = run("(G.bills.find(b=>b.st=='exec'&&b.wait&&b.sp.id!=0)||{}).id"); }
  assert.ok(id != null, "a bill awaits the Governor");
  return { run, id, save: run("saveText()") };
}
const decide = (p, act) => { const run = runtime(ROOT); run("render=()=>{};startFresh();MN.on=0"); run(`loadText(${JSON.stringify(p.save)});G.act["x${p.id}"]=${act};G.mm=[];if(G.en)enClose();tick(1)`); return run; };
test("signing someone else's bill gives a 'You signed it into law' moment with real content", () => {
  const p = pending(), run = decide(p, 1);
  const m = JSON.parse(run(`JSON.stringify((G.mm||[]).find(x=>x.k=="law${p.id}"))`));
  assert.ok(m, "moment recorded");
  assert.equal(m.kicker, "You signed it into law");
  const t = JSON.stringify(m.lines);
  assert.match(t, /you signed .* as Governor/); assert.match(t, /What it does/); assert.match(t, /State House \d+–\d+/);
  assert.equal(run(`G.laws.some(l=>l.t==${JSON.stringify(m.title)})`), true, "the bill really became law");
  assert.match(run("momentH()"), /data-mood="law"/);
});
test("a veto gives a 'You vetoed it' moment whose override line agrees with what happened", () => {
  const p = pending(), run = decide(p, 0);
  const m = JSON.parse(run(`JSON.stringify((G.mm||[]).find(x=>x.k=="veto${p.id}"))`));
  assert.ok(m, "moment recorded");
  assert.equal(m.kicker, "You vetoed it");
  const t = JSON.stringify(m.lines), isLaw = run(`G.laws.some(l=>l.t==${JSON.stringify(m.title)})`);
  if (isLaw) { assert.match(t, /overridden and the bill became law/); assert.doesNotMatch(t, /bill is dead/); }
  else { assert.match(t, /veto stands and the bill is dead/); assert.doesNotMatch(t, /became law anyway/); }
  assert.match(run("momentH()"), /data-mood="veto"/);
});
test("moment text is escaped", () => {
  const run = runtime(ROOT); run("render=()=>{};startFresh()");
  run(`newGame({st:"OH",pt:"D",sd:5,nm:"X",start:"office",age:36});G.mm=[];moment("veto9","You vetoed it","<img src=x onerror=1>",[["a","<b>b</b>"]])`);
  const h = run("momentH()"); assert.doesNotMatch(h, /<img src=x|<b>b<\/b>/); assert.match(h, /&lt;img/);
});
test("the moment's motion lives inside the motion-allowed block", () => {
  const css = fs.readFileSync(path.join(ROOT, "src", "ui4.css"), "utf8"), i = css.indexOf("Moments: signing and vetoing"), blk = css.slice(i), mq = blk.indexOf("@media (prefers-reduced-motion:no-preference)");
  assert.ok(i > 0 && mq > 0); assert.ok(!/animation\s*:/.test(blk.slice(0, mq)));
});
