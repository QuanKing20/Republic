"use strict";
// Brennan Center, "How State Judges Are Selected" (21 Apr 2026): 38 states use elections to choose
// high court justices, including 8 partisan and 14 nonpartisan election states. A justice who takes
// an elected seat is chosen by the voters, so the initial bench card must not call them a governor's appointee.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (st, pt, sd) => {
  const g = load();
  g.run(`newGame(${JSON.stringify({ st, pt, sd, nm: "QA", start: "office", age: 50 })});G.intro=0;MN.on=0;`);
  g.run(`lbills=function(){};scandal=function(){};G.bills=[];render=function(){};`);
  return g;
};
for (const [st, pt, sd] of [["OH", "D", 24], ["TX", "R", 31], ["GA", "D", 15]]) {
  test(`${st}: every initial elected seat says elected, not appointed by a governor`, () => {
    const g = mk(st, pt, sd);
    const seats = g.run("G.ct.sc.S.length");
    const html = g.run("benchH('S')");
    const elected = (html.match(/elected \d{4}/g) || []).length;
    assert.equal(elected, seats, `${st}: all ${seats} bench cards say when the justice was elected: ` + html);
    assert.ok(!/appointed \d{4} by (Governor|the voters)/.test(html), `${st}: no card calls an elected justice appointed: ` + html);
  });
}
