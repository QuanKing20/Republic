"use strict";
// An endorsement is settled by the result of the election it was given for: won, lost, or void only when no result was recorded.
// The result is recorded on election night (Q4), so it is read before the endorsement is called unresolved.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Endorse QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}');
  for (let i = 0; i < 3; i++) g.run("tick()");
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const MK = `const m=members(pch()).find(x=>!x.P&&x.id);const Y=2027+Math.floor(G.n.q/4)+1;const d=mkDeal({k:"endorse",by:"me",mid:m.id,yr:Y,fromOffice:"",fromMove:null,t:"endorse "+m.nm});`;
test("a member defeated on election night is settled as lost the quarter after, not voided", () => {
  const g = setup();
  const r = J(g, `(()=>{${MK}endorseSettle(Y);const a=d.st;m.out={how:"defeated",q:(Y-2027)*4+3};endorseSettle(Y+1);return {a,st:d.st,why:d.why}})()`);
  assert.equal(r.a, "open", "nothing is recorded before election night");
  assert.equal(r.st, "lost");
});
test("a member who took the seat is settled as won with a memory", () => {
  const g = setup();
  const r = J(g, `(()=>{${MK}endorseSettle(Y);m.mv=Y;endorseSettle(Y+1);return {st:d.st,why:d.why,mem:(m.mem||[]).some(e=>/endorsement helped carry/.test(e.t))}})()`);
  assert.equal(r.st, "won");
  assert.equal(r.mem, true);
});
test("no result recorded: open during the election year, void afterwards with the reason", () => {
  const g = setup();
  const r = J(g, `(()=>{${MK}endorseSettle(Y);const a=d.st;endorseSettle(Y+1);return {a,st:d.st,why:d.why}})()`);
  assert.equal(r.a, "open");
  assert.equal(r.st, "void");
  assert.match(r.why, /without a recorded result/);
});
test("a defeat in a later election does not settle this endorsement", () => {
  const g = setup();
  const r = J(g, `(()=>{${MK}m.out={how:"defeated",q:(Y+3-2027)*4+3};endorseSettle(Y+1);return {st:d.st,why:d.why}})()`);
  assert.equal(r.st, "void");
  assert.match(r.why, /without a recorded result/);
});
