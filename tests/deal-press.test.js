"use strict";
// A trade over a partner's stuck bill: the bill is reshaped (through the real amendment machinery) until the chair will hear it, and only then is the promise made.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Deal QA",start:"office",age:40});G.intro=0;MN.on=0');
  for (let i = 0; i < 6; i++) g.run("tick()");
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
test("tradePress finds a text the chair accepts, and doing the trade makes the bill hearable and records the player's promise", () => {
  const g = setup();
  const r = J(g, `(()=>{
    // look for a sponsor in the player's chamber whose bill is bottled and fixable, scanning the docket
    const c=pch();let hit=null;
    for(const b of G.bills){if(b.ch!=c||b.sp.id<=0||b.st!="committee")continue;const m=who(b.sp.id);if(!m||m.P)continue;
      b.hs=3;const pr=tradePress(m);if(pr&&pr.b===b){hit={m,b,pr};break}b.hs=0}
    if(!hit)return null;const {m,b,pr}=hit;
    const other=G.bills.find(x=>x!==b);if(!other)return {noOther:1};
    const before=bottled(b);G.cv={mid:m.id,bid:other.id,lines:[],opts:[{id:"tradepress",l:"x"}],v:0,q:G.n.q};G.dl=[];
    cvAct("tradepress");
    const mine=G.dl.filter(d=>d.by=="me"&&d.k=="trade"&&d.bill==b.id&&d.st=="open").length;
    return {before,after:bottled(b),amended:(b.am||0)>0,mine,said:G.cv&&G.cv.lines.length}})()`);
  assert.ok(r, "the seeded docket has a fixable bottled bill (otherwise this seed no longer exercises the path)");
  assert.equal(r.before, true);
  assert.equal(r.after, false, "after the amendment the chair's own test passes");
  assert.equal(r.amended, true);
  assert.equal(r.mine, 1, "the player now owes a vote on the reshaped bill");
  assert.ok(r.said > 0, "the conversation records what was said");
});
test("an executive is never offered a press trade, and a bill the chair already hears needs none", () => {
  const g = setup();
  const r = J(g, `(()=>{const c=pch();const b=G.bills.find(x=>x.ch==c&&x.sp.id>0&&x.st=="committee");const m=who(b.sp.id);b.hn=1;const open=tradePress(m);b.hn=0;b.hs=3;G.off=1;const ex=tradePress(m);return {open,ex}})()`);
  assert.equal(r.open, null);
  assert.equal(r.ex, null);
});
