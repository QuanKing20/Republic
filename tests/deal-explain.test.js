"use strict";
// Every way a promise ends says why in the news digest, in one sentence.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Deal QA",start:"office",age:40});G.intro=0;MN.on=0');
  for (let i = 0; i < 4; i++) g.run("tick()");
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
test("a broken promise's digest line carries the recorded reason", () => {
  const g = setup();
  const r = J(g, `(()=>{G.dig=[];const d=mkDeal({k:"pledge",by:"me",mid:0,cid:1,t:"act on schools",due:G.n.q});closeDeal(d,false,"No bill on the issue reached markup in time.");return G.dig[0].t})()`);
  assert.match(r, /You broke a commitment: act on schools \(no bill on the issue reached markup in time\)\./);
});
test("a kept promise with a reason, and a broken promise without one, read cleanly", () => {
  const g = setup();
  const r = J(g, `(()=>{G.dig=[];const a=mkDeal({k:"pledge",by:"me",mid:0,cid:1,t:"A"});closeDeal(a,true,"signed as promised");const k=G.dig[0].t;
    G.dig=[];const b=mkDeal({k:"pledge",by:"me",mid:0,cid:1,t:"B"});closeDeal(b,false);return {k,b:G.dig[0].t.split(" Word")[0].split(" No connected")[0]}})()`);
  assert.equal(r.k, "You kept your word: A (signed as promised).");
  assert.equal(r.b, "You broke a commitment: B.");
});
test("a promise that ends without a vote is reported with its reason and as neither kept nor broken", () => {
  const g = setup();
  const r = J(g, `(()=>{G.dig=[];const m=G.leg.find(x=>!x.P&&x.id);const d=mkDeal({k:"trade",by:"me",mid:m.id,bill:777777,t:"vote for Gone Act"});
    const b={id:777777,t:"Gone Act",st:"dead",why:"Stalled in the Finance Committee for two years with no action; the session ended.",sp:{id:m.id,p:m.p},hist:[]};G.done.unshift(b);voidDeals();
    return {st:d.st,line:G.dig[0].t,why:d.why}})()`);
  assert.equal(r.st, "void");
  assert.match(r.line, /Your promise to vote for Gone Act ended without a vote: the bill died before the vote this promise required \(stalled in the Finance Committee for two years with no action/);
  assert.match(r.line, /neither as kept nor as broken/);
});
