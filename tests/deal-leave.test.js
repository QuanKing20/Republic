"use strict";
// Declaring for an office that takes the player out of their chamber warns which of their live bills would die and which a co-sponsor would carry.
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
const FILE = `const c=pch(),src=G.bills.find(x=>x.ch==c&&x.sp.id!=0&&x.p&&x.p.length);const mk=n=>{const b=mkB(n,JSON.parse(JSON.stringify(src.p)),{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,c,false);return b};`;
test("a player bill with no co-sponsor is named in the declaration warning; one with a co-sponsor is described as carried over", () => {
  const g = setup();
  const r = J(g, `(()=>{${FILE}const a=mk("Alpha Act"),b=mk("Beta Act");const co=members(c).find(m=>!m.P&&m.id);b.cos=[co.id];
    const L=leaveRisk();const t=consequences("ush").join(" ");return {L,t}})()`);
  assert.deepEqual(r.L.lost, ["Alpha Act"]);
  assert.equal(r.L.safe, 1);
  assert.match(r.t, /“Alpha Act”/);
  assert.match(r.t, /no co-sponsor there to take (it|them) over/);
  assert.match(r.t, /1 more has a co-sponsor who would carry it/);
  assert.doesNotMatch(r.t, /“Beta Act”/);
});
test("with no live bills the declaration shows no bill warning, and a state-seat declaration never shows it", () => {
  const g = setup();
  const r = J(g, `(()=>{G.bills=G.bills.filter(b=>b.sp.id!=0);const none=consequences("ush").join(" ");${FILE}mk("Gamma Act");return {none,seat:consequences("seat").join(" ")}})()`);
  assert.doesNotMatch(r.none, /co-sponsor/);
  assert.doesNotMatch(r.seat, /Gamma Act/);
});
