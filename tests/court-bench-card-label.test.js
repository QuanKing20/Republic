"use strict";
// The bench card printed the justice's philosophy label twice: the meta line read "Age 58 · liberal"
// and the next line read "liberal · textualist". A probe of 20 scripted careers saw this on every
// state bench card (2,836 of 2,836). The card must show the label once.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (st, pt, sd) => {
  const g = load();
  g.run(`newGame(${JSON.stringify({ st, pt, sd, nm: "QA", start: "office", age: 50 })});G.intro=0;MN.on=0;`);
  g.run(`lbills=function(){};scandal=function(){};G.bills=[];render=function(){};`);
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`);
  return g;
};
for (const [st, pt, sd] of [["OH", "D", 24], ["VA", "R", 33]]) {
  test(`${st}: a bench card shows the philosophy label once`, () => {
    const g = mk(st, pt, sd);
    const html = g.run("benchH('S')");
    const cards = html.split('<div class="jus"').slice(1);
    assert.ok(cards.length > 0, st + ": the bench shows cards");
    for (const c of cards) {
      const m = c.match(/<small class="m">Age \d+ · ([^<]+)<\/small>/);
      if (!m) continue;
      const label = m[1].trim();
      const profile = c.slice(0, c.indexOf("<br>"));
      const count = profile.split(label).length - 1;
      assert.equal(count, 1, st + ": the card names the philosophy label once, got " + count + ": " + profile);
    }
  });
}
